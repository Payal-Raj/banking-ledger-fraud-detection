-- 1. 200 customers aur 200 accounts
INSERT INTO bank.customers (full_name, cnic)
SELECT 'Customer ' || g, 'CNIC-' || g
  FROM generate_series(1, 200) g;

INSERT INTO bank.accounts (customer_id, account_number, account_type)
SELECT c.customer_id,
       'ACC-' || lpad(c.customer_id::text, 5, '0'),
       CASE WHEN c.customer_id % 2 = 0 THEN 'savings' ELSE 'current' END
  FROM bank.customers c;

-- 2. each acc 1,000,000 deposit
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT account_id FROM bank.accounts WHERE account_type <> 'internal' LOOP
    PERFORM bank.deposit(r.account_id, 1000000);
  END LOOP;
END $$;

-- 3. 20,000 random transfers 
DO $$
DECLARE
  v_from INT; v_to INT; i INT;
  v_ids INT[];
BEGIN
  SELECT array_agg(account_id) INTO v_ids
    FROM bank.accounts WHERE account_type <> 'internal';
  FOR i IN 1..20000 LOOP
    v_from := v_ids[1 + floor(random() * array_length(v_ids,1))::int];
    v_to   := v_ids[1 + floor(random() * array_length(v_ids,1))::int];
    IF v_from <> v_to THEN
      BEGIN
        PERFORM bank.transfer_money(v_from, v_to, (100 + random()*5000)::numeric(14,2));
      EXCEPTION WHEN OTHERS THEN NULL;
      END;
    END IF;
  END LOOP;
END $$;

ANALYZE;
SELECT count(*) AS transactions FROM bank.transactions;