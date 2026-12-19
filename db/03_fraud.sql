CREATE OR REPLACE FUNCTION bank.calculate_risk_score(p_txn_id BIGINT)
RETURNS TABLE (score INT, rules TEXT[])
LANGUAGE plpgsql
SET search_path = bank, pg_temp
AS $$
DECLARE
    t        transactions%ROWTYPE;
    v_score  INT := 0;
    v_rules  TEXT[] := '{}';
    v_pts    INT;
    v_count  INT;
BEGIN
    SELECT * INTO t FROM transactions WHERE txn_id = p_txn_id;

    -- Rule 1: LARGE_AMOUNT
    SELECT points INTO v_pts FROM fraud_rules
     WHERE rule_code = 'LARGE_AMOUNT' AND is_active;
    IF v_pts IS NOT NULL AND t.amount > 500000 THEN
        v_score := v_score + v_pts;
        v_rules := array_append(v_rules, 'LARGE_AMOUNT');
    END IF;

    -- Rule 2: VELOCITY (5+ transfers in last 10 minutes, including this one)
    v_pts := NULL;
    SELECT points INTO v_pts FROM fraud_rules
     WHERE rule_code = 'VELOCITY' AND is_active;
    IF v_pts IS NOT NULL THEN
        SELECT count(*) INTO v_count
          FROM transactions
         WHERE from_account_id = t.from_account_id
           AND created_at >= t.created_at - INTERVAL '10 minutes'
           AND created_at <= t.created_at;
        IF v_count > 5 THEN
            v_score := v_score + v_pts;
            v_rules := array_append(v_rules, 'VELOCITY');
        END IF;
    END IF;

    -- Rule 3: ODD_HOURS (2am to 5am)
    v_pts := NULL;
    SELECT points INTO v_pts FROM fraud_rules
     WHERE rule_code = 'ODD_HOURS' AND is_active;
    IF v_pts IS NOT NULL
       AND EXTRACT(HOUR FROM t.created_at AT TIME ZONE 'Asia/Karachi') BETWEEN 2 AND 4 THEN
        v_score := v_score + v_pts;
        v_rules := array_append(v_rules, 'ODD_HOURS');
    END IF;

    RETURN QUERY SELECT v_score, v_rules;
END;
$$;

CREATE OR REPLACE FUNCTION bank.fraud_check_trigger()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = bank, pg_temp
AS $$
DECLARE
    v_score INT;
    v_rules TEXT[];
BEGIN
    -- Just check Customer-toCustomer Transfer
    IF NEW.txn_type <> 'transfer' THEN
        RETURN NULL;
    END IF;

    SELECT score, rules INTO v_score, v_rules FROM calculate_risk_score(NEW.txn_id);

    IF v_score >= 30 THEN
        INSERT INTO alerts (txn_id, account_id, risk_score, triggered_rules)
        VALUES (NEW.txn_id, NEW.from_account_id, v_score, v_rules)
        ON CONFLICT (txn_id) DO NOTHING;
    END IF;

    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_fraud_check
AFTER INSERT ON bank.transactions
FOR EACH ROW EXECUTE FUNCTION bank.fraud_check_trigger();