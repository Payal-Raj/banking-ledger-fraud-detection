require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: 'postgres',
  password: process.env.ADMIN_PASSWORD,
});

async function main() {
  const c = await pool.query(
    `INSERT INTO bank.customers (full_name, cnic) VALUES ('Ali','1')
     ON CONFLICT (cnic) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING customer_id`
  );
  const cid = c.rows[0].customer_id;

  const users = [
    ['ali', 'pass123', 'customer', cid],
    ['teller', 'pass123', 'teller', null],
    ['analyst', 'pass123', 'analyst', null],
  ];

  for (const [username, password, role, customerId] of users) {
    const hash = await bcrypt.hash(password, 10); // salt khud banta hai
    await pool.query(
      `INSERT INTO bank.app_users (username, password_hash, role, customer_id)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [username, hash, role, customerId]
    );
  }

  const r = await pool.query('SELECT username, password_hash FROM bank.app_users');
  console.table(r.rows);
  console.log('ali pass123 correct?', await bcrypt.compare('pass123', r.rows[0].password_hash));
  console.log('ali password wrong?', await bcrypt.compare('wrong', r.rows[0].password_hash));
  await pool.end();
}

main().catch(e => { console.error(e.message); process.exit(1); });