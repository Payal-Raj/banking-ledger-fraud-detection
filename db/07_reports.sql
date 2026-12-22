-- 1. Statement:
CREATE OR REPLACE VIEW bank.v_statement AS
SELECT l.account_id,
       a.account_number,
       l.created_at,
       t.txn_type,
       l.direction,
       l.amount,
       SUM(CASE WHEN l.direction = 'credit' THEN l.amount ELSE -l.amount END)
         OVER (PARTITION BY l.account_id ORDER BY l.entry_id) AS running_balance
  FROM bank.ledger_entries l
  JOIN bank.transactions t ON t.txn_id = l.txn_id
  JOIN bank.accounts a     ON a.account_id = l.account_id;

-- 2. Balance of any old date
CREATE OR REPLACE FUNCTION bank.balance_at(p_account INT, p_ts TIMESTAMPTZ)
RETURNS NUMERIC
LANGUAGE sql STABLE
SET search_path = bank, pg_temp
AS $$
    SELECT COALESCE(
        (SELECT balance_after FROM ledger_entries
          WHERE account_id = p_account AND created_at <= p_ts
          ORDER BY entry_id DESC LIMIT 1), 0);
$$;

-- 3. Daily summary (materialized view)
CREATE MATERIALIZED VIEW bank.mv_daily_summary AS
SELECT date_trunc('day', created_at)::date AS day,
       txn_type,
       count(*)    AS txn_count,
       sum(amount) AS total_amount
  FROM bank.transactions
 GROUP BY 1, 2;

-- 4. Fraud dashboard:which account flags the most
CREATE OR REPLACE VIEW bank.v_flagged_accounts AS
SELECT a.account_id,
       a.account_number,
       a.status,
       count(*)                                           AS alert_count,
       count(*) FILTER (WHERE al.status = 'pending')         AS pending,
       count(*) FILTER (WHERE al.status = 'confirmed_fraud') AS confirmed,
       max(al.risk_score)                                 AS max_score
  FROM bank.alerts al
  JOIN bank.accounts a ON a.account_id = al.account_id
 GROUP BY a.account_id, a.account_number, a.status
 ORDER BY alert_count DESC;


 GRANT SELECT ON bank.v_statement, bank.mv_daily_summary, bank.v_flagged_accounts
  TO admin_role;
GRANT SELECT ON bank.v_flagged_accounts TO analyst_role;

GRANT EXECUTE ON FUNCTION bank.balance_at(INT, TIMESTAMPTZ) TO admin_role, teller_role;
GRANT SELECT ON bank.v_statement TO customer_role;