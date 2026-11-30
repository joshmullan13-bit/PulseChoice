// Runs supabase/functions/stripe-webhook with fake Stripe and Supabase APIs, and checks what it records.
// Usage: deno run --allow-env --allow-read --allow-net tools/test/test_webhook.ts
import Stripe from 'npm:stripe@17.7.0';

const SECRET = 'whsec_test_local';
Deno.env.set('STRIPE_SECRET_KEY', 'sk_test_local');
Deno.env.set('STRIPE_WEBHOOK_SECRET', SECRET);
Deno.env.set('SUPABASE_URL', 'https://db.test');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'service-role-test');

const PLAYER = '11111111-2222-4333-8444-555555555555';
const end = Math.floor(Date.now() / 1000) + 30 * 86400;
const subs: Record<string, unknown> = {
  sub_1: { id: 'sub_1', object: 'subscription', customer: 'cus_1', status: 'active', cancel_at_period_end: false, cancel_at: null,
           items: { data: [{ current_period_end: end }] } },
};
const writes: { method: string; url: string; body: unknown }[] = [];
const realFetch = globalThis.fetch;
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const req = new Request(input, init);
  const url = new URL(req.url);
  if (url.hostname === 'api.stripe.com') {
    const id = url.pathname.split('/').pop()!;
    return new Response(JSON.stringify(subs[id] ?? { error: { message: 'No such subscription' } }), { status: subs[id] ? 200 : 404, headers: { 'Content-Type': 'application/json' } });
  }
  if (url.hostname === 'db.test') {
    if (req.headers.get('apikey') !== 'service-role-test') throw new Error('service key not sent');
    const body = req.method === 'GET' ? null : JSON.parse(await req.text());
    writes.push({ method: req.method, url: url.pathname + url.search, body });
    return new Response(JSON.stringify(req.method === 'PATCH' ? [{ player_id: PLAYER }] : []), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  return realFetch(input, init);
};
let handler: (r: Request) => Promise<Response> = async () => new Response('');
// deno-lint-ignore no-explicit-any
(Deno as any).serve = (h: typeof handler) => { handler = h; };
await import('../../supabase/functions/stripe-webhook/index.ts');

const stripe = new Stripe('sk_test_local');
let passed = 0;
const ok = (c: unknown, m: string) => { if (!c) { console.error('FAILED: ' + m); Deno.exit(1); } passed++; console.log('  ✓ ' + m); };
async function send(event: unknown, secret = SECRET) {
  const payload = JSON.stringify(event);
  const header = await stripe.webhooks.generateTestHeaderStringAsync({ payload, secret });
  return handler(new Request('https://fn.test/stripe-webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': header } }));
}

console.log('Stripe webhook');
let r = await send({ id: 'evt_0', type: 'checkout.session.completed', data: { object: {} } }, 'whsec_wrong');
ok(r.status === 400 && writes.length === 0, 'a request without a valid Stripe signature is refused');

r = await send({ id: 'evt_1', type: 'checkout.session.completed', data: { object: { id: 'cs_1', object: 'checkout.session', client_reference_id: PLAYER, customer: 'cus_1', subscription: 'sub_1' } } });
let w = writes.pop()!;
ok(r.status === 200 && w.method === 'POST' && /on_conflict=player_id/.test(w.url), 'checkout upserts the player row');
// deno-lint-ignore no-explicit-any
const row = (Array.isArray(w.body) ? w.body[0] : w.body) as any;
ok(row.player_id === PLAYER && row.customer === 'cus_1' && row.status === 'active' && row.cancelling === false
   && Math.abs(Date.parse(row.period_end) / 1000 - end) < 2, 'with the status and paid-up date from Stripe');

r = await send({ id: 'evt_2', type: 'checkout.session.completed', data: { object: { id: 'cs_2', client_reference_id: 'not-a-uuid', subscription: 'sub_1' } } });
ok(r.status === 200 && writes.length === 0, 'a checkout without a TenFold player is ignored');

subs.sub_1 = { ...(subs.sub_1 as object), cancel_at_period_end: true };
r = await send({ id: 'evt_3', type: 'customer.subscription.updated', data: { object: { id: 'sub_1', object: 'subscription', customer: 'cus_1' } } });
w = writes.pop()!;
// deno-lint-ignore no-explicit-any
ok(r.status === 200 && w.method === 'PATCH' && /customer=eq.cus_1/.test(w.url) && (w.body as any).cancelling === true, 'cancelling is recorded against the customer');

r = await send({ id: 'evt_4', type: 'customer.subscription.deleted', data: { object: { ...(subs.sub_1 as object), status: 'canceled' } } });
w = writes.pop()!;
// deno-lint-ignore no-explicit-any
ok(r.status === 200 && (w.body as any).status === 'canceled', 'an ended subscription is recorded');

r = await send({ id: 'evt_5', type: 'invoice.paid', data: { object: { id: 'in_1', object: 'invoice', parent: { subscription_details: { subscription: 'sub_1' } } } } });
ok(r.status === 200 && writes.pop()!.method === 'PATCH', 'a renewal payment refreshes the record');

r = await send({ id: 'evt_6', type: 'invoice.paid', data: { object: { id: 'in_2', subscription: 'sub_missing' } } });
ok(r.status === 500, 'a failure asks Stripe to retry');

r = await send({ id: 'evt_7', type: 'customer.created', data: { object: {} } });
ok(r.status === 200 && writes.length === 0, 'other events are acknowledged and ignored');
// One-off purchase (the current way to buy Unlimited).
r = await send({ id: 'evt_8', type: 'checkout.session.completed', data: { object: { id: 'cs_3', object: 'checkout.session', mode: 'payment', payment_status: 'paid',
  client_reference_id: PLAYER, customer: null, payment_intent: 'pi_1' } } });
w = writes.pop()!;
// deno-lint-ignore no-explicit-any
const life = (Array.isArray(w.body) ? w.body[0] : w.body) as any;
ok(r.status === 200 && w.method === 'POST' && life.status === 'lifetime' && life.period_end === null && life.subscription === 'pi_1' && life.player_id === PLAYER,
  'a one-off purchase records Unlimited for good');
r = await send({ id: 'evt_9', type: 'checkout.session.completed', data: { object: { id: 'cs_4', mode: 'payment', payment_status: 'unpaid', client_reference_id: PLAYER, payment_intent: 'pi_2' } } });
ok(r.status === 200 && writes.length === 0, 'an unpaid checkout (bank transfer pending) unlocks nothing yet');
r = await send({ id: 'evt_10', type: 'checkout.session.async_payment_succeeded', data: { object: { id: 'cs_4', mode: 'payment', payment_status: 'paid', client_reference_id: PLAYER, payment_intent: 'pi_2' } } });
// deno-lint-ignore no-explicit-any
ok(r.status === 200 && (writes.pop()!.body as any).status === 'lifetime', 'and unlocks when that payment arrives');
r = await send({ id: 'evt_11', type: 'charge.refunded', data: { object: { id: 'ch_1', object: 'charge', payment_intent: 'pi_1', refunded: true } } });
w = writes.pop()!;
// deno-lint-ignore no-explicit-any
ok(r.status === 200 && w.method === 'PATCH' && /subscription=eq.pi_1/.test(w.url) && (w.body as any).status === 'refunded', 'a full refund takes Unlimited away');
r = await send({ id: 'evt_12', type: 'charge.refunded', data: { object: { id: 'ch_2', payment_intent: 'pi_1', refunded: false } } });
ok(r.status === 200 && writes.length === 0, 'a part refund keeps it');
r = await send({ id: 'evt_13', type: 'charge.dispute.created', data: { object: { id: 'dp_1', object: 'dispute', payment_intent: 'pi_2', status: 'needs_response' } } });
w = writes.pop()!;
// deno-lint-ignore no-explicit-any
ok(r.status === 200 && w.method === 'PATCH' && /subscription=eq.pi_2/.test(w.url) && /status=eq.lifetime/.test(w.url) && (w.body as any).status === 'disputed', 'a chargeback takes Unlimited away');
r = await send({ id: 'evt_14', type: 'charge.dispute.closed', data: { object: { id: 'dp_1', object: 'dispute', payment_intent: 'pi_2', status: 'lost' } } });
ok(r.status === 200 && writes.length === 0, 'a lost chargeback keeps it away');
r = await send({ id: 'evt_15', type: 'charge.dispute.closed', data: { object: { id: 'dp_2', object: 'dispute', payment_intent: 'pi_2', status: 'won' } } });
w = writes.pop()!;
// deno-lint-ignore no-explicit-any
ok(r.status === 200 && /status=eq.disputed/.test(w.url) && (w.body as any).status === 'lifetime', 'a won chargeback gives it back');
console.log(`\n${passed} checks passed`);
