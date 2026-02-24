# MCPKit — Production Starter for Paid MCP Servers

**Ship a paid, remote MCP server in under an hour.**

MCPKit is a production-ready TypeScript boilerplate that handles everything you *don't* want to build yourself — auth, billing, credits, rate limiting, deploy config — so you can focus on the tools that actually make your MCP server unique.

## What's included

| Feature | Details |
|---|---|
| 🔑 API key auth | Secure `mcp_xxx` keys, validated on every request |
| 💳 Stripe billing | Checkout sessions, subscription renewals, webhook handling |
| 🪙 Credit system | 1 credit deducted per tool call, configurable per plan |
| ⚡ Rate limiting | 60 req/min per key, in-memory, zero deps |
| 📊 Usage logging | Every call logged to SQLite |
| 🖥️ Admin dashboard | Total keys, credits sold, requests today |
| 🌐 Remote transport | Streamable HTTP — users just add a URL to their config |
| 🚀 Deploy ready | Railway config + health check included |
| 📄 Landing page | Clean dark-mode HTML page with pricing table |
| 🛠️ 2 example tools | Swap with your own logic |

---

## Quick Start

### 1. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/mcpkit.git my-mcp-server
cd my-mcp-server
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` and fill in your values (see [Environment Variables](#environment-variables) below).

### 3. Run locally

```bash
npm run dev
```

Server starts at `http://localhost:3000`. Visit it to see the landing page.

---

## Build Your MCP Server

### Step 1: Replace the example tools

Open `src/tools.ts`. You'll see two demo tools: `hello_world` and `word_count`.

Replace them with your actual tools:

```typescript
server.tool(
  'my_tool',                          // tool name (snake_case)
  'What this tool does',              // description (the AI sees this)
  {
    input: z.string().describe('What this param does'),
  },
  async ({ input }) => {
    // Your logic here
    const result = await doSomething(input);
    return {
      content: [{ type: 'text', text: result }],
    };
  }
);
```

Each tool call automatically deducts 1 credit from the caller's balance.

### Step 2: Update the landing page

Edit `src/landing.ts` to reflect your product name, description, and features. The pricing, checkout flow, and Stripe integration all work without touching.

### Step 3: Set up Stripe

1. Go to [Stripe Dashboard → Products](https://dashboard.stripe.com/products)
2. Create two products: **Starter** ($9/mo) and **Pro** ($29/mo)
3. Copy the **Price IDs** (format: `price_xxx`) into your `.env`
4. Set up a webhook endpoint pointing to `https://your-domain.com/webhook`
5. Subscribe to events: `checkout.session.completed`, `invoice.payment_succeeded`
6. Copy the webhook signing secret into `STRIPE_WEBHOOK_SECRET`

For local Stripe webhook testing:
```bash
# Install Stripe CLI: https://stripe.com/docs/stripe-cli
stripe listen --forward-to localhost:3000/webhook
```

### Step 4: Deploy to Railway

1. Push your repo to GitHub (make sure `.env` is in `.gitignore`)
2. Go to [Railway](https://railway.app) → New Project → Deploy from GitHub repo
3. Add your environment variables in Railway's settings
4. Railway will build and deploy automatically

Your MCP server will be live at `https://your-app.up.railway.app`.

---

## Environment Variables

```env
PORT=3000                          # Server port
DATABASE_PATH=./data/mcpkit.db     # SQLite file path

STRIPE_SECRET_KEY=sk_live_...      # Your Stripe secret key
STRIPE_WEBHOOK_SECRET=whsec_...    # Stripe webhook signing secret
STRIPE_STARTER_PRICE_ID=price_...  # Starter plan price ID
STRIPE_PRO_PRICE_ID=price_...      # Pro plan price ID

ADMIN_PASSWORD=changeme            # Admin dashboard password
BASE_URL=https://your-app.railway.app  # Your deployed URL
```

---

## MCP Client Configuration

Once deployed, users add this to their Claude Desktop / Cursor config:

**Claude Desktop** (`~/Library/Application Support/Claude/claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "my-server": {
      "url": "https://your-app.railway.app/mcp",
      "headers": {
        "Authorization": "Bearer mcp_their_api_key_here"
      }
    }
  }
}
```

**Cursor** (`.cursor/mcp.json` in project root or `~/.cursor/mcp.json` globally):
```json
{
  "mcpServers": {
    "my-server": {
      "url": "https://your-app.railway.app/mcp",
      "headers": {
        "Authorization": "Bearer mcp_their_api_key_here"
      }
    }
  }
}
```

---

## API Reference

### `POST /checkout`
Create a Stripe checkout session.
```json
{ "email": "user@example.com", "plan": "starter" }
```
Returns: `{ "url": "https://checkout.stripe.com/..." }`

### `POST /webhook`
Stripe webhook handler. Point your Stripe webhook here.

### `GET /success?session_id=xxx`
Post-payment page that shows the user their API key.

### `GET /admin`
Admin dashboard (Basic Auth: no username, password = `ADMIN_PASSWORD`).

### `GET /health`
Health check: `{ "status": "ok", "ts": "..." }`

### `POST /mcp` / `GET /mcp`
The MCP endpoint. Requires `Authorization: Bearer mcp_xxx` header.

---

## Architecture

```
src/
├── index.ts      → Hono app, MCP server setup, route wiring
├── db.ts         → SQLite: api_keys, usage_log, stripe_events tables
├── auth.ts       → API key validation middleware + rate limiter
├── tools.ts      → 🔧 YOUR MCP TOOLS LIVE HERE
├── stripe.ts     → Checkout, webhook, success page
├── landing.ts    → HTML landing page
└── admin.ts      → Admin dashboard + basic auth
```

**Database tables:**
- `api_keys` — key, email, plan, credits, Stripe IDs
- `usage_log` — every tool call, timestamped
- `stripe_events` — idempotency guard for webhook replays

---

## Credits & Pricing Logic

- Each plan has a credit balance: Starter = 1,000/mo, Pro = 5,000/mo
- Every tool call deducts 1 credit
- On subscription renewal, credits are automatically topped up
- Out of credits → 402 response
- Inactive key → 401 response
- Over rate limit → 429 response with `Retry-After`

To change the number of credits per tool call, edit the `deductCredit` call in `src/auth.ts` and your tool handler.

---

## Frequently Asked Questions

**Can I use this with any MCP client?**
Yes — it uses the standard Streamable HTTP transport. Works with Claude Desktop, Cursor, Windsurf, VS Code Copilot, and any other MCP-compatible client.

**Can I make tools free (no credit deduction)?**
Yes — just skip the credit deduction in specific tools. The auth middleware still validates the key is active, but you can bypass `consumeCredit()`.

**What happens when a user runs out of credits?**
They get a `402 Payment Required` response. Their subscription renewal will automatically restore credits at the start of the next billing period.

**Can I change the credit amounts per plan?**
Yes — edit the `PLANS` object in `src/stripe.ts` and update `src/landing.ts` to match.

**What database does this use?**
SQLite via `better-sqlite3`. Zero external dependencies, persists to a single file. For high-volume production use, swap in a Postgres connection via `@planetscale/database` or similar.

---

## License

MIT — do whatever you want with this. Build something great.

---

*Built with [MCP SDK](https://github.com/modelcontextprotocol/typescript-sdk) · [Hono](https://hono.dev) · [Stripe](https://stripe.com) · [better-sqlite3](https://github.com/WiseLibs/better-sqlite3)*
