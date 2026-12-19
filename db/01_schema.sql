-- =========================================
-- 1. CUSTOMERS
-- =========================================
CREATE TABLE bank.customers (
    customer_id  SERIAL PRIMARY KEY,
    full_name    TEXT NOT NULL,
    cnic         TEXT NOT NULL UNIQUE,
    phone        TEXT,
    email        TEXT UNIQUE,
    db_username  TEXT UNIQUE,             
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================
-- 2. ACCOUNTS
-- =========================================
CREATE TABLE bank.accounts (
    account_id      SERIAL PRIMARY KEY,
    customer_id     INT REFERENCES bank.customers(customer_id),
    account_number  TEXT NOT NULL UNIQUE,
    account_type    TEXT NOT NULL
        CHECK (account_type IN ('savings','current','internal')),
    balance         NUMERIC(14,2) NOT NULL DEFAULT 0,
    status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active','frozen','closed')),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),

    
    CONSTRAINT chk_balance_non_negative
        CHECK (account_type = 'internal' OR balance >= 0),

    CONSTRAINT chk_owner_matches_type
        CHECK ((account_type = 'internal' AND customer_id IS NULL)
            OR (account_type <> 'internal' AND customer_id IS NOT NULL))
);

-- =========================================
-- 3. TRANSACTIONS
-- =========================================
CREATE TABLE bank.transactions (
    txn_id           BIGSERIAL PRIMARY KEY,
    txn_type         TEXT NOT NULL
                     CHECK (txn_type IN ('deposit','withdraw','transfer','reversal')),
    amount           NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    from_account_id  INT NOT NULL REFERENCES bank.accounts(account_id),
    to_account_id    INT NOT NULL REFERENCES bank.accounts(account_id),
    reversal_of      BIGINT REFERENCES bank.transactions(txn_id),
    description      TEXT,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),

    CONSTRAINT chk_different_accounts CHECK (from_account_id <> to_account_id),
    
    CONSTRAINT chk_reversal_link
        CHECK ((txn_type = 'reversal' AND reversal_of IS NOT NULL)
            OR (txn_type <> 'reversal' AND reversal_of IS NULL))
);

-- =========================================
-- 4. LEDGER ENTRIES
-- =========================================
CREATE TABLE bank.ledger_entries (
    entry_id       BIGSERIAL PRIMARY KEY,
    txn_id         BIGINT NOT NULL REFERENCES bank.transactions(txn_id),
    account_id     INT NOT NULL REFERENCES bank.accounts(account_id),
    direction      TEXT NOT NULL CHECK (direction IN ('debit','credit')),
    amount         NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    balance_after  NUMERIC(14,2) NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================
-- 5. FRAUD RULES
-- =========================================
CREATE TABLE bank.fraud_rules (
    rule_id      SERIAL PRIMARY KEY,
    rule_code    TEXT NOT NULL UNIQUE,
    description  TEXT,
    points       INT NOT NULL CHECK (points > 0),
    is_active    BOOLEAN NOT NULL DEFAULT true
);

-- =========================================
-- 6. ALERTS 
-- =========================================
CREATE TABLE bank.alerts (
    alert_id         BIGSERIAL PRIMARY KEY,
    txn_id           BIGINT NOT NULL UNIQUE REFERENCES bank.transactions(txn_id),
    account_id       INT NOT NULL REFERENCES bank.accounts(account_id),
    risk_score       INT NOT NULL,
    triggered_rules  TEXT[] NOT NULL,
    status           TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','confirmed_fraud','false_alarm')),
    reviewed_by      TEXT,
    reviewed_at      TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================
-- 7. AUDIT LOG
-- =========================================
CREATE TABLE bank.audit_log (
    audit_id    BIGSERIAL PRIMARY KEY,
    table_name  TEXT NOT NULL,
    operation   TEXT NOT NULL CHECK (operation IN ('INSERT','UPDATE','DELETE')),
    row_data    JSONB,
    changed_by  TEXT NOT NULL DEFAULT current_user,
    changed_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================
-- 8. BENEFICIARIES 
-- =========================================
CREATE TABLE bank.beneficiaries (
    beneficiary_id  SERIAL PRIMARY KEY,
    customer_id     INT NOT NULL REFERENCES bank.customers(customer_id),
    account_id      INT NOT NULL REFERENCES bank.accounts(account_id),
    added_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (customer_id, account_id)
);

-- =========================================
-- INDEXES 
-- =========================================
CREATE INDEX idx_accounts_customer   ON bank.accounts(customer_id);
CREATE INDEX idx_txn_from_time       ON bank.transactions(from_account_id, created_at);
CREATE INDEX idx_txn_to              ON bank.transactions(to_account_id);
CREATE INDEX idx_ledger_acct_time    ON bank.ledger_entries(account_id, created_at);
CREATE INDEX idx_ledger_txn          ON bank.ledger_entries(txn_id);
CREATE INDEX idx_alerts_status       ON bank.alerts(status);

-- =========================================
-- SEED:
-- =========================================
INSERT INTO bank.accounts (account_number, account_type)
VALUES ('CASH-0001', 'internal');

INSERT INTO bank.fraud_rules (rule_code, description, points) VALUES
 ('LARGE_AMOUNT',   'Amount above 500,000',                 40),
 ('VELOCITY',       'More than 5 transfers in 10 minutes',  30),
 ('SPIKE',          'Amount 10x customer average',          30),
 ('NEW_BENEFICIARY','New account sending to new beneficiary',20),
 ('ODD_HOURS',      'Activity between 2am and 5am',         10);