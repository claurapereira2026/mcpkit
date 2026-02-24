import Stripe from 'stripe';
import { Context } from 'hono';
import {
  createApiKey,
  getKeyByCustomerId,
  addCredits,
  markStripeEventProcessed,
} from './db.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
  apiVersion: '2025-02-24.acacia',
});

const PLANS = {
  starter: {
    priceId: process.env.STRIPE_STARTER_PRICE_ID || '',
    credits: 1000,
    label: 'Starter',
  },
  pro: {
    priceId: process.env.STRIPE_PRO_PRICE_ID || '',
    credits: 5000,
    label: 'Pro',
  },
};

// POST /checkout
export async function handleCheckout(c: Context) {
  const body = await c.req.json<{ email: string; plan: 'starter' | 'pro' }>();
  const { email, plan } = body;

  if (!email || !plan || !PLANS[plan]) {
    return c.json({ error: 'Missing email or invalid plan (starter|pro)' }, 400);
  }

  const base = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      customer_email: email,
      line_items: [{ price: PLANS[plan].priceId, quantity: 1 }],
      success_url: `${base}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${base}/?cancelled=true`,
      metadata: { plan, email },
    });

    return c.json({ url: session.url });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Stripe error';
    console.error('Checkout error:', message);
    return c.json({ error: message }, 500);
  }
}

// GET /success?session_id=xxx
export async function handleSuccess(c: Context) {
  const sessionId = c.req.query('session_id');
  if (!sessionId) return c.redirect('/');

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.payment_status !== 'paid') {
      return c.html('<h1>Payment not complete yet. Please wait and refresh.</h1>');
    }

    // Look up customer to find their API key
    const customerId = session.customer as string;
    const existing = getKeyByCustomerId(customerId);
    const apiKey = existing?.key || 'Check your email — key was already sent.';

    return c.html(`
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>You're in! — MCPKit</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, sans-serif; background: #0f0f13; color: #e8e8f0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 2rem; }
    .card { background: #1a1a24; border: 1px solid #2a2a3a; border-radius: 12px; padding: 3rem; max-width: 540px; width: 100%; text-align: center; }
    h1 { font-size: 1.8rem; margin-bottom: 1rem; color: #a78bfa; }
    p { color: #9090a8; margin-bottom: 1.5rem; line-height: 1.6; }
    .key-box { background: #0f0f13; border: 1px solid #3a3a4a; border-radius: 8px; padding: 1rem; font-family: monospace; font-size: 0.85rem; word-break: break-all; color: #7dd3fc; margin: 1.5rem 0; }
    .note { font-size: 0.8rem; color: #606070; }
    code { background: #2a2a3a; padding: 0.2rem 0.4rem; border-radius: 4px; font-size: 0.85rem; }
  </style>
</head>
<body>
  <div class="card">
    <h1>🎉 You're in!</h1>
    <p>Your API key is ready. Add it to your MCP client config:</p>
    <div class="key-box">${apiKey}</div>
    <p>In your Claude Desktop or Cursor config:<br/>
    <code>"Authorization": "Bearer ${apiKey}"</code></p>
    <p class="note">Keep this key safe. You can find usage info at your MCP server's /admin endpoint.</p>
  </div>
</body>
</html>`);
  } catch (err) {
    console.error('Success page error:', err);
    return c.html('<h1>Something went wrong. Email us and we will sort it out.</h1>');
  }
}

// POST /webhook (Stripe webhook handler)
export async function handleWebhook(c: Context) {
  const sig = c.req.header('stripe-signature');
  const rawBody = await c.req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      rawBody,
      sig || '',
      process.env.STRIPE_WEBHOOK_SECRET || ''
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    return c.json({ error: 'Invalid signature' }, 400);
  }

  // Idempotency: skip if already processed
  if (!markStripeEventProcessed(event.id, event.type)) {
    return c.json({ received: true, skipped: 'duplicate' });
  }

  console.log(`[stripe] Processing event: ${event.type} (${event.id})`);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const email = (session.metadata?.email || session.customer_email) as string;
    const plan = (session.metadata?.plan || 'starter') as 'starter' | 'pro';
    const customerId = session.customer as string;
    const subscriptionId = session.subscription as string;

    // Check if key already exists for this customer
    const existing = getKeyByCustomerId(customerId);
    if (!existing) {
      const credits = PLANS[plan]?.credits || 1000;
      const key = createApiKey({ email, plan, credits, stripeCustomerId: customerId, stripeSubscriptionId: subscriptionId });
      console.log(`[stripe] Created new API key for ${email} (${plan} plan): ${key.slice(0, 16)}...`);
    }
  }

  if (event.type === 'invoice.payment_succeeded') {
    const invoice = event.data.object as Stripe.Invoice;
    const customerId = invoice.customer as string;
    const existing = getKeyByCustomerId(customerId);

    if (existing) {
      // Find which plan from line items
      const lineItem = (invoice as unknown as { lines: { data: Array<{ price: { id: string } }> } }).lines?.data?.[0];
      const priceId = lineItem?.price?.id;
      const plan = Object.values(PLANS).find(p => p.priceId === priceId);
      const credits = plan?.credits || 1000;
      addCredits(existing.id, credits);
      console.log(`[stripe] Added ${credits} credits to key ${existing.id} (renewal)`);
    }
  }

  return c.json({ received: true });
}
