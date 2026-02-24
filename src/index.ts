import 'dotenv/config';
import http from 'http';
import { Hono } from 'hono';
import { getRequestListener } from '@hono/node-server';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { isInitializeRequest } from '@modelcontextprotocol/sdk/types.js';
import type { IncomingMessage, ServerResponse } from 'http';

import { getApiKey } from './db.js';
import { registerTools } from './tools.js';
import { handleCheckout, handleWebhook, handleSuccess } from './stripe.js';
import { getLandingPage } from './landing.js';
import { adminAuth, getAdminPage } from './admin.js';

// ── MCP Server ───────────────────────────────────────────────────────────────

const mcpServer = new McpServer({
  name: 'MCPKit Server',
  version: '1.0.0',
});

registerTools(mcpServer);

// Session map for stateful connections
const transports = new Map<string, StreamableHTTPServerTransport>();

// ── MCP request handler ──────────────────────────────────────────────────────

async function handleMcpRequest(req: IncomingMessage, res: ServerResponse) {
  // Validate API key
  const auth = req.headers['authorization'];
  if (!auth || !auth.startsWith('Bearer ')) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Missing API key. Add Authorization: Bearer mcp_...' }));
    return;
  }

  const key = auth.slice(7).trim();
  const record = getApiKey(key);

  if (!record || !record.active) {
    res.writeHead(401, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Invalid or inactive API key.' }));
    return;
  }

  if (record.credits_remaining <= 0) {
    res.writeHead(402, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'No credits remaining. Please renew your subscription.' }));
    return;
  }

  const sessionId = req.headers['mcp-session-id'] as string | undefined;

  if (req.method === 'POST') {
    // Read the body
    const body = await readBody(req);
    let parsed: unknown;
    try {
      parsed = JSON.parse(body);
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid JSON body' }));
      return;
    }

    let transport: StreamableHTTPServerTransport;

    if (!sessionId && isInitializeRequest(parsed)) {
      // New session
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => crypto.randomUUID(),
      });
      await mcpServer.connect(transport);
      const sid = transport.sessionId!;
      transports.set(sid, transport);
      transport.onclose = () => transports.delete(sid);
    } else if (sessionId && transports.has(sessionId)) {
      transport = transports.get(sessionId)!;
    } else {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid or missing session. Send initialize first.' }));
      return;
    }

    await transport.handleRequest(req, res, parsed);

  } else if (req.method === 'GET') {
    // SSE stream reconnection
    if (!sessionId || !transports.has(sessionId)) {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Session not found' }));
      return;
    }
    const transport = transports.get(sessionId)!;
    await transport.handleRequest(req, res, undefined);

  } else if (req.method === 'DELETE') {
    if (sessionId && transports.has(sessionId)) {
      const transport = transports.get(sessionId)!;
      await transport.close();
      transports.delete(sessionId);
    }
    res.writeHead(200);
    res.end();

  } else {
    res.writeHead(405);
    res.end('Method Not Allowed');
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk: Buffer) => (data += chunk.toString()));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

// ── Hono app (all non-MCP routes) ────────────────────────────────────────────

const app = new Hono();

app.get('/', (c) => {
  const cancelled = c.req.query('cancelled') === 'true';
  return c.html(getLandingPage(cancelled));
});

app.post('/checkout', handleCheckout);
app.post('/webhook', handleWebhook);
app.get('/success', handleSuccess);

app.get('/admin', adminAuth, (c) => c.html(getAdminPage()));

app.get('/health', (c) =>
  c.json({ status: 'ok', ts: new Date().toISOString(), sessions: transports.size })
);

// 404 fallback
app.notFound((c) => c.json({ error: 'Not found' }, 404));

// ── Combined server ──────────────────────────────────────────────────────────

const honoHandler = getRequestListener(app.fetch);

const server = http.createServer(async (req, res) => {
  const url = req.url || '/';
  const path = url.split('?')[0];

  if (path === '/mcp') {
    await handleMcpRequest(req, res);
  } else {
    // Let Hono handle everything else
    await honoHandler(req, res);
  }
});

const PORT = parseInt(process.env.PORT || '3000', 10);

server.listen(PORT, () => {
  console.log(`\n🚀 MCPKit server running at http://localhost:${PORT}`);
  console.log(`   Landing page:  http://localhost:${PORT}/`);
  console.log(`   MCP endpoint:  http://localhost:${PORT}/mcp`);
  console.log(`   Admin:         http://localhost:${PORT}/admin`);
  console.log(`   Health:        http://localhost:${PORT}/health\n`);
});
