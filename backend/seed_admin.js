require('dotenv').config();
const bcrypt = require('bcryptjs');
const { Client } = require('pg');

(async () => {
  const c = new Client({
    host: process.env.DB_HOST, port: process.env.DB_PORT, database: process.env.DB_NAME,
    user: 'postgres', password: process.env.ADMIN_PASSWORD,
  });
  await c.connect();
  const hash = await bcrypt.hash('pass123', 10);
  await c.query(
    `INSERT INTO bank.app_users (username, password_hash, role)
     VALUES ('admin', $1, 'admin')
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [hash]
  );
  console.log('admin user ready: admin / pass123');
  await c.end();
})().catch((e) => { console.error(e.message); process.exit(1); });