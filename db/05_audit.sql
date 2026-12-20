CREATE OR REPLACE FUNCTION bank.audit_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = bank, pg_temp
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        INSERT INTO audit_log (table_name, operation, row_data, changed_by)
        VALUES (TG_TABLE_NAME, TG_OP, to_jsonb(OLD), session_user);
    ELSE
        INSERT INTO audit_log (table_name, operation, row_data, changed_by)
        VALUES (TG_TABLE_NAME, TG_OP, to_jsonb(NEW), session_user);
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_audit_accounts
AFTER INSERT OR UPDATE OR DELETE ON bank.accounts
FOR EACH ROW EXECUTE FUNCTION bank.audit_changes();

CREATE TRIGGER trg_audit_alerts
AFTER UPDATE ON bank.alerts
FOR EACH ROW EXECUTE FUNCTION bank.audit_changes();