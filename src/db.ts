import Database, { type Database as DatabaseType } from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const DB_PATH = process.env.DATABASE_PATH || './data/mcpkit.db';

// Ensure data directory exists
const dir = path.dirname(DB_PATH);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

export const db: DatabaseType = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS api_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'starter',
    credits_remaining INTEGER NOT NULL DEFAULT 0,
    total_credits_purchased INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_used_at TEXT,
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    active INTEGER NOT NULL DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS usage_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    api_key_id INTEGER NOT NULL,
    tool_name TEXT NOT NULL,
    credits_used INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (api_key_id) REFERENCES api_keys(id)
  );

  CREATE TABLE IF NOT EXISTS stripe_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stripe_event_id TEXT UNIQUE NOT NULL,
    event_type TEXT NOT NULL,
    processed_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// ── Key generation ───────────────────────────────────────────────────────────

export function generateApiKey(): string {
  return 'mcp_' + crypto.randomBytes(32).toString('hex');
}

// ── Key CRUD ─────────────────────────────────────────────────────────────────

export function createApiKey(opts: {
  email: string;
  plan: 'starter' | 'pro';
  credits: number;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
}): string {
  const key = generateApiKey();
  db.prepare(`
    INSERT INTO api_keys (key, email, plan, credits_remaining, total_credits_purchased, stripe_customer_id, stripe_subscription_id)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(key, opts.email, opts.plan, opts.credits, opts.credits, opts.stripeCustomerId ?? null, opts.stripeSubscriptionId ?? null);
  return key;
}

export function getApiKey(key: string): ApiKey | undefined {
  return db.prepare('SELECT * FROM api_keys WHERE key = ?').get(key) as ApiKey | undefined;
}

export function deductCredit(keyId: number, toolName: string): boolean {
  const result = db.prepare(`
    UPDATE api_keys
    SET credits_remaining = credits_remaining - 1, last_used_at = datetime('now')
    WHERE id = ? AND credits_remaining > 0 AND active = 1
  `).run(keyId);

  if (result.changes > 0) {
    db.prepare(`
      INSERT INTO usage_log (api_key_id, tool_name, credits_used)
      VALUES (?, ?, 1)
    `).run(keyId, toolName);
    return true;
  }
  return false;
}

export function addCredits(keyId: number, credits: number): void {
  db.prepare(`
    UPDATE api_keys
    SET credits_remaining = credits_remaining + ?,
        total_credits_purchased = total_credits_purchased + ?
    WHERE id = ?
  `).run(credits, credits, keyId);
}

export function getKeyByCustomerId(customerId: string): ApiKey | undefined {
  return db.prepare('SELECT * FROM api_keys WHERE stripe_customer_id = ?').get(customerId) as ApiKey | undefined;
}

export function markStripeEventProcessed(eventId: string, eventType: string): boolean {
  try {
    db.prepare(`
      INSERT INTO stripe_events (stripe_event_id, event_type)
      VALUES (?, ?)
    `).run(eventId, eventType);
    return true;
  } catch {
    return false; // Already processed (UNIQUE constraint)
  }
}

// ── Admin stats ──────────────────────────────────────────────────────────────

export function getStats() {
  const totalKeys = (db.prepare('SELECT COUNT(*) as n FROM api_keys').get() as { n: number }).n;
  const activeKeys = (db.prepare('SELECT COUNT(*) as n FROM api_keys WHERE active = 1').get() as { n: number }).n;
  const totalCredits = (db.prepare('SELECT SUM(total_credits_purchased) as n FROM api_keys').get() as { n: number | null }).n ?? 0;
  const requestsToday = (db.prepare("SELECT COUNT(*) as n FROM usage_log WHERE date(created_at) = date('now')").get() as { n: number }).n;
  const requestsTotal = (db.prepare('SELECT COUNT(*) as n FROM usage_log').get() as { n: number }).n;
  return { totalKeys, activeKeys, totalCredits, requestsToday, requestsTotal };
}

export interface ApiKey {
  id: number;
  key: string;
  email: string;
  plan: 'starter' | 'pro';
  credits_remaining: number;
  total_credits_purchased: number;
  created_at: string;
  last_used_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  active: number;
}
