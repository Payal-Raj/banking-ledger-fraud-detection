CREATE TABLE bank.app_users (
    user_id       SERIAL PRIMARY KEY,
    username      TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('customer','teller','analyst','admin'))
    customer_id   INT REFERENCES bank.customers(customer_id),
    CONSTRAINT chk_customer_link
        CHECK ((role = 'customer' AND customer_id IS NOT NULL)
            OR (role <> 'customer' AND customer_id IS NULL))
);

CREATE ROLE app_auth LOGIN PASSWORD 'auth123';
GRANT USAGE ON SCHEMA bank TO app_auth;
GRANT SELECT, INSERT ON bank.app_users TO app_auth;
GRANT USAGE, SELECT ON SEQUENCE bank.app_users_user_id_seq TO app_auth;