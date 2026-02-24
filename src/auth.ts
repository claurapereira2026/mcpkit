import { Context, Next } from 'hono';
import { getApiKey, deductCredit, ApiKey } from './db.js';

// In-memory rate limiter: key → { count, resetAt }
const rateLimits = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 60; // requests per minute
const WINDOW_MS = 60_000;

function checkRateLimit(apiKey: string): { allowed: boolean; retryAfter?: number } {
  const now = Date.now();
  const entry = rateLimits.get(apiKey);

  if (!entry || now > entry.resetAt) {
    rateLimits.set(apiKey, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (entry.count >= RATE_LIMIT) {
    return { allowed: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count++;
  return { allowed: true };
}

// Middleware: validate API key + check credits + deduct on tool calls
export async function authMiddleware(c: Context, next: Next) {
  const auth = c.req.header('Authorization');
  if (!auth || !auth.startsWith('Bearer ')) {
    return c.json({ error: 'Missing API key. Add Authorization: Bearer mcp_...' }, 401);
  }

  const key = auth.slice(7).trim();
  const record = getApiKey(key);

  if (!record || !record.active) {
    return c.json({ error: 'Invalid or inactive API key.' }, 401);
  }

  // Rate limit
  const rl = checkRateLimit(key);
  if (!rl.allowed) {
    c.header('Retry-After', String(rl.retryAfter));
    return c.json({ error: 'Rate limit exceeded. Max 60 requests/minute.' }, 429);
  }

  // Attach key record to context for use in tools
  c.set('apiKey', record);
  await next();
}

// Call this AFTER you know which tool is being invoked
export function consumeCredit(c: Context, toolName: string): boolean {
  const key: ApiKey = c.get('apiKey');
  if (key.credits_remaining <= 0) return false;
  return deductCredit(key.id, toolName);
}
