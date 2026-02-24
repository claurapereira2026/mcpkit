# MCPKit - Build Brief

## What We're Building
A production-ready boilerplate/starter kit for developers who want to build and SELL paid, remote MCP (Model Context Protocol) servers. This is a product that will be sold for $39 on Gumroad.

## Target User
A developer who wants to monetize an MCP server but doesn't want to spend 2 weeks building auth, billing, and infrastructure from scratch.

## Tech Stack
- **Runtime:** Node.js + TypeScript
- **MCP SDK:** @modelcontextprotocol/sdk (latest)
- **Transport:** Streamable HTTP (remote - no local install by users)
- **Payments:** Stripe (checkout sessions)
- **Storage:** SQLite (via better-sqlite3) - keep it simple, zero dependencies
- **Deploy:** Railway-ready (railway.toml + Procfile)
- **Framework:** Hono (lightweight, fast HTTP framework)

## Core Features to Build

### 1. MCP Server with 2 example tools
- `hello_world` tool - takes a name, returns a greeting (simple demo)
- `word_count` tool - counts words in a text (slightly useful demo)
- Both tools check API key before executing

### 2. API Key System
- SQLite table: `api_keys` (id, key, email, credits_remaining, created_at, last_used_at, active)
- Keys are random 32-byte hex strings with prefix `mcp_`
- Middleware that validates `Authorization: Bearer mcp_xxx` header on every MCP request
- Deducts 1 credit per tool call
- Returns 401 if no key, 402 if out of credits, 403 if key inactive

### 3. Stripe Checkout
- POST /checkout - creates a Stripe checkout session
  - Body: { email, plan } where plan is "starter" or "pro"
  - Starter: $9/month → 1000 credits
  - Pro: $29/month → 5000 credits
- POST /webhook - Stripe webhook handler
  - On checkout.session.completed: generate API key, email it to customer (just log it for now, email later)
  - On invoice.payment_succeeded: add credits to existing key
- GET /success?session_id=xxx - simple success page showing the API key

### 4. Simple Landing Page (HTML)
- GET / - single HTML page (inline, no frameworks)
  - Headline: "Build and sell your MCP server in minutes"
  - 3 features listed
  - Pricing table (Starter $9/mo, Pro $29/mo)
  - "Get your API key" button → triggers checkout
  - Clean, minimal, dark theme

### 5. Admin endpoint (simple, password protected)
- GET /admin - shows: total keys, active keys, total credits sold, requests today
- Basic auth: ADMIN_PASSWORD env var

### 6. Rate Limiting
- In-memory rate limiting: max 60 requests per minute per API key
- Returns 429 with retry-after header

## File Structure
```
mcpkit/
├── src/
│   ├── index.ts          # Main server entry
│   ├── db.ts             # SQLite setup + queries
│   ├── auth.ts           # API key middleware
│   ├── tools.ts          # MCP tool definitions
│   ├── stripe.ts         # Stripe checkout + webhook
│   ├── landing.ts        # HTML landing page
│   └── admin.ts          # Admin dashboard
├── .env.example
├── railway.toml
├── package.json
├── tsconfig.json
└── README.md
```

## Environment Variables (.env.example)
```
PORT=3000
DATABASE_PATH=./data/mcpkit.db
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_STARTER_PRICE_ID=price_...
STRIPE_PRO_PRICE_ID=price_...
ADMIN_PASSWORD=changeme
BASE_URL=https://your-app.railway.app
```

## README.md Content
Should include:
1. What this is (1 paragraph)
2. Quick start (clone → env vars → npm install → npm run dev)
3. How to customize (swap out the example tools with your own)
4. How to deploy to Railway (step by step)
5. How to set up Stripe (step by step - create products, get keys, set up webhook)
6. How to go from template → your own paid MCP server in under an hour

## Important Notes
- Keep it simple. This is a starter kit, not a framework.
- All TypeScript, strict mode
- No external auth services (no Auth0, no Clerk) - just API keys in SQLite
- The MCP server endpoint is: POST /mcp (with optional GET for SSE)
- Validate Stripe webhooks properly (check signature)
- Don't store Stripe keys in code, only env vars

## When Done
Run: openclaw system event --text "MCPKit build complete - code ready in /Users/louispereira/Projects/mcpkit" --mode now
