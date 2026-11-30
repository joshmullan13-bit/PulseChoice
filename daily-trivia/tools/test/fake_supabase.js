#!/usr/bin/env node
// A small stand-in for the Supabase API, for testing the app locally against a real PostgreSQL
// that has tools/test/supabase_shim.sql and supabase/*.sql loaded. It implements just what the app
// uses: anonymous sign-up (/auth/v1/signup), adding an email and password to a guest
// (PUT /auth/v1/user), password sign-in, sign-out, password reset emails (/auth/v1/recover), the current user, token refresh, and RPC calls
// (/rest/v1/rpc/<function>), run with the caller's role and claims like PostgREST would.
// Usage: PGURL=... PORT=8788 node tools/test/fake_supabase.js   (needs: npm i pg jsonwebtoken)
const http = require('http');
const crypto = require('crypto');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');

const SECRET = 'local-test-secret-not-for-production';
const ANON_KEY = jwt.sign({ role: 'anon', iss: 'local' }, SECRET);
const pool = new Pool({ connectionString: process.env.PGURL });
const port = +(process.env.PORT || 8788);
const accounts = new Map(); // uid -> { email, password }
const recoveries = []; // password reset emails asked for

function send(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(body === undefined ? '' : JSON.stringify(body));
}
function userOf(uid) {
  const a = accounts.get(uid) || {};
  return { id: uid, aud: 'authenticated', role: 'authenticated', email: a.email || '', is_anonymous: !(a.email && a.password),
           app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
}
function session(uid) {
  const now = Math.floor(Date.now() / 1000);
  const user = userOf(uid);
  return {
    access_token: jwt.sign({ sub: uid, role: 'authenticated', aud: 'authenticated', is_anonymous: user.is_anonymous, exp: now + 3600 }, SECRET),
    token_type: 'bearer', expires_in: 3600, expires_at: now + 3600, refresh_token: uid, user,
  };
}
function claims(req) {
  const h = req.headers.authorization || '';
  try { return jwt.verify(h.replace(/^Bearer /, ''), SECRET); } catch { return { role: 'anon' }; }
}
const readBody = (req) => new Promise((r) => { let d = ''; req.on('data', (c) => (d += c)); req.on('end', () => r(d ? JSON.parse(d) : {})); });

http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 204);
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/auth/v1/signup' && req.method === 'POST') {
      const uid = crypto.randomUUID();
      await pool.query('insert into auth.users(id) values ($1)', [uid]);
      return send(res, 200, session(uid));
    }
    if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
      const body = await readBody(req);
      if (url.searchParams.get('grant_type') === 'password') {
        for (const [uid, o] of accounts) if (o.email === String(body.email).toLowerCase() && o.password === body.password) return send(res, 200, session(uid));
        return send(res, 400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      }
      return send(res, 200, session(body.refresh_token));
    }
    if (url.pathname === '/auth/v1/user' && req.method === 'PUT') {
      const c = claims(req);
      if (!c.sub) return send(res, 401, { code: 401, error_code: 'no_authorization', msg: 'not signed in' });
      const body = await readBody(req);
      const a = accounts.get(c.sub) || {};
      if (body.email) {
        for (const [uid, o] of accounts) if (uid !== c.sub && o.email === body.email.toLowerCase()) {
          return send(res, 422, { code: 422, error_code: 'email_exists', msg: 'A user with this email address has already been registered' });
        }
        a.email = body.email.toLowerCase();
      }
      if (body.password) {
        if (body.password.length < 6) return send(res, 422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 6 characters.' });
        a.password = body.password;
      }
      accounts.set(c.sub, a);
      return send(res, 200, userOf(c.sub));
    }
    if (url.pathname === '/auth/v1/user') {
      const c = claims(req);
      return c.sub ? send(res, 200, userOf(c.sub)) : send(res, 401, { message: 'not signed in' });
    }
    if (url.pathname === '/auth/v1/logout') return send(res, 204);
    if (url.pathname === '/auth/v1/recover' && req.method === 'POST') { recoveries.push(await readBody(req)); return send(res, 200, {}); }
    // A stand-in for the paypal Edge Function: makes an order, then "captures" it and records the purchase.
    if (url.pathname === '/functions/v1/paypal' && req.method === 'POST') {
      const c = claims(req), body = await readBody(req);
      if (!c.sub) return send(res, 401, { error: 'Please sign in again.' });
      if (userOf(c.sub).is_anonymous) return send(res, 403, { error: 'Create a free account first.' }); // like getUser(): the account as it is now
      if (body.action === 'create') return send(res, 200, { id: `ORDER-${c.sub.slice(0, 8)}` });
      if (body.action === 'capture') {
        await pool.query(`insert into subscriptions(player_id, subscription, status) values ($1, $2, 'lifetime')
          on conflict (player_id) do update set status = 'lifetime', subscription = excluded.subscription`, [c.sub, body.orderID]);
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: 'Unknown action' });
    }
    const m = url.pathname.match(/^\/rest\/v1\/rpc\/([a-z_]+)$/);
    if (m && req.method === 'POST') {
      const args = await readBody(req);
      const keys = Object.keys(args);
      if (!keys.every((k) => /^[a-z_]+$/.test(k))) return send(res, 400, { code: 'PGRST100', message: 'bad args' });
      const c = claims(req);
      const client = await pool.connect();
      try {
        await client.query('begin');
        await client.query(`set local role ${c.role === 'authenticated' ? 'authenticated' : 'anon'}`);
        await client.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify(c)]);
        const sql = `select public.${m[1]}(${keys.map((k, i) => `${k} := $${i + 1}`).join(', ')}) as r`;
        // Like PostgREST: lists of text go in as Postgres arrays, any other list or object as JSON.
        const val = (v) => (v && typeof v === 'object' && !(Array.isArray(v) && v.every((x) => typeof x === 'string')) ? JSON.stringify(v) : v);
        const out = await client.query(sql, keys.map((k) => val(args[k])));
        await client.query('commit');
        return send(res, 200, out.rows[0].r);
      } catch (e) {
        await client.query('rollback');
        return send(res, 400, { code: e.code || 'XX000', message: e.message, details: null, hint: null });
      } finally {
        client.release();
      }
    }
    send(res, 404, { message: 'not found' });
  } catch (e) {
    send(res, 500, { message: e.message });
  }
}).listen(port, () => console.log(`fake supabase on http://localhost:${port}  anon key: ${ANON_KEY}`));
