CREATE OR REPLACE FUNCTION bank.review_alert(
    p_alert_id INT,
    p_decision TEXT
) RETURNS VOID
LANGUAGE plpgsql
SET search_path = bank, pg_temp
AS $$
DECLARE
    v_account INT;
    v_status  TEXT;
BEGIN
    IF p_decision NOT IN ('confirmed_fraud', 'false_alarm') THEN
        RAISE EXCEPTION 'Decision must be confirmed_fraud or false_alarm';
    END IF;

    -- Lock alert, so that no two can view at the same time
    SELECT account_id, status INTO v_account, v_status
      FROM alerts WHERE alert_id = p_alert_id
       FOR UPDATE;

    IF v_status IS NULL THEN
        RAISE EXCEPTION 'Alert % not found', p_alert_id;
    END IF;
    IF v_status <> 'pending' THEN
        RAISE EXCEPTION 'Alert % already reviewed (%)', p_alert_id, v_status;
    END IF;

    UPDATE alerts
       SET status      = p_decision,
           reviewed_by = current_user,
           reviewed_at = now()
     WHERE alert_id = p_alert_id;

    IF p_decision = 'confirmed_fraud' THEN
        UPDATE accounts SET status = 'frozen' WHERE account_id = v_account;
    END IF;
END;
$$;