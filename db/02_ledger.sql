CREATE OR REPLACE FUNCTION bank.transfer_money(
    p_from   INT,
    p_to     INT,
    p_amount NUMERIC,
    p_type   TEXT DEFAULT 'transfer',  --if deposite then deposite 
    p_desc   TEXT DEFAULT NULL
) RETURNS BIGINT
LANGUAGE plpgsql
SET search_path = bank, pg_temp
AS $$
DECLARE
    v_txn_id   BIGINT;
    v_from_bal NUMERIC;
    v_to_bal   NUMERIC;
    v_from_st  TEXT;
    v_to_st    TEXT;
BEGIN
    -- 1. Validate
    IF p_amount IS NULL OR p_amount <= 0 THEN
        RAISE EXCEPTION 'Amount must be positive';
    END IF;
    IF p_from = p_to THEN
        RAISE EXCEPTION 'Cannot transfer to the same account';
    END IF;

    -- 2. Lock both accounts, always smaller id first (prevents deadlock)
    PERFORM 1 FROM accounts
     WHERE account_id IN (p_from, p_to)
     ORDER BY account_id
     FOR UPDATE;

    SELECT balance, status INTO v_from_bal, v_from_st
      FROM accounts WHERE account_id = p_from;
    SELECT balance, status INTO v_to_bal, v_to_st
      FROM accounts WHERE account_id = p_to;

    IF v_from_st IS NULL OR v_to_st IS NULL THEN
        RAISE EXCEPTION 'Account not found';
    END IF;
    IF v_from_st <> 'active' OR v_to_st <> 'active' THEN
        RAISE EXCEPTION 'Both accounts must be active';
    END IF;

    -- 3. Update balances (CHECK constraint rejects overdraft)
    UPDATE accounts SET balance = balance - p_amount WHERE account_id = p_from;
    UPDATE accounts SET balance = balance + p_amount WHERE account_id = p_to;

    -- 4. Transaction record
    INSERT INTO transactions (txn_type, amount, from_account_id, to_account_id, description)
    VALUES (p_type, p_amount, p_from, p_to, p_desc)
    RETURNING txn_id INTO v_txn_id;

    -- 5. Two ledger entries (debit + credit)
    INSERT INTO ledger_entries (txn_id, account_id, direction, amount, balance_after)
    VALUES (v_txn_id, p_from, 'debit',  p_amount, v_from_bal - p_amount),
           (v_txn_id, p_to,   'credit', p_amount, v_to_bal   + p_amount);

    RETURN v_txn_id;
END;
$$;


-- Deposit: 
CREATE OR REPLACE FUNCTION bank.deposit(p_account INT, p_amount NUMERIC)
RETURNS BIGINT
LANGUAGE plpgsql
SET search_path = bank, pg_temp
AS $$
DECLARE
    v_cash INT;
BEGIN
    SELECT account_id INTO v_cash
      FROM accounts WHERE account_type = 'internal' LIMIT 1;

    RETURN transfer_money(v_cash, p_account, p_amount, 'deposit', 'Cash deposit');
END;
$$;

-- Withdraw: 
CREATE OR REPLACE FUNCTION bank.withdraw(p_account INT, p_amount NUMERIC)
RETURNS BIGINT
LANGUAGE plpgsql
SET search_path = bank, pg_temp
AS $$
DECLARE
    v_cash INT;
BEGIN
    SELECT account_id INTO v_cash
      FROM accounts WHERE account_type = 'internal' LIMIT 1;

    RETURN transfer_money(p_account, v_cash, p_amount, 'withdraw', 'Cash withdrawal');
END;
$$;

-- Ledger append-only
CREATE OR REPLACE FUNCTION bank.block_ledger_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    RAISE EXCEPTION 'Ledger is append-only: % is not allowed', TG_OP;
END;
$$;

CREATE TRIGGER trg_ledger_immutable
BEFORE UPDATE OR DELETE ON bank.ledger_entries
FOR EACH ROW EXECUTE FUNCTION bank.block_ledger_changes();

CREATE TRIGGER trg_txn_immutable
BEFORE UPDATE OR DELETE ON bank.transactions
FOR EACH ROW EXECUTE FUNCTION bank.block_ledger_changes();


CREATE OR REPLACE FUNCTION bank.check_txn_balanced()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = bank, pg_temp
AS $$
DECLARE
    v_debit  NUMERIC;
    v_credit NUMERIC;
BEGIN
    SELECT COALESCE(SUM(amount) FILTER (WHERE direction = 'debit'),  0),
           COALESCE(SUM(amount) FILTER (WHERE direction = 'credit'), 0)
      INTO v_debit, v_credit
      FROM ledger_entries
     WHERE txn_id = NEW.txn_id;

    IF v_debit <> v_credit THEN
        RAISE EXCEPTION 'Transaction % unbalanced: debit % <> credit %',
                        NEW.txn_id, v_debit, v_credit;
    END IF;
    RETURN NULL;
END;
$$;

CREATE CONSTRAINT TRIGGER trg_txn_balanced
AFTER INSERT ON bank.ledger_entries
DEFERRABLE INITIALLY DEFERRED
FOR EACH ROW EXECUTE FUNCTION bank.check_txn_balanced();