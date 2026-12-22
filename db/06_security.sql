-- 1. Roles
CREATE ROLE customer_role NOLOGIN;
CREATE ROLE teller_role   NOLOGIN;
CREATE ROLE analyst_role  NOLOGIN;
CREATE ROLE admin_role    NOLOGIN;

-- 2. remove public access
REVOKE ALL ON SCHEMA bank FROM PUBLIC;
REVOKE ALL ON ALL TABLES    IN SCHEMA bank FROM PUBLIC;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA bank FROM PUBLIC;

-- 3. Schema ka istemal sab roles ko
GRANT USAGE ON SCHEMA bank
  TO customer_role, teller_role, analyst_role, admin_role;

-- 4. Functions SECURITY DEFINER 
ALTER FUNCTION bank.transfer_money(INT, INT, NUMERIC, TEXT, TEXT) SECURITY DEFINER;
ALTER FUNCTION bank.deposit(INT, NUMERIC)  SECURITY DEFINER;
ALTER FUNCTION bank.withdraw(INT, NUMERIC) SECURITY DEFINER;
ALTER FUNCTION bank.review_alert(INT, TEXT) SECURITY DEFINER;
ALTER FUNCTION bank.check_txn_balanced()         SECURITY DEFINER;
ALTER FUNCTION bank.fraud_check_trigger()        SECURITY DEFINER;
ALTER FUNCTION bank.calculate_risk_score(BIGINT) SECURITY DEFINER;

-- 5. Customer: just transfer
GRANT EXECUTE ON FUNCTION bank.transfer_money(INT, INT, NUMERIC, TEXT, TEXT)
  TO customer_role;

-- 6. Teller: deposit/withdraw + customers/accounts 
GRANT EXECUTE ON FUNCTION bank.deposit(INT, NUMERIC),
                          bank.withdraw(INT, NUMERIC) TO teller_role;
GRANT SELECT ON bank.customers, bank.accounts TO teller_role;

-- 7. Analyst: alerts  + review
GRANT SELECT ON bank.alerts, bank.transactions, bank.fraud_rules TO analyst_role;
GRANT EXECUTE ON FUNCTION bank.review_alert(INT, TEXT) TO analyst_role;

-- 8. Admin
GRANT SELECT ON ALL TABLES IN SCHEMA bank TO admin_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA bank TO admin_role;


-- 9. Customer: read own accounts (the app filters by customer_id)
GRANT SELECT ON bank.accounts TO customer_role;

GRANT SELECT ON bank.accounts, bank.customers TO analyst_role;

CREATE ROLE teller1  LOGIN PASSWORD 'teller123'  IN ROLE teller_role;
CREATE ROLE analyst1 LOGIN PASSWORD 'analyst123' IN ROLE analyst_role;
CREATE ROLE cust1    LOGIN PASSWORD 'cust123'    IN ROLE customer_role;


CREATE ROLE admin1 LOGIN PASSWORD 'admin123' IN ROLE admin_role;
GRANT UPDATE (is_active) ON bank.fraud_rules TO admin_role;