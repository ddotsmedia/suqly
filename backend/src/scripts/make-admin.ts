/*
 * Admin account tool. Runs against the database in DB_* env vars (inside the backend container).
 *
 *   node backend/dist/scripts/make-admin.js <email> [admin|moderator|buyer]   set the role of a registered account
 *   node backend/dist/scripts/make-admin.js --lock <email>                    make an account a buyer with an unusable password
 *   node backend/dist/scripts/make-admin.js --set-password <email>            give an account a new random password (printed once)
 *   node backend/dist/scripts/make-admin.js --list                           list admin and moderator accounts
 *
 * Uses plain SQL (no TypeORM sync), touches one row, and prints what it changed.
 */
import { Client } from 'pg';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

const ROLES = ['admin', 'moderator', 'buyer'];

async function main() {
  const args = process.argv.slice(2);
  const db = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'suqly_dev',
  });
  await db.connect();
  try {
    if (args[0] === '--list') {
      const { rows } = await db.query("SELECT id, email, role, created_at FROM users WHERE role IN ('admin','moderator','staff') ORDER BY id");
      console.table(rows);
      return;
    }
    if (args[0] === '--lock') {
      const email = (args[1] || '').trim().toLowerCase();
      if (!email) throw new Error('Usage: --lock <email>');
      const hash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
      const { rowCount } = await db.query("UPDATE users SET role = 'buyer', password_hash = $2 WHERE lower(email) = $1", [email, hash]);
      console.log(rowCount ? `Locked ${email}: role buyer, password replaced with a random one.` : `No account with email ${email}.`);
      return;
    }
    if (args[0] === '--set-password') {
      const email = (args[1] || '').trim().toLowerCase();
      if (!email) throw new Error('Usage: --set-password <email>');
      const password = crypto.randomBytes(12).toString('base64url');
      const hash = await bcrypt.hash(password, 10);
      const { rows } = await db.query('UPDATE users SET password_hash = $2 WHERE lower(email) = $1 RETURNING id, role', [email, hash]);
      if (!rows.length) throw new Error(`No account with email ${email}.`);
      await db.query(
        "INSERT INTO audit_logs (\"userId\", action, \"tableName\", \"recordId\", \"oldValues\", \"newValues\") VALUES (NULL, 'user.password.cli', 'users', $1, NULL, NULL)",
        [rows[0].id],
      ).catch(() => undefined);
      console.log(`${email} (#${rows[0].id}, role ${rows[0].role}) new temporary password: ${password}`);
      console.log('Sign in with it, then change it under Account settings on suqly.com.');
      return;
    }
    const email = (args[0] || '').trim().toLowerCase();
    const role = (args[1] || 'admin').trim();
    if (!email || !ROLES.includes(role)) throw new Error(`Usage: <email> [${ROLES.join('|')}]`);
    const before = await db.query('SELECT id, role FROM users WHERE lower(email) = $1', [email]);
    if (!before.rowCount) throw new Error(`No account with email ${email}. Register it on the site first.`);
    await db.query('UPDATE users SET role = $2 WHERE id = $1', [before.rows[0].id, role]);
    await db.query(
      "INSERT INTO audit_logs (\"userId\", action, \"tableName\", \"recordId\", \"oldValues\", \"newValues\") VALUES (NULL, 'user.role.cli', 'users', $1, $2, $3)",
      [before.rows[0].id, JSON.stringify({ role: before.rows[0].role }), JSON.stringify({ role })],
    ).catch(() => undefined); // the log is best effort; the role change already happened
    console.log(`${email} (#${before.rows[0].id}): ${before.rows[0].role} -> ${role}`);
  } finally {
    await db.end();
  }
}

main().catch((e) => {
  console.error((e as Error).message);
  process.exit(1);
});
