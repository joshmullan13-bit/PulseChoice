// Runs supabase/functions/paypal with fake PayPal and Supabase APIs and checks it only unlocks
// Unlimited for a real, completed £3.99 payment by the signed-in player.
// Usage: deno run -A tools/test/test_paypal.ts
Deno.env.set('SUPABASE_URL', 'https://db.test');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'service-role-test');
Deno.env.set('PAYPAL_CLIENT_ID', 'cid'); Deno.env.set('PAYPAL_SECRET', 'sec'); Deno.env.set('PAYPAL_ENV', 'sandbox');
const USERS: Record<string, unknown> = {
  'tok-acct': { id: '11111111-1111-4111-8111-111111111111', email: 'a@b.c', is_anonymous: false },
  'tok-guest': { id: '22222222-2222-4222-8222-222222222222', email: '', is_anonymous: true },
};
const subs: Record<string, any> = {};
const orders: Record<string, any> = {};
let nextOrder = 1, captureAmount = '3.99';
const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const req = new Request(input, init), u = new URL(req.url);
  if (u.hostname === 'db.test') {
    if (u.pathname === '/auth/v1/user') { const t = (req.headers.get('authorization') ?? '').replace('Bearer ', ''); return USERS[t] ? json(USERS[t]) : json({ msg: 'bad jwt' }, 401); }
    if (u.pathname === '/rest/v1/subscriptions') {
      if (req.method === 'GET') { const id = (u.searchParams.get('player_id') ?? '').replace('eq.', ''); return json(subs[id] ? [subs[id]] : []); }
      const row = JSON.parse(await req.text()); const r = Array.isArray(row) ? row[0] : row; subs[r.player_id] = r; return json([]);
    }
  }
  if (u.hostname === 'api-m.sandbox.paypal.com') {
    if (u.pathname === '/v1/oauth2/token') return req.headers.get('authorization') === `Basic ${btoa('cid:sec')}` ? json({ access_token: 'pp' }) : json({}, 401);
    if (req.headers.get('authorization') !== 'Bearer pp') return json({}, 401);
    if (u.pathname === '/v2/checkout/orders' && req.method === 'POST') {
      const b = JSON.parse(await req.text()); const id = `ORDER${nextOrder++}`;
      orders[id] = { id, status: 'CREATED', custom: b.purchase_units[0].custom_id, value: b.purchase_units[0].amount.value };
      return json({ id, status: 'CREATED' }, 201);
    }
    const m = u.pathname.match(/^\/v2\/checkout\/orders\/(\w+)(\/capture)?$/);
    if (m) {
      const o = orders[m[1]]; if (!o) return json({ name: 'RESOURCE_NOT_FOUND' }, 404);
      if (m[2] && o.status === 'COMPLETED') return json({ name: 'UNPROCESSABLE_ENTITY', details: [{ issue: 'ORDER_ALREADY_CAPTURED' }] }, 422);
      if (m[2]) o.status = 'COMPLETED';
      return json({ id: o.id, status: o.status, payer: { payer_id: 'PAYER1' },
        purchase_units: [{ custom_id: o.custom, payments: o.status === 'COMPLETED' ? { captures: [{ id: `CAP-${o.id}`, status: 'COMPLETED', custom_id: o.custom, amount: { currency_code: 'GBP', value: captureAmount } }] } : undefined }] }, m[2] ? 201 : 200);
    }
  }
  return new Response('unexpected ' + req.url, { status: 500 });
};
const { handle } = await import('../../supabase/functions/paypal/index.ts');
const call = async (token: string, body: unknown) => { const r = await handle(new Request('https://fn.test/paypal', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })); return { status: r.status, body: await r.json() }; };
let passed = 0;
const ok = (c: unknown, m: string) => { if (!c) { console.error('FAILED: ' + m); Deno.exit(1); } passed++; console.log('  ✓ ' + m); };
const ACCT = '11111111-1111-4111-8111-111111111111';
console.log('PayPal checkout');
ok((await call('nope', { action: 'create' })).status === 401, 'not signed in: refused');
ok((await call('tok-guest', { action: 'create' })).status === 403, 'a guest is asked to make an account first');
const c = await call('tok-acct', { action: 'create' });
ok(c.status === 200 && orders[c.body.id].value === '3.99' && orders[c.body.id].custom === ACCT, 'an order is made for £3.99, tagged with the player');
ok((await call('tok-acct', { action: 'capture', orderID: 'bad id!' })).status === 400, 'a nonsense order id is refused');
let cap = await call('tok-acct', { action: 'capture', orderID: c.body.id });
ok(cap.status === 200 && subs[ACCT]?.status === 'lifetime' && subs[ACCT].subscription === `CAP-${c.body.id}`, 'a completed payment switches Unlimited on for good');
cap = await call('tok-acct', { action: 'capture', orderID: c.body.id });
ok(cap.status === 200, 'a double tap on an already-paid order still works');
ok((await call('tok-acct', { action: 'create' })).body.already === true, 'someone who already owns it is not charged again');
delete subs[ACCT];
const c2 = await call('tok-acct', { action: 'create' });
captureAmount = '0.01';
ok((await call('tok-acct', { action: 'capture', orderID: c2.body.id })).status === 402 && !subs[ACCT], 'a payment for the wrong amount unlocks nothing');
captureAmount = '3.99';
USERS['tok-other'] = { id: '33333333-3333-4333-8333-333333333333', email: 'x@y.z', is_anonymous: false };
const c3 = await call('tok-acct', { action: 'create' });
ok((await call('tok-other', { action: 'capture', orderID: c3.body.id })).status === 402, "someone else's order can't unlock your account");
const pre = await handle(new Request('https://fn.test/paypal', { method: 'OPTIONS' }));
ok(pre.status === 200 && pre.headers.get('access-control-allow-origin') === '*', 'the browser is allowed to call it');
console.log(`\n${passed} checks passed`);
