export function getLandingPage(cancelled = false): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MCPKit — Build & Sell Your MCP Server</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0a0a10;
      --surface: #13131d;
      --border: #1e1e2e;
      --text: #e2e2f0;
      --muted: #6b6b85;
      --accent: #a78bfa;
      --accent2: #7dd3fc;
      --green: #4ade80;
    }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
    a { color: var(--accent2); }

    /* Nav */
    nav { border-bottom: 1px solid var(--border); padding: 1rem 2rem; display: flex; align-items: center; justify-content: space-between; max-width: 1100px; margin: 0 auto; }
    .logo { font-weight: 700; font-size: 1.1rem; letter-spacing: -0.02em; color: var(--text); }
    .logo span { color: var(--accent); }

    /* Hero */
    .hero { max-width: 700px; margin: 0 auto; padding: 6rem 2rem 4rem; text-align: center; }
    .badge { display: inline-block; background: rgba(167,139,250,0.15); color: var(--accent); border: 1px solid rgba(167,139,250,0.3); border-radius: 999px; padding: 0.3rem 0.9rem; font-size: 0.78rem; font-weight: 600; letter-spacing: 0.05em; text-transform: uppercase; margin-bottom: 1.5rem; }
    h1 { font-size: clamp(2rem, 5vw, 3.2rem); font-weight: 800; letter-spacing: -0.04em; line-height: 1.1; margin-bottom: 1.2rem; }
    h1 em { font-style: normal; background: linear-gradient(135deg, var(--accent), var(--accent2)); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .subtitle { font-size: 1.15rem; color: var(--muted); max-width: 520px; margin: 0 auto 2.5rem; }

    /* Features */
    .features { max-width: 900px; margin: 0 auto; padding: 3rem 2rem; display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; }
    .feature { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 1.5rem; }
    .feature-icon { font-size: 1.8rem; margin-bottom: 0.75rem; }
    .feature h3 { font-size: 1rem; font-weight: 600; margin-bottom: 0.5rem; }
    .feature p { color: var(--muted); font-size: 0.9rem; line-height: 1.5; }

    /* What's included */
    .includes { max-width: 700px; margin: 0 auto; padding: 2rem 2rem 4rem; }
    .includes h2 { font-size: 1.5rem; font-weight: 700; margin-bottom: 1.5rem; text-align: center; }
    .checklist { list-style: none; display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; }
    .checklist li { font-size: 0.9rem; color: var(--muted); padding: 0.4rem 0; }
    .checklist li::before { content: '✓ '; color: var(--green); font-weight: 700; }

    /* Pricing */
    .pricing { max-width: 800px; margin: 0 auto; padding: 2rem 2rem 6rem; text-align: center; }
    .pricing h2 { font-size: 1.5rem; font-weight: 700; margin-bottom: 0.5rem; }
    .pricing .sub { color: var(--muted); margin-bottom: 2.5rem; font-size: 0.95rem; }
    .plans { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; max-width: 580px; margin: 0 auto; }
    .plan { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 2rem; text-align: left; }
    .plan.featured { border-color: var(--accent); }
    .plan-name { font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin-bottom: 0.5rem; }
    .plan-price { font-size: 2.2rem; font-weight: 800; letter-spacing: -0.04em; margin-bottom: 0.25rem; }
    .plan-price span { font-size: 0.9rem; font-weight: 400; color: var(--muted); }
    .plan-credits { font-size: 0.85rem; color: var(--muted); margin-bottom: 1.5rem; }
    .plan-features { list-style: none; margin-bottom: 2rem; }
    .plan-features li { font-size: 0.88rem; color: var(--muted); padding: 0.3rem 0; }
    .plan-features li::before { content: '· '; color: var(--accent); }
    .btn { display: block; width: 100%; padding: 0.8rem; border-radius: 8px; font-size: 0.95rem; font-weight: 600; cursor: pointer; border: none; text-decoration: none; text-align: center; transition: opacity 0.15s; }
    .btn:hover { opacity: 0.85; }
    .btn-primary { background: var(--accent); color: #0a0a10; }
    .btn-secondary { background: var(--surface); color: var(--text); border: 1px solid var(--border); }

    /* Toast */
    .toast { display: none; background: #ef4444; color: white; padding: 0.75rem 1.5rem; border-radius: 8px; position: fixed; top: 1rem; right: 1rem; font-size: 0.9rem; z-index: 100; }
    .toast.show { display: block; }

    footer { border-top: 1px solid var(--border); padding: 2rem; text-align: center; color: var(--muted); font-size: 0.85rem; }
  </style>
</head>
<body>
  ${cancelled ? '<div class="toast show">Checkout cancelled. No charge was made.</div>' : ''}

  <div style="max-width:1100px;margin:0 auto">
    <nav>
      <div class="logo">MCP<span>Kit</span></div>
      <a href="#pricing" style="font-size:0.9rem;font-weight:600;color:var(--text);text-decoration:none">Get started →</a>
    </nav>
  </div>

  <div class="hero">
    <div class="badge">🔧 Production MCP Server Starter</div>
    <h1>Build & sell your<br/><em>MCP server</em> today</h1>
    <p class="subtitle">Skip the auth, billing, and infra boilerplate. MCPKit gives you a production-ready remote MCP server with Stripe payments, API keys, credits, and deploy config — ready in minutes.</p>
    <a href="#pricing" class="btn btn-primary" style="display:inline-block;width:auto;padding:0.9rem 2rem;font-size:1rem">Get your API key →</a>
  </div>

  <div class="features">
    <div class="feature">
      <div class="feature-icon">🔑</div>
      <h3>API Key Auth</h3>
      <p>Secure API key generation with per-key credit balances. Customers get a key instantly on payment.</p>
    </div>
    <div class="feature">
      <div class="feature-icon">💳</div>
      <h3>Stripe Billing</h3>
      <p>Checkout sessions, subscription renewals, and webhook handling all wired up and ready to go.</p>
    </div>
    <div class="feature">
      <div class="feature-icon">🌐</div>
      <h3>Remote Transport</h3>
      <p>Streamable HTTP transport — users add a URL to their config, no local install required.</p>
    </div>
    <div class="feature">
      <div class="feature-icon">📊</div>
      <h3>Usage Tracking</h3>
      <p>Every tool call is logged. Admin dashboard shows keys, credits sold, and requests today.</p>
    </div>
    <div class="feature">
      <div class="feature-icon">⚡</div>
      <h3>Rate Limiting</h3>
      <p>Per-key rate limiting (60 req/min) built in. Protects your server from runaway agents.</p>
    </div>
    <div class="feature">
      <div class="feature-icon">🚀</div>
      <h3>Deploy in 1 Click</h3>
      <p>Railway config included. Push to GitHub, connect Railway, set env vars — live in 5 minutes.</p>
    </div>
  </div>

  <div class="includes">
    <h2>What's included</h2>
    <ul class="checklist">
      <li>TypeScript MCP server (official SDK)</li>
      <li>Remote Streamable HTTP transport</li>
      <li>API key system (SQLite)</li>
      <li>Stripe checkout + webhooks</li>
      <li>Credit deduction per tool call</li>
      <li>Rate limiting (60 req/min/key)</li>
      <li>Usage logging per key</li>
      <li>Admin dashboard</li>
      <li>HTML landing page (this one)</li>
      <li>Railway deploy config</li>
      <li>Full README + setup guide</li>
      <li>2 example tools to customize</li>
    </ul>
  </div>

  <div class="pricing" id="pricing">
    <h2>Simple pricing</h2>
    <p class="sub">Pick a plan, get your API key, start using your MCP server immediately.</p>
    <div class="plans">
      <div class="plan">
        <div class="plan-name">Starter</div>
        <div class="plan-price">$9 <span>/mo</span></div>
        <div class="plan-credits">1,000 credits / month</div>
        <ul class="plan-features">
          <li>All tools included</li>
          <li>1 credit per tool call</li>
          <li>1,000 calls / month</li>
          <li>Email support</li>
        </ul>
        <button class="btn btn-secondary" onclick="checkout('starter')">Get started</button>
      </div>
      <div class="plan featured">
        <div class="plan-name" style="color:var(--accent)">Pro</div>
        <div class="plan-price">$29 <span>/mo</span></div>
        <div class="plan-credits">5,000 credits / month</div>
        <ul class="plan-features">
          <li>All tools included</li>
          <li>1 credit per tool call</li>
          <li>5,000 calls / month</li>
          <li>Priority support</li>
        </ul>
        <button class="btn btn-primary" onclick="checkout('pro')">Get started</button>
      </div>
    </div>
  </div>

  <footer>
    Built with MCPKit · <a href="https://github.com/YOUR_USERNAME/mcpkit">GitHub</a>
  </footer>

  <script>
    async function checkout(plan) {
      const email = prompt('Enter your email to get started:');
      if (!email || !email.includes('@')) return alert('Please enter a valid email.');

      try {
        const res = await fetch('/checkout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, plan }),
        });
        const data = await res.json();
        if (data.url) window.location.href = data.url;
        else alert(data.error || 'Something went wrong');
      } catch (e) {
        alert('Network error. Please try again.');
      }
    }

    // Auto-hide cancelled toast
    const toast = document.querySelector('.toast');
    if (toast && toast.classList.contains('show')) {
      setTimeout(() => toast.classList.remove('show'), 4000);
    }
  </script>
</body>
</html>`;
}
