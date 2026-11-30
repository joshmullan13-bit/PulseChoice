// TenFold: buying Unlimited with PayPal (or a card through PayPal), a one-off £3.99.
// The game calls this function twice: "create" makes a PayPal order for the signed-in player, and
// "capture" takes the payment after they approve it, checks it with PayPal, and only then switches on
// Unlimited (public.subscriptions, status 'lifetime').
//
// Secrets (Supabase: Edge Functions -> Secrets; never put them in the website):
//   PAYPAL_CLIENT_ID   from developer.paypal.com -> Apps & Credentials (also goes in config.js, it's public)
//   PAYPAL_SECRET      the app's secret (keep this one private)
//   PAYPAL_ENV         "sandbox" while testing, "live" when taking real money
// SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY are provided by Supabase.
// Keep "Enforce JWT verification" ON: only signed-in players can call it.
import { createClient } from 'npm:@supabase/supabase-js@2.49.1';

const PRICE = '3.99', CURRENCY = 'GBP';
const API = () => (Deno.env.get('PAYPAL_ENV') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '', { auth: { persistSession: false } });
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function paypalToken(): Promise<string> {
  const basic = btoa(`${Deno.env.get('PAYPAL_CLIENT_ID') ?? ''}:${Deno.env.get('PAYPAL_SECRET') ?? ''}`);
  const r = await fetch(`${API()}/v1/oauth2/token`, {
    method: 'POST', headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error(`PayPal sign-in failed (${r.status})`);
  return (await r.json()).access_token;
}
async function paypal(path: string, init: RequestInit = {}) {
  const r = await fetch(`${API()}${path}`, { ...init, headers: { Authorization: `Bearer ${await paypalToken()}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) } });
  const body = await r.json().catch(() => ({}));
  return { status: r.status, body };
}
// The capture we trust: completed, the right amount in pounds, for this player.
function goodCapture(order: any, uid: string) {
  const unit = order?.purchase_units?.[0];
  const cap = unit?.payments?.captures?.[0];
  return order?.status === 'COMPLETED' && cap?.status === 'COMPLETED' && cap.amount?.currency_code === CURRENCY
    && cap.amount?.value === PRICE && (cap.custom_id ?? unit?.custom_id) === uid ? cap : null;
}

export async function handle(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return reply({ error: 'POST only' }, 405);
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer /, '');
  const { data: u } = await db.auth.getUser(jwt);
  const user = u?.user;
  if (!user) return reply({ error: 'Please sign in again.' }, 401);
  if (user.is_anonymous || !user.email) return reply({ error: 'Create a free account first, so Unlimited is yours on every device.' }, 403);
  const body = await req.json().catch(() => ({}));
  try {
    if (body.action === 'create') {
      const { data: have } = await db.from('subscriptions').select('status').eq('player_id', user.id).maybeSingle();
      if (have?.status === 'lifetime') return reply({ already: true });
      const r = await paypal('/v2/checkout/orders', {
        method: 'POST',
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [{ amount: { currency_code: CURRENCY, value: PRICE }, description: 'TenFold Unlimited (one-off, yours for good)', custom_id: user.id }],
          application_context: { brand_name: 'TenFold', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' },
        }),
      });
      if (r.status >= 300 || !r.body.id) throw new Error(`PayPal order failed (${r.status})`);
      return reply({ id: r.body.id });
    }
    if (body.action === 'capture') {
      const id = String(body.orderID ?? '');
      if (!/^[A-Z0-9-]{5,40}$/.test(id)) return reply({ error: 'That payment is not valid.' }, 400);
      let r = await paypal(`/v2/checkout/orders/${id}/capture`, { method: 'POST' });
      // Already captured (a double tap, or a retry): read the order instead.
      if (r.status === 422) r = await paypal(`/v2/checkout/orders/${id}`);
      const cap = goodCapture(r.body, user.id);
      if (!cap) return reply({ error: "The payment didn't go through. You haven't been charged." }, 402);
      const { error } = await db.from('subscriptions').upsert({
        player_id: user.id, customer: r.body?.payer?.payer_id ?? null, subscription: cap.id, status: 'lifetime',
        period_end: null, cancelling: false, updated_at: new Date().toISOString(),
      }, { onConflict: 'player_id' });
      if (error) throw error;
      return reply({ ok: true });
    }
    return reply({ error: 'Unknown action' }, 400);
  } catch (e) {
    console.error('paypal', (e as Error).message);
    return reply({ error: 'PayPal is busy. Please try again in a moment.' }, 502);
  }
}

if (import.meta.main) Deno.serve(handle);
