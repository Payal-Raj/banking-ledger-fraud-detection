require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const base = {
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
};

// One connection pool per database role
const pools = {
  auth:     new Pool({ ...base, user: process.env.AUTH_USER, password: process.env.AUTH_PASSWORD }),
  customer: new Pool({ ...base, user: 'cust1',    password: 'cust123' }),
  teller:   new Pool({ ...base, user: 'teller1',  password: 'teller123' }),
  analyst:  new Pool({ ...base, user: 'analyst1', password: 'analyst123' }),
  admin:    new Pool({ ...base, user: 'admin1',   password: 'admin123' }),
};

const app = express();
app.use(cors());
app.use(express.json());

// Verify the JWT on protected routes
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Login required' });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Login: check the password hash, then issue a token that carries the role
app.post('/login', async (req, res) => {
  const { username, password } = req.body;
  try {
    const result = await pools.auth.query(
      'SELECT user_id, username, password_hash, role, customer_id FROM bank.app_users WHERE username = $1',
      [username]
    );
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Wrong username or password' });
    }
    const token = jwt.sign(
      { id: user.user_id, username: user.username, role: user.role, customerId: user.customer_id },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );
    res.json({ token, role: user.role, username: user.username });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Return the logged-in user (useful for testing)
app.get('/me', requireAuth, (req, res) => res.json(req.user));

// Helper: allow only certain roles
function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Not allowed for your role' });
    }
    next();
  };
}

// Customer: list own accounts
app.get('/accounts', requireAuth, async (req, res) => {
  try {
    const pool = pools[req.user.role];
    const result = await pool.query(
      `SELECT account_id, account_number, account_type, balance, status
         FROM bank.accounts WHERE customer_id = $1 ORDER BY account_id`,
      [req.user.customerId]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Customer: transfer money (the database enforces every rule)
app.post('/transfer', requireAuth, requireRole('customer'), async (req, res) => {
  const { fromAccount, toAccount, amount } = req.body;
  try {
    const result = await pools.customer.query(
      'SELECT bank.transfer_money($1, $2, $3) AS txn_id',
      [fromAccount, toAccount, amount]
    );
    res.json({ txnId: result.rows[0].txn_id });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Teller: deposit
app.post('/deposit', requireAuth, requireRole('teller'), async (req, res) => {
  const { account, amount } = req.body;
  try {
    const result = await pools.teller.query(
      'SELECT bank.deposit($1, $2) AS txn_id', [account, amount]
    );
    res.json({ txnId: result.rows[0].txn_id });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Teller: withdraw
app.post('/withdraw', requireAuth, requireRole('teller'), async (req, res) => {
  const { account, amount } = req.body;
  try {
    const result = await pools.teller.query(
      'SELECT bank.withdraw($1, $2) AS txn_id', [account, amount]
    );
    res.json({ txnId: result.rows[0].txn_id });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Analyst: list alerts (with account number + customer name)
// Analyst: list alerts (?reviewed=1 gives only decided ones)
app.get('/alerts', requireAuth, requireRole('analyst'), async (req, res) => {
  try {
    const where = req.query.reviewed === '1' ? "al.status <> 'pending'" : 'TRUE';
    const result = await pools.analyst.query(
      `SELECT al.alert_id, al.txn_id, al.account_id, al.risk_score, al.triggered_rules,
              al.status, al.reviewed_by, al.created_at,
              a.account_number, c.full_name
         FROM bank.alerts al
         JOIN bank.accounts a  ON a.account_id = al.account_id
         JOIN bank.customers c ON c.customer_id = a.customer_id
        WHERE ${where}
        ORDER BY (al.status = 'pending') DESC, al.risk_score DESC, al.created_at DESC
        LIMIT 300`
    );
    res.json(result.rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Analyst: one alert with its transaction, both parties and recent history
app.get('/alerts/:id', requireAuth, requireRole('analyst'), async (req, res) => {
  try {
    const r = await pools.analyst.query(
      `SELECT al.alert_id, al.txn_id, al.account_id, al.risk_score, al.triggered_rules,
              al.status, al.reviewed_by, al.created_at,
              t.txn_type, t.amount, t.description, t.created_at AS txn_time,
              t.from_account_id, t.to_account_id,
              fa.account_number AS from_number, fc.full_name AS from_name,
              ta.account_number AS to_number,   tc.full_name AS to_name
         FROM bank.alerts al
         JOIN bank.transactions t ON t.txn_id = al.txn_id
         JOIN bank.accounts fa ON fa.account_id = t.from_account_id
         LEFT JOIN bank.customers fc ON fc.customer_id = fa.customer_id
         JOIN bank.accounts ta ON ta.account_id = t.to_account_id
         LEFT JOIN bank.customers tc ON tc.customer_id = ta.customer_id
        WHERE al.alert_id = $1`,
      [req.params.id]
    );
    if (r.rowCount === 0) return res.status(404).json({ error: 'Alert not found' });
    const alert = r.rows[0];
    const hist = await pools.analyst.query(
      `SELECT txn_id, amount, created_at FROM bank.transactions
        WHERE from_account_id = $1 AND txn_id <> $2 AND created_at <= $3
        ORDER BY created_at DESC LIMIT 13`,
      [alert.from_account_id, alert.txn_id, alert.txn_time]
    );
    res.json({ ...alert, history: hist.rows.reverse() });
  } catch (e) {
    res.status(400).json({ error: e.message || 'Query failed' });
  }
});

// Analyst: review an alert
app.post('/alerts/:id/review', requireAuth, requireRole('analyst'), async (req, res) => {
  try {
    await pools.analyst.query('SELECT bank.review_alert($1, $2)', [req.params.id, req.body.decision]);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Customer: statement for one of their own accounts
app.get('/statement/:accountId', requireAuth, requireRole('customer'), async (req, res) => {
  try {
    // Ownership check: the account must belong to the logged-in customer
    const own = await pools.customer.query(
      'SELECT 1 FROM bank.accounts WHERE account_id = $1 AND customer_id = $2',
      [req.params.accountId, req.user.customerId]
    );
    if (own.rowCount === 0) {
      return res.status(403).json({ error: 'This account is not yours' });
    }
    const result = await pools.customer.query(
      `SELECT created_at, txn_type, direction, amount, running_balance
         FROM bank.v_statement
        WHERE account_id = $1
        ORDER BY created_at DESC`,
      [req.params.accountId]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Teller: search accounts by customer name or account number
app.get('/lookup', requireAuth, requireRole('teller'), async (req, res) => {
  try {
    const q = `%${req.query.q || ''}%`;
    const result = await pools.teller.query(
      `SELECT a.account_id, a.account_number, a.account_type, a.balance, a.status,
              c.full_name
         FROM bank.accounts a
         JOIN bank.customers c ON c.customer_id = a.customer_id
        WHERE c.full_name ILIKE $1 OR a.account_number ILIKE $1
        ORDER BY c.full_name, a.account_id
        LIMIT 20`,
      [q]
    );
    res.json(result.rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// ---------------- Admin ----------------
// Dashboard numbers, chart data and live integrity checks
app.get('/admin/overview', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const db = pools.admin;
    const kpi = await db.query(`
      SELECT
        (SELECT count(*) FROM bank.customers) AS customers,
        (SELECT count(*) FROM bank.accounts) AS accounts,
        (SELECT count(*) FROM bank.transactions WHERE created_at >= date_trunc('day', now())) AS txn_today,
        (SELECT COALESCE(sum(amount), 0) FROM bank.transactions WHERE created_at >= date_trunc('day', now())) AS volume_today,
        (SELECT count(*) FROM bank.alerts WHERE status = 'pending') AS pending_alerts,
        (SELECT count(*) FROM bank.alerts WHERE status = 'pending' AND risk_score >= 70) AS high_alerts,
        (SELECT count(*) FROM bank.accounts WHERE status <> 'active') AS inactive_accounts`);

    const daily = await db.query(`
      SELECT to_char(d, 'DD Mon') AS label, COALESCE(c.n, 0) AS n
        FROM generate_series(current_date - 13, current_date, '1 day') d
        LEFT JOIN (SELECT created_at::date AS day, count(*) AS n
                     FROM bank.transactions GROUP BY 1) c ON c.day = d::date
       ORDER BY d`);

    const checkSql = [
      ['Every transaction has ledger entries',
       `SELECT (SELECT count(*) FROM bank.transactions t
                 WHERE NOT EXISTS (SELECT 1 FROM bank.ledger_entries l WHERE l.txn_id = t.txn_id)) AS bad,
               (SELECT count(*) FROM bank.transactions) AS total`],
      ['Debits and credits cancel out in every transaction',
       `SELECT (SELECT count(*) FROM (
                  SELECT txn_id FROM bank.ledger_entries GROUP BY txn_id
                  HAVING SUM(CASE WHEN direction = 'credit' THEN amount ELSE -amount END) <> 0) x) AS bad,
               (SELECT count(DISTINCT txn_id) FROM bank.ledger_entries) AS total`],
      ['Account balance matches the last ledger entry',
       `SELECT (SELECT count(*) FROM bank.accounts a
                  JOIN LATERAL (SELECT balance_after FROM bank.ledger_entries l
                                 WHERE l.account_id = a.account_id
                                 ORDER BY entry_id DESC LIMIT 1) x ON true
                 WHERE a.balance <> x.balance_after) AS bad,
               (SELECT count(DISTINCT account_id) FROM bank.ledger_entries) AS total`],
    ];
    const checks = [];
    for (const [name, sql] of checkSql) {
      const r = await db.query(sql);
      checks.push({ name, bad: Number(r.rows[0].bad), total: Number(r.rows[0].total) });
    }

    res.json({ kpi: kpi.rows[0], daily: daily.rows, checks });
  } catch (e) {
    console.error('ADMIN OVERVIEW ERROR:', e);
    res.status(400).json({ error: e.message || 'Query failed' });
  }
});

// Fraud rules (admin may only switch them on/off: column-level GRANT)
app.get('/admin/rules', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const r = await pools.admin.query(
      'SELECT rule_id, rule_code, description, points, is_active FROM bank.fraud_rules ORDER BY points DESC, rule_id');
    res.json(r.rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.patch('/admin/rules/:id', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    await pools.admin.query('UPDATE bank.fraud_rules SET is_active = $1 WHERE rule_id = $2',
      [!!req.body.is_active, req.params.id]);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Latest audit log entries
app.get('/admin/audit', requireAuth, requireRole('admin'), async (req, res) => {
  try {
    const r = await pools.admin.query(
      `SELECT audit_id, table_name, operation, changed_by, changed_at, row_data
         FROM bank.audit_log ORDER BY audit_id DESC LIMIT 12`);
    res.json(r.rows);
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.listen(4000, () => console.log('API running on http://localhost:4000'));