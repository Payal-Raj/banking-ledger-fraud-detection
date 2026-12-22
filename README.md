# SafeLedger — Banking Ledger with Fraud Detection

> **Bank • Transfer • Trust**
> Advanced Database semester project (SZABIST). The database does the heavy lifting: balanced books, safe concurrent transfers and fraud flagged before it hurts.

## Features
- **Customer:** dashboard, transfer money, statement with running balance
- **Teller:** customer lookup, cash counter (deposit / withdraw)
- **Fraud analyst:** alert queue, alert review (confirm fraud or false alarm), reviewed alerts
- **Admin:** system overview, live ledger integrity checks, fraud rules on/off, audit log

## Tech stack
| Layer | Technology |
|---|---|
| Database | PostgreSQL 16 (Docker) |
| Backend | Node.js, Express (thin API, no business logic) |
| Frontend | React (Vite), Bootstrap, Lucide icons |
| Auth | JWT, bcrypt |

## Database concepts used
- Double-entry ledger (every transaction has matching debit and credit entries)
- ACID transactions and row locking (`SELECT ... FOR UPDATE`)
- `SECURITY DEFINER` functions: `transfer_money`, `deposit`, `withdraw`, `review_alert`
- Triggers: fraud scoring, balanced-entry check, audit log
- Constraints: `CHECK` (no negative balance, no self-transfer, valid types), foreign keys
- Views, a materialized view and a window function (running balance)
- Roles and privileges: `customer_role`, `teller_role`, `analyst_role`, `admin_role`, including a column-level `GRANT`
- Audit log (`jsonb`) of every change

## Fraud rules
| Rule | What it checks | Points |
|---|---|---|
| LARGE_AMOUNT | Amount above 500,000 | 40 |
| VELOCITY | More than 5 transfers in 10 minutes | 30 |
| SPIKE | Amount 10x the customer average | 30 |
| NEW_BENEFICIARY | New account sending to a new beneficiary | 20 |
| ODD_HOURS | Activity between 2am and 5am | 10 |

## Architecture
```
React (5173)  →  Express API (4000)  →  PostgreSQL (5433)
                 one connection pool per database role
```
The API only checks the login token and calls the database. Every rule is enforced inside PostgreSQL.

## Run it locally
Requirements: Docker Desktop, Node.js 20+.

```bash
# 1. Database (runs db/00_init.sql ... 08_users.sql on first start)
docker compose up -d

# 2. Backend
cd backend
npm install
node seed_users.js
node seed_admin.js
node server.js

# 3. Sample data (from the project root)
Get-Content scripts/sample_data.sql | docker exec -i bank_db psql -U postgres -d mybank

# 4. Frontend
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

Create `backend/.env` (never commit it):
```
DB_HOST=localhost
DB_PORT=5433
DB_NAME=mybank
ADMIN_PASSWORD=<postgres password from docker-compose.yml>
AUTH_USER=app_auth
AUTH_PASSWORD=<app_auth password>
JWT_SECRET=<any long random text>
```

## Demo logins
| Role | Username | Password |
|---|---|---|
| Customer | ali | pass123 |
| Teller | teller | pass123 |
| Analyst | analyst | pass123 |
| Admin | admin | pass123 |

These are demo credentials only.

## Database diagram
```mermaid
erDiagram
    CUSTOMERS ||--o{ ACCOUNTS : owns
    CUSTOMERS ||--o{ APP_USERS : "logs in as"
    ACCOUNTS ||--o{ TRANSACTIONS : "sends (from)"
    ACCOUNTS ||--o{ TRANSACTIONS : "receives (to)"
    TRANSACTIONS ||--|{ LEDGER_ENTRIES : "has 2+ entries"
    ACCOUNTS ||--o{ LEDGER_ENTRIES : "is posted to"
    TRANSACTIONS ||--o{ ALERTS : "may raise"
    ACCOUNTS ||--o{ ALERTS : "is flagged"
    TRANSACTIONS |o--o| TRANSACTIONS : "reversal of"

    CUSTOMERS { int customer_id PK
        text full_name }
    APP_USERS { int user_id PK
        text username
        text password_hash
        text role
        int customer_id FK }
    ACCOUNTS { int account_id PK
        text account_number
        text account_type
        numeric balance
        text status
        int customer_id FK }
    TRANSACTIONS { bigint txn_id PK
        text txn_type
        numeric amount
        int from_account_id FK
        int to_account_id FK
        bigint reversal_of FK
        text description
        timestamptz created_at }
    LEDGER_ENTRIES { bigint entry_id PK
        bigint txn_id FK
        int account_id FK
        text direction
        numeric amount
        numeric balance_after
        timestamptz created_at }
    ALERTS { int alert_id PK
        bigint txn_id FK
        int account_id FK
        int risk_score
        text triggered_rules
        text status
        text reviewed_by
        timestamptz created_at }
    FRAUD_RULES { int rule_id PK
        text rule_code
        text description
        int points
        boolean is_active }
    AUDIT_LOG { bigint audit_id PK
        text table_name
        text operation
        jsonb row_data
        text changed_by
        timestamptz changed_at }
```

## Project structure
```
db/          SQL scripts, run in order on first start
backend/     Express API
frontend/    React app
scripts/     Sample data
```

## Author
Payal & Amit Kumar