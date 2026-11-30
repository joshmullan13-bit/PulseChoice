// Runs supabase/functions/send-reminders against a stand-in database and a local push service, and
// checks it signs and encrypts real web-push messages, removes dead subscriptions and words them right.
// Usage: deno run -A --unsafely-ignore-certificate-errors=localhost tools/test/test_reminders.ts <cert.pem> <key.pem>
const [certFile, keyFile] = Deno.args;
Deno.env.set('SUPABASE_URL', 'https://db.test');
Deno.env.set('SUPABASE_SERVICE_ROLE_KEY', 'service-role-test');

let config: Record<string, string> | null = null;
const rpcCalls: { fn: string; body: unknown }[] = [];
const pushes: { path: string; headers: Headers; bytes: number }[] = [];
const server = Deno.serve({ port: 8789, cert: Deno.readTextFileSync(certFile), key: Deno.readTextFileSync(keyFile), onListen() {} }, async (req) => {
  const u = new URL(req.url), body = new Uint8Array(await req.arrayBuffer());
  pushes.push({ path: u.pathname, headers: req.headers, bytes: body.length });
  return new Response('', { status: u.pathname === '/gone' ? 410 : 201 });
});
const realFetch = globalThis.fetch;
const DUE = [
  { endpoint: 'https://localhost:8789/ok', p256dh: '', auth: '', streak: 6, division: 2, rank: 4 },
  { endpoint: 'https://localhost:8789/gone', p256dh: '', auth: '', streak: 1, division: null, rank: null },
];
globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const req = new Request(input, init), u = new URL(req.url);
  if (u.hostname !== 'db.test') return realFetch(input, init);
  if (req.headers.get('apikey') !== 'service-role-test') throw new Error('no service key');
  const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { 'Content-Type': 'application/json' } });
  if (u.pathname === '/rest/v1/push_config') {
    if (req.method === 'GET') {
      // Like PostgREST: one object for .single(), else a list.
      if ((req.headers.get('accept') ?? '').includes('vnd.pgrst.object')) return config ? json(config) : new Response(JSON.stringify({ code: 'PGRST116', message: 'no rows' }), { status: 406, headers: { 'Content-Type': 'application/json' } });
      return json(config ? [config] : []);
    }
    const row = JSON.parse(await req.text()); config = config ?? { public_key: row.public_key, private_key: row.private_key };
    return json([]);
  }
  const m = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/);
  if (m) { const b = JSON.parse(await req.text() || '{}'); rpcCalls.push({ fn: m[1], body: b }); return json(m[1] === 'reminders_due' ? DUE : null); }
  return new Response('not found', { status: 404 });
};
// Real subscription keys, like a browser would make.
const ecdh = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
const raw = new Uint8Array(await crypto.subtle.exportKey('raw', ecdh.publicKey));
const b64 = (a: Uint8Array) => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
DUE.forEach((d) => { d.p256dh = b64(raw); d.auth = b64(crypto.getRandomValues(new Uint8Array(16))); });

const { run, message } = await import('../../supabase/functions/send-reminders/index.ts');
let passed = 0;
const ok = (c: unknown, m: string) => { if (!c) { console.error('FAILED: ' + m); Deno.exit(1); } passed++; console.log('  ✓ ' + m); };
console.log('Streak reminders');
const out = await run(new Date('2026-12-02T18:30:00Z'));
ok(config && config.public_key.length > 60 && config.private_key.length > 20, 'it makes and keeps its own key pair on the first run');
ok(out.due === 2 && out.sent === 1 && out.gone === 1, 'one reminder sent, one dead subscription found');
const p = pushes.find((x) => x.path === '/ok')!;
ok(p && p.headers.get('content-encoding') === 'aes128gcm' && /^vapid t=.+, k=.+/.test(p.headers.get('authorization') ?? '') && p.bytes > 100,
  'the message is encrypted (aes128gcm) and signed (VAPID)');
const sentCall = rpcCalls.find((c) => c.fn === 'reminders_sent')!.body as { p_sent: string[]; p_gone: string[] };
ok(sentCall.p_sent[0].endsWith('/ok') && sentCall.p_gone[0].endsWith('/gone'), 'it records who was reminded and removes the dead one');
const first = config!.public_key;
await run(new Date('2026-12-03T18:30:00Z'));
ok(config!.public_key === first, 'later runs reuse the same keys');
ok(message({ endpoint: '', p256dh: '', auth: '', streak: 6, division: 2, rank: 4 }, false).title.includes('6-day streak'), 'weekdays: your streak');
ok(message({ endpoint: '', p256dh: '', auth: '', streak: 6, division: 2, rank: 4 }, true).title.includes('Gold League') , 'Sundays: your league');
ok(message({ endpoint: '', p256dh: '', auth: '', streak: 1, division: null, rank: null }, false).title.includes("show is live"), 'no streak yet: today\'s show');
console.log(`\n${passed} checks passed`);
await server.shutdown();
Deno.exit(0);
