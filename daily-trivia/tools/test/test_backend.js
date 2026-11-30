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
  await db.query("delete from rare_picks; delete from duels; delete from leagues; delete from event_scores; delete from daily_runs; delete from players; delete from auth.users;");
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

  console.log('Names: filter and reports (09_social.sql)');
  const D = await newUser(), E = await newUser(), F = await newUser();
  await fails(as(D, 'select set_player_name($1)', ['Sh1t Lord']), /different name/, 'rude names in l33t speak are refused');
  await fails(as(D, 'select set_player_name($1)', ['F.u.u.c.k']), /different name/, 'spaced-out rude names are refused');
  ok((await as(D, 'select set_player_name($1)', ['Essex Dave'])).name === 'Essex Dave', 'ordinary names that contain rude letters still work');
  await as(E, 'select set_player_name($1)', ['Eve']); await as(F, 'select set_player_name($1)', ['Finn']);
  await fails(as(D, 'select report_name($1)', ['Essex Dave']), /yourself/, 'cannot report yourself');
  for (const who of [A, B, E]) await as(who, 'select report_name($1)', ['casey']);
  ok((await as(C, 'select get_me()')).hidden === true, 'three reports hide a name');
  lb = await as(A, 'select leaderboard($1,$2,$3)', ['all', day, 50]);
  ok(!lb.rows.some((x) => x.name === 'Casey'), 'a hidden name is left off the leaderboard');
  await as(C, 'select set_player_name($1)', ['Casey Two']);
  ok((await as(C, 'select get_me()')).hidden === false, 'changing the name brings the player back');

  console.log('Beat-my-score links');
  const beat = await as(B, 'select challenge_score($1,$2)', ['alice q', day]);
  ok(beat.name === 'Alice Q' && beat.finished && beat.score === aliceScore, 'a challenge link shows the friend\'s score today');

  console.log('Friend leagues');
  await fails(as(await newUser(), 'select league_create($1)', ['Pub Lot']), /leaderboard name/, 'need a name to make a league');
  const lg = await as(A, 'select league_create($1)', ['The Pub Lot']);
  ok(/^[A-Z2-9]{6}$/.test(lg.code), `a league gets a 6-letter code (${lg.code})`);
  ok((await as(B, 'select league_info($1)', [lg.code.toLowerCase()])).member === false, 'anyone with the code can see the league');
  await as(B, 'select league_join($1)', [lg.code]);
  await as(B, 'select league_join($1)', [lg.code]);
  let lt = await as(B, 'select league_table($1,$2)', [lg.code, day]);
  ok(lt.rows.length === 2 && lt.rows[0].name === 'Alice Q', 'the league table lists its players, best this week first');
  ok(lt.rows.find((x) => x.name === 'Alice Q').today === aliceScore, "today's score is shown");
  await fails(as(E, 'select league_table($1,$2)', [lg.code, day]), /not in that league/, 'outsiders cannot see the table');
  await db.query(`insert into daily_runs(player_id, day, score, correct_count, finished_at, slot) values ($1, $2, 9999, 9, now(), 10)
                  on conflict do nothing`, [B, (await db.query('select _tf_week_start($1) w', [day])).rows[0].w - 3]);
  lt = await as(A, 'select league_table($1,$2)', [lg.code, day]);
  ok(lt.champion && lt.champion.name === 'Bob' && lt.rows.find((x) => x.name === 'Bob').champ, "last week's winner wears the crown");
  ok((await as(A, 'select my_leagues($1)', [day])).length === 1, 'my leagues lists the league');
  await as(B, 'select league_leave($1)', [lg.code]);
  ok((await as(A, 'select league_table($1,$2)', [lg.code, day])).rows.length === 1, 'leaving removes you from the table');

  console.log('1v1 duels');
  const qs = Array.from({ length: 10 }, (_, k) => 'h' + k);
  await fails(as(A, 'select duel_create($1,$2)', [qs.slice(0, 3), 1]), /ten questions/, 'a duel needs ten questions');
  let du = await as(A, 'select duel_create($1,$2)', [qs, 42]);
  ok(du.you === 1 && du.p2 === null && du.seed === 42, `a duel is created (${du.code})`);
  du = await as(A, 'select duel_submit($1,$2,$3,$4)', [du.code, 3200, 7, JSON.stringify([true, false])]);
  ok(du.p1.done && du.p1.score === 3200, 'the challenger\'s score is saved');
  ok((await as(B, 'select duel_get($1)', [du.code])).p1.name === 'Alice Q', 'the friend sees who challenged them');
  await as(B, 'select duel_accept($1)', [du.code]);
  await fails(as(E, 'select duel_accept($1)', [du.code]), /already took/, 'only one friend can take a duel');
  await fails(as(B, 'select duel_submit($1,$2,$3,$4)', [du.code, 99999, 7, '[]']), /valid result/, 'impossible scores are refused');
  du = await as(B, 'select duel_submit($1,$2,$3,$4)', [du.code, 4100, 8, '[]']);
  ok(du.you === 2 && du.p2.score === 4100 && du.p1.score === 3200, 'both scores are shown after the friend plays');
  du = await as(B, 'select duel_submit($1,$2,$3,$4)', [du.code, 9000, 10, '[]']);
  ok(du.p2.score === 4100, 'a duel cannot be replayed');
  ok((await as(A, 'select my_duels()')).length === 1, 'my duels lists it for both players');

  console.log('Events: advent quiz and pub quiz');
  await fails(as(A, 'select event_submit($1,$2,$3)', ['advent-2020-1', 100, 1]), /closed/, 'past advent doors are closed');
  await fails(as(A, 'select event_submit($1,$2,$3)', ['pub-2026-11-27', 100, 1]), /closed/, 'a pub quiz is closed outside its night');
  await fails(as(A, 'select event_submit($1,$2,$3)', ['anything', 100, 1]), /closed/, 'unknown events are refused');
  await db.query(`insert into event_scores(event, player_id, score, correct) values ('advent-2026-1', $1, 900, 4), ('advent-2026-2', $1, 800, 5),
                  ('advent-2026-1', $2, 1200, 5)`, [A, B]);
  const eb = await as(A, 'select event_board($1,$2)', ['advent-2026-*', 10]);
  ok(eb.rows[0].name === 'Alice Q' && eb.rows[0].value === 1700 && eb.rows[0].games === 2, 'the advent board adds up every door');
  ok((await as(A, 'select event_board($1,$2)', ['advent-2026-1', 10])).rows[0].name === 'Bob', 'one door has its own board');
  const open = (await db.query(`select _tf_event_open('advent-2026-1') a, _tf_event_open('advent-2026-24') b`)).rows[0];
  ok(open.a === (new Date() >= new Date('2026-12-01') && new Date() < new Date('2027-01-01')) && open.b === false, 'advent doors open on their day');

  console.log('Rare Answers (10_modes.sql)');
  let ra = await as(A, 'select rare_submit($1,$2,$3)', [day, 'planets', 'Mars']);
  ok(ra.total === 1 && ra.count === 1, 'an answer is counted');
  await as(B, 'select rare_submit($1,$2,$3)', [day, 'planets', 'mars']);
  ra = await as(D, 'select rare_submit($1,$2,$3)', [day, 'planets', 'Neptune']);
  ok(ra.total === 3 && ra.count === 1 && ra.top[0].answer === 'mars' && ra.top[0].count === 2, 'counts show how common each answer is');
  ra = await as(A, 'select rare_submit($1,$2,$3)', [day, 'planets', 'Venus']);
  ok(ra.total === 3 && ra.count === 0, "only a player's first answer counts");
  await fails(as(A, 'select rare_submit($1,$2,$3)', [day - 5, 'planets', 'Mars']), /closed/, 'old days are closed');
  await fails(as(A, 'select rare_submit($1,$2,$3)', [day, 'bad prompt!', 'Mars']), /valid/, 'bad prompts are refused');

  console.log('Launch: subscriptions, stats, deleting (12_launch.sql)');
  let me = await as(A, 'select get_me()');
  ok(me.unlimited === null && me.owner === false, 'a new player has no paid Unlimited and is not an owner');
  await fails(db.query(`set role authenticated; select * from subscriptions`).finally(() => db.query('reset role')), /permission/, 'players cannot read subscriptions directly');
  await db.query(`insert into subscriptions(player_id, customer, subscription, status, period_end) values ($1, 'cus_1', 'sub_1', 'active', now() + interval '20 days')`, [A]);
  me = await as(A, 'select get_me()');
  ok(me.unlimited && me.unlimited.status === 'active' && me.unlimited.until > Date.now(), 'an active subscription shows in get_me');
  ok((await as(B, 'select get_me()')).unlimited === null, "and only for that player");
  await db.query(`update subscriptions set status = 'past_due' where player_id = $1`, [A]);
  ok((await as(A, 'select get_me()')).unlimited.status === 'past_due', 'a failed payment keeps Unlimited while Stripe retries');
  await db.query(`update subscriptions set status = 'active', period_end = now() - interval '2 days' where player_id = $1`, [A]);
  ok((await as(A, 'select get_me()')).unlimited === null, 'a lapsed paid-up date ends Unlimited');
  await db.query(`update subscriptions set status = 'canceled', period_end = now() + interval '5 days' where player_id = $1`, [A]);
  ok((await as(A, 'select get_me()')).unlimited === null, 'a cancelled subscription ends Unlimited');
  const G = await newUser();
  await db.query(`insert into subscriptions(player_id, customer, status, period_end) values ($1, 'cus_2', 'active', now() + interval '30 days')`, [G]);
  me = await as(G, 'select get_me()');
  ok(me && me.name === null && me.unlimited.status === 'active', 'someone who paid before picking a name still gets Unlimited');

  const H = await newUser();
  await db.query(`insert into subscriptions(player_id, subscription, status) values ($1, 'pi_9', 'lifetime')`, [H]);
  me = await as(H, 'select get_me()');
  ok(me.unlimited && me.unlimited.status === 'lifetime', 'a one-off purchase gives Unlimited for good');
  await as(H, 'select delete_my_account()').then(() => ok(true, 'someone who bought it outright can still delete their account'));
  const H2 = await newUser();
  await db.query(`insert into subscriptions(player_id, subscription, status) values ($1, 'pi_10', 'refunded')`, [H2]);
  ok((await as(H2, 'select get_me()')).unlimited === null, 'a refunded purchase gives nothing');
  await fails(as(A, 'select owner_stats()'), /Owners only/, 'stats are for owners only');
  await as(A, 'select track($1,$2,$3)', ['visit', '{"app":false}', 'TikTok']);
  await as(B, 'select track($1,$2,$3)', ['visit', null, null]);
  await as(B, 'select track($1,$2,$3)', ['daily_finish', '{"score":4000}', null]);
  await as(B, 'select track($1,$2,$3)', ['Bad Name!', null, null]);
  await as(null, 'select 1');
  await fails(as(null, 'select track($1,$2,$3)', ['visit', null, null]), /permission/, 'visitors who are not signed in cannot record stats');
  ok(+(await db.query(`select count(*) from events where player_id in ($1,$2)`, [A, B])).rows[0].count === 3, 'events are recorded, bad names dropped');
  ok((await db.query(`select src from events where player_id = $1`, [A])).rows[0].src === 'tiktok', 'the source is tidied');
  for (let i = 0; i < 125; i++) await as(B, 'select track($1)', ['share']);
  ok(+(await db.query(`select count(*) from events where player_id = $1 and name = 'share'`, [B])).rows[0].count <= 120, 'one player cannot flood the stats');
  await db.query('insert into owners values ($1)', [A]);
  ok((await as(A, 'select get_me()')).owner === true, 'get_me says who is an owner');
  const os = await as(A, 'select owner_stats()');
  ok(os.days.length === 14 && os.days[0].players >= 2 && os.days[0].new >= 2 && os.days[0].daily >= 1 && os.days[0].subs >= 2, 'owner stats count players, new players, plays and subscribers');
  ok(os.sources.some((x) => x.src === 'tiktok' && x.n === 1) && os.sources.some((x) => x.src === 'direct'), 'owner stats show where players came from');
  ok(os.subscribers === 1, 'owner stats count paying subscribers');

  await db.query(`update subscriptions set status = 'active', cancelling = false, period_end = now() + interval '9 days' where player_id = $1`, [G]);
  await fails(as(G, 'select delete_my_account()'), /Cancel your Unlimited/, 'a live subscription must be cancelled before deleting');
  await db.query(`update subscriptions set cancelling = true where player_id = $1`, [G]);
  await as(G, 'select track($1)', ['visit']);
  await as(G, 'select delete_my_account()');
  const left = (await db.query(`select (select count(*) from auth.users where id=$1) u, (select count(*) from subscriptions where player_id=$1) s, (select count(*) from events where player_id=$1) e`, [G])).rows[0];
  ok(+left.u === 0 && +left.s === 0 && +left.e === 0, 'deleting removes the account, subscription record and stats');
  await fails(as(null, 'select delete_my_account()'), /permission/, 'visitors cannot delete anything');

  console.log('Weekly leagues and reminders (13_engage.sql)');
  const today = (await db.query('select _tf_utc_day() d')).rows[0].d;
  const wk = (await db.query('select _tf_week_start($1) w', [today])).rows[0].w;
  const run = (uid, day, score) => db.query('insert into daily_runs(player_id, day, started_at, finished_at, slot, score) values ($1,$2,now(),now(),10,$3) on conflict do nothing', [uid, day, score]);
  const mk = async (name) => { const id = await newUser(); await db.query('insert into players(id, name) values ($1,$2)', [id, name]); return id; };
  // Last week: a Silver group of 12, with clear scores.
  const lw = [];
  for (let i = 0; i < 12; i++) lw.push(await mk(`Leaguer${String(i).padStart(2, '0')}`));
  const g0 = (await db.query('insert into league_groups(week, division) values ($1, 1) returning id', [wk - 7])).rows[0].id;
  for (let i = 0; i < 12; i++) {
    await db.query('insert into league_players(player_id, division) values ($1, 1)', [lw[i]]);
    await db.query('insert into league_group_members(group_id, player_id, week, joined_at) values ($1,$2,$3, now() + make_interval(secs => $4))', [g0, lw[i], wk - 7, i]);
    await run(lw[i], wk - 7 + (i % 7), 10000 - i * 500);
  }
  let pl = await as(lw[0], 'select public_league()');
  ok(pl.result && pl.result.division_from === 1 && pl.result.division_to === 2 && pl.result.rank === 1, 'the top of last week\'s group is promoted (and told once)');
  ok(pl.division === 2 && pl.joined === false, 'no group this week until you play');
  const divs = (await db.query('select player_id, division from league_players where player_id = any($1)', [lw])).rows;
  const divOf = (u) => divs.find((d) => d.player_id === u).division;
  ok([0, 1, 2, 3, 4].every((i) => divOf(lw[i]) === 2) && [5, 6].every((i) => divOf(lw[i]) === 1) && [7, 8, 9, 10, 11].every((i) => divOf(lw[i]) === 0),
    'top 5 move up, the middle stays, bottom 5 move down');
  ok((await as(lw[0], 'select public_league()')).result === null, 'the result is only shown once');
  await run(lw[0], today, 4200);
  pl = await as(lw[0], 'select public_league()');
  ok(pl.joined && pl.members.length === 1 && pl.members[0].me && pl.members[0].points === 4200, 'playing this week puts you in a group, with your points');
  await run(lw[1], today, 5100);
  pl = await as(lw[1], 'select public_league()');
  ok(pl.members.length === 2 && pl.members[0].name === 'Leaguer01' && pl.members[0].points === 5100, 'players in the same division share a group, ranked by points');
  await run(lw[7], today, 9000);
  ok((await as(lw[7], 'select public_league()')).members.length === 1, 'other divisions have their own groups');
  // Groups hold 30 at most.
  const many = [];
  for (let i = 0; i < 30; i++) { const u = await mk(`Crowd${String(i).padStart(2, '0')}`); many.push(u); await run(u, today, 100 + i); await as(u, 'select public_league()'); }
  const sizes = (await db.query('select count(*)::int n from league_group_members m join league_groups g on g.id = m.group_id where g.week = $1 and g.division = 0 group by g.id order by g.id', [wk])).rows.map((r) => r.n);
  ok(sizes.length === 2 && sizes[0] === 30 && sizes[1] === 1, 'a full group (30) starts a new one');
  ok((await as(await newUser(), 'select public_league()')).need_name === true, 'players without a leaderboard name are asked for one');
  await fails(as(null, 'select public_league()'), /permission/, 'visitors cannot open the league');

  // Reminders
  await fails(as(lw[2], "select push_subscribe('http://bad', 'k', 'a')"), /not valid/, 'only https push endpoints are accepted');
  await as(lw[2], "select push_subscribe('https://push.example/a', 'key-a', 'auth-a')");
  await as(lw[0], "select push_subscribe('https://push.example/b', 'key-b', 'auth-b')");
  await run(lw[2], today - 1, 3000); await run(lw[2], today - 2, 3000);
  await run(lw[0], today - 1, 3000);
  await fails(as(lw[2], 'select reminders_due()'), /permission/, 'players cannot read who gets reminders');
  const due = (await db.query('select reminders_due() r')).rows[0].r;
  ok(due.length === 1 && due[0].endpoint === 'https://push.example/a' && due[0].streak >= 2, 'reminders go to players who played yesterday but not today, with their streak');
  await db.query("select reminders_sent(array['https://push.example/a'], '{}')");
  ok((await db.query('select reminders_due() r')).rows[0].r.length === 0, 'nobody is reminded twice in a day');
  await db.query("select reminders_sent('{}', array['https://push.example/a'])");
  ok(+(await db.query("select count(*) from push_subscriptions where endpoint = 'https://push.example/a'")).rows[0].count === 0, 'dead subscriptions are removed');
  await db.query("insert into push_config(public_key, private_key) values ('PUBKEY', 'PRIV') on conflict (id) do nothing");
  ok((await as(null, 'select push_public_key()')) === 'PUBKEY', 'anyone can read the public reminder key');
  await fails(as(lw[0], 'select private_key from push_config'), /permission/, 'nobody can read the private key');

  console.log(`\n${passed} checks passed`);
  await db.end();
})().catch(async (e) => { console.error('\nFAILED:', e.message); await db.end(); process.exit(1); });
