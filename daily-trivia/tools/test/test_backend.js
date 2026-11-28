#!/usr/bin/env node
// Tests supabase/01_schema.sql against a local PostgreSQL that has tools/test/supabase_shim.sql loaded.
// Usage: PGURL=postgres://postgres@localhost:5433/tenfold node tools/test/test_backend.js   (needs: npm i pg)
const { Client } = require('pg');
const assert = require('assert');
const crypto = require('crypto');

const db = new Client({ connectionString: process.env.PGURL });
let passed = 0;
const ok = (cond, msg) => { assert.ok(cond, msg); passed++; console.log('  ✓ ' + msg); };

// Call a function as a signed-in player (or as an anonymous visitor when uid is null), like PostgREST does.
async function as(uid, sql, params = []) {
  await db.query('begin');
  try {
    await db.query(`set local role ${uid ? 'authenticated' : 'anon'}`);
    if (uid) await db.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify({ sub: uid, role: 'authenticated' })]);
    const res = await db.query(sql, params);
    await db.query('commit');
    return res.rows[0] ? Object.values(res.rows[0])[0] : null;
  } catch (e) {
    await db.query('rollback');
    throw e;
  }
}
async function fails(promise, pattern, msg) {
  try { await promise; } catch (e) { ok(pattern.test(e.message), `${msg} (${e.message})`); return; }
  assert.fail(msg + ': expected an error');
}
const correctOf = async (day, slot) => (await db.query('select correct from daily_questions where day=$1 and slot=$2', [day, slot])).rows[0].correct;
const newUser = async () => { const id = crypto.randomUUID(); await db.query('insert into auth.users(id) values ($1)', [id]); return id; };

(async () => {
  await db.connect();
  await db.query("delete from daily_runs; delete from players; delete from auth.users;");
  const A = await newUser(), B = await newUser();
  const day = (await db.query('select _tf_utc_day() d')).rows[0].d;

  console.log('Names');
  await fails(as(A, 'select daily_state($1)', [day]), /Pick a leaderboard name/, 'must pick a name before playing');
  await fails(as(A, 'select set_player_name($1)', ['a']), /2 to 16/, 'rejects a one-letter name');
  await fails(as(A, 'select set_player_name($1)', ['bad!name']), /2 to 16/, 'rejects symbols');
  await fails(as(A, 'select set_player_name($1)', ['Shit Head']), /different name/, 'rejects rude names');
  ok((await as(A, 'select set_player_name($1)', ['  Alice   Q '])).name === 'Alice Q', 'saves a tidied name');
  await fails(as(B, 'select set_player_name($1)', ['alice q']), /taken/, 'names are unique regardless of case');
  ok((await as(B, 'select set_player_name($1)', ['Bob'])).name === 'Bob', 'second player saves a name');
  ok((await as(A, 'select get_me()')).name === 'Alice Q', 'get_me returns the name');

  console.log('Fairness and security');
  await fails(as(A, 'select daily_state($1)', [day + 3]), /not open/, 'future days are closed');
  ok((await as(A, 'select count(*) from daily_questions')) === '0', 'players cannot read the question table');
  await fails(as(A, "insert into daily_runs(player_id, day, score, finished_at) values ($1, $2, 99999, now())", [A, day]),
    /row-level security|permission denied/, 'players cannot write their own score');
  await fails(as(A, 'select _tf_load($1)', [day]), /permission denied/, 'internal helpers are locked');
  await fails(as(null, 'select daily_state($1)', [day]), /permission denied/, 'visitors who are not signed in cannot play');

  console.log('Playing the daily ten (Alice)');
  let s = await as(A, 'select daily_state($1)', [day]);
  ok(s.status === 'playing' && s.slot === 0 && s.question.options.length === 4, 'first question is served');
  ok(!('correct' in s.question), 'the answer is not sent with the question');
  ok(s.question.time_left > 19, 'the clock starts at 20 seconds');
  let c = await correctOf(day, 0);
  let res = await as(A, 'select daily_answer($1,$2,$3)', [day, 0, c]);
  ok(res.result.ok && res.result.correct === c && res.result.pts >= 100 && res.result.pts <= 150, `right answer scores (${res.result.pts} pts)`);
  ok(res.state.history.length === 1 && res.state.history[0].correct === c, 'the answer appears in the history');
  const again = await as(A, 'select daily_answer($1,$2,$3)', [day, 0, (c + 1) % 4]);
  ok(again.result.ok && again.state.score === res.state.score, 'a repeated answer (retry) is not scored twice');
  await fails(as(A, 'select daily_answer($1,$2,$3)', [day, 1, 0]), /not being played/, 'cannot answer a question that was not served');

  s = await as(A, 'select daily_state($1)', [day]);
  ok(s.slot === 1, 'next question served');
  s = await as(A, 'select daily_lifeline($1,$2)', [day, 'fifty']);
  c = await correctOf(day, 1);
  ok(s.question.removed.length === 2 && !s.question.removed.includes(c), '50:50 removes two wrong answers');
  await fails(as(A, 'select daily_answer($1,$2,$3)', [day, 1, s.question.removed[0]]), /valid answer/, 'cannot pick a removed answer');
  await fails(as(A, 'select daily_lifeline($1,$2)', [day, 'fifty']), /not available/, 'each lifeline works once');
  s = await as(A, 'select daily_lifeline($1,$2)', [day, 'double']);
  ok(s.question.doubled, 'Double is applied');
  res = await as(A, 'select daily_answer($1,$2,$3)', [day, 1, c]);
  ok(res.result.pts >= 2 * 100 * 1.2 && res.result.ok, `doubled answer scores double (${res.result.pts} pts)`);

  // Time running out while away, then a late answer.
  s = await as(A, 'select daily_state($1)', [day]);
  await db.query("update daily_runs set served_at = now() - interval '30 seconds' where player_id = $1", [A]);
  s = await as(A, 'select daily_state($1)', [day]);
  ok(s.slot === 3 && s.history[2].k === -1 && !s.history[2].ok && s.combo === 0, 'an abandoned question counts as a miss');
  await db.query("update daily_runs set served_at = now() - interval '22 seconds' where player_id = $1", [A]);
  res = await as(A, 'select daily_answer($1,$2,$3)', [day, 3, await correctOf(day, 3)]);
  ok(!res.result.ok, 'an answer after the time limit is a miss');
  s = await as(A, 'select daily_state($1)', [day]);
  s = await as(A, 'select daily_lifeline($1,$2)', [day, 'freeze']);
  await db.query("update daily_runs set served_at = now() - interval '300 seconds' where player_id = $1", [A]);
  res = await as(A, 'select daily_answer($1,$2,$3)', [day, 4, await correctOf(day, 4)]);
  ok(res.result.ok, 'Freeze stops the clock');

  for (let slot = 5; slot <= 8; slot++) {
    await as(A, 'select daily_state($1)', [day]);
    await as(A, 'select daily_answer($1,$2,$3)', [day, slot, await correctOf(day, slot)]);
  }
  s = await as(A, 'select daily_state($1)', [day]);
  ok(s.status === 'wager' && s.question.category && !s.question.question, 'final question: wager first, category only');
  await fails(as(A, 'select daily_answer($1,$2,$3)', [day, 9, 0]), /not being played/, 'cannot answer before wagering');
  await fails(as(A, 'select daily_wager($1,$2)', [day, 0.7]), /valid wager/, 'only 0, 25, 50 or 100% wagers');
  const before = s.score;
  s = await as(A, 'select daily_wager($1,$2)', [day, 1]);
  ok(s.wager === before && s.status === 'playing' && s.question.question, 'all-in wager taken, question served');
  res = await as(A, 'select daily_answer($1,$2,$3)', [day, 9, await correctOf(day, 9)]);
  ok(res.state.status === 'done' && res.state.score >= before * 2, `winning the all-in doubles the score (${before} -> ${res.state.score})`);
  ok(res.state.history.length === 10, 'all ten answers are in the history');
  await fails(as(A, 'select daily_answer($1,$2,$3)', [day, 10, 0]), /not being played/, 'no answers after the end');
  s = await as(A, 'select daily_state($1)', [day]);
  ok(s.status === 'done' && s.score === res.state.score, 'the day cannot be replayed');
  const aliceScore = s.score;

  console.log('Second player and rankings');
  for (let slot = 0; slot < 10; slot++) {
    s = await as(B, 'select daily_state($1)', [day]);
    if (s.status === 'wager') await as(B, 'select daily_wager($1,$2)', [day, 0]);
    const right = await correctOf(day, slot);
    await as(B, 'select daily_answer($1,$2,$3)', [day, slot, slot < 3 ? right : (right + 1) % 4]);
  }
  let lb = await as(B, 'select leaderboard($1,$2,$3)', ['day', day, 50]);
  ok(lb.total === 2 && lb.rows[0].name === 'Alice Q' && lb.rows[0].value === aliceScore && lb.rows[1].name === 'Bob', 'daily ranking orders by score');
  ok(lb.me.rank === 2 && lb.rows[1].me && !lb.rows[0].me, 'the caller sees their own rank');
  const anonLb = await as(null, 'select leaderboard($1,$2,$3)', ['all', day, 10]);
  ok(anonLb.total === 2 && anonLb.me === null, 'visitors can view the all-time ranking');
  // Two earlier days for Alice: a 3-day streak.
  await db.query(`insert into daily_runs(player_id, day, score, correct_count, finished_at, slot)
                  values ($1, $2, 500, 5, now(), 10), ($1, $3, 700, 6, now(), 10)`, [A, day - 1, day - 2]);
  lb = await as(A, 'select leaderboard($1,$2,$3)', ['streak', day, 10]);
  ok(lb.rows[0].name === 'Alice Q' && lb.rows[0].value === 3 && lb.rows[1].value === 1, 'streak ranking counts days in a row');
  lb = await as(A, 'select leaderboard($1,$2,$3)', ['week', day, 10]);
  ok(lb.rows[0].value === aliceScore + 1200 && lb.rows[0].games === 3, 'weekly ranking adds up the days');
  lb = await as(A, 'select leaderboard($1,$2,$3)', ['day', day, 1]);
  ok(lb.rows.length === 1 && lb.total === 2, 'the limit caps the rows but not the total');

  console.log('Mystery cases (08_cases.sql)');
  const C = await newUser();
  await as(C, 'select set_player_name($1)', ['Casey']);
  for (let slot = 0; slot < 9; slot++) {
    await as(C, 'select daily_state($1)', [day]);
    await as(C, 'select daily_answer($1,$2,$3)', [day, slot, await correctOf(day, slot)]);
  }
  s = await as(C, 'select daily_state($1)', [day]);
  ok(s.status === 'wager', 'reaching question 10 asks for a case');
  await fails(as(C, 'select daily_open_case($1,$2)', [day, 4]), /four cases/, 'only cases 1 to 4 can be picked');
  const opened = await as(C, 'select daily_open_case($1,$2)', [day, 2]);
  ok(JSON.stringify([...opened.cases].map(Number).sort()) === JSON.stringify([0.25, 0.5, 0.75, 1]), 'the four cases hold 25, 50, 75 and 100%');
  ok(Number(opened.fraction) === Number(opened.cases[2]), 'you get what is in the case you picked');
  ok(opened.state.wager === Math.round(s.score * Number(opened.fraction)), `the wager is that share of the score (${opened.state.wager} of ${s.score})`);
  await fails(as(C, 'select daily_open_case($1,$2)', [day, 1]), /No wager/, 'a second case cannot be opened');
  s = await as(C, 'select daily_state($1)', [day]);
  ok(s.status === 'playing' && s.slot === 9 && s.question.time_left > 19, 'the final question is served after the reveal, with a full clock');

  console.log(`\n${passed} checks passed`);
  await db.end();
})().catch(async (e) => { console.error('\nFAILED:', e.message); await db.end(); process.exit(1); });
