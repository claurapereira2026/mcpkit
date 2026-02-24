import { Context, Next } from 'hono';
import { getStats } from './db.js';

// Basic auth middleware for admin routes
export async function adminAuth(c: Context, next: Next) {
  const auth = c.req.header('Authorization');
  const password = process.env.ADMIN_PASSWORD || 'changeme';
  const expected = 'Basic ' + Buffer.from(`:${password}`).toString('base64');

  if (!auth || auth !== expected) {
    c.header('WWW-Authenticate', 'Basic realm="MCPKit Admin"');
    return c.text('Unauthorized', 401);
  }
  await next();
}

export function getAdminPage(): string {
  const stats = getStats();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>MCPKit Admin</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, sans-serif; background: #0a0a10; color: #e2e2f0; padding: 2rem; }
    h1 { font-size: 1.5rem; font-weight: 700; margin-bottom: 2rem; color: #a78bfa; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
    .stat { background: #13131d; border: 1px solid #1e1e2e; border-radius: 10px; padding: 1.5rem; }
    .stat-label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.06em; color: #6b6b85; margin-bottom: 0.5rem; }
    .stat-value { font-size: 2rem; font-weight: 700; }
    .meta { font-size: 0.8rem; color: #6b6b85; margin-top: 1rem; }
  </style>
</head>
<body>
  <h1>MCPKit Admin</h1>
  <div class="grid">
    <div class="stat">
      <div class="stat-label">Total Keys</div>
      <div class="stat-value">${stats.totalKeys}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Active Keys</div>
      <div class="stat-value">${stats.activeKeys}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Credits Sold</div>
      <div class="stat-value">${stats.totalCredits.toLocaleString()}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Requests Today</div>
      <div class="stat-value">${stats.requestsToday}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Requests Total</div>
      <div class="stat-value">${stats.requestsTotal.toLocaleString()}</div>
    </div>
  </div>
  <div class="meta">Last refreshed: ${new Date().toISOString()} · <a href="/admin" style="color:#7dd3fc">Refresh</a></div>
</body>
</html>`;
}
