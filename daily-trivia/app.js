(() => {
  'use strict';

  const QN = 10;
  const TIME = 20; // seconds per question
  const EPOCH = Date.UTC(2026, 10, 27); // day #1
  const KEY = 'tenfold:v1';
  const TIER_PTS = { easy: 100, medium: 200, hard: 300 };
  const COMBO_MULT = [1, 1, 1.2, 1.5, 2, 2.5];
  const LEVELS = ['Rookie', 'Curious', 'Sharp', 'Clever', 'Brainy', 'Scholar', 'Sage', 'Mastermind', 'Oracle', 'Legend'];
  const RANKS = [[0, 'Warming up'], [1500, 'Getting sharp'], [3000, 'Quick thinker'], [4500, 'Brainiac'], [6000, 'Genius'], [8000, 'Legendary']];

  // ---------- Tenfold Unlimited (paid) ----------
  // Paste your Stripe Payment Link for the $2.99/month subscription here.
  const PAYMENT_LINK = '';
  const PRICE = '$2.99/month';
  // SHA-256 hashes of unlock codes. Only the hashes live in the app, not the codes.
  const CODE_HASHES = {
    '4d6442488030c1af8092eb9aaf6b45792e78c22a40958b37919efb67463939c9': 'owner',
    '6fa052d0a82076f392f73d92145631ec0126bfa1ac602f5f8f36d78cdd6718bf': 'subscriber',
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const comboMult = (c) => COMBO_MULT[Math.min(c, COMBO_MULT.length - 1)];

  // ---------- Day + deterministic question set ----------
  function dayIndex(d = new Date()) {
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5);
  }
  const today = Math.max(0, dayIndex());

  function rng(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffled(arr, seed) {
    const a = arr.slice(), r = rng(seed);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pick(pool, per, day, salt) {
    const days = Math.floor(pool.length / per);
    const cycle = Math.floor(day / days), k = day % days;
    return shuffled(pool, cycle * 7919 + salt).slice(k * per, k * per + per);
  }
  function buildDay(day) {
    const raw = [
      ...pick(QUESTIONS.easy, 4, day, 11).map((q) => [q, 'easy']),
      ...pick(QUESTIONS.medium, 3, day, 23).map((q) => [q, 'medium']),
      ...pick(QUESTIONS.hard, 3, day, 37).map((q) => [q, 'hard']),
    ];
    return raw.map(([q, tier], i) => {
      const [cat, text, correct, ...wrong] = q;
      const options = shuffled([correct, ...wrong], day * 131 + i * 17 + 5);
      return { cat, text, tier, options, correct: options.indexOf(correct) };
    });
  }
  const DAILY_QS = buildDay(today);
  let QS = DAILY_QS;

  // Unlimited rounds: a random 4 easy / 3 medium / 3 hard, avoiding recently seen questions.
  function buildPractice(seen) {
    const seenSet = new Set(seen);
    const take = (pool, n) => {
      let fresh = pool.filter((q) => !seenSet.has(q[1]));
      if (fresh.length < n) fresh = pool.slice();
      return shuffled(fresh, (Math.random() * 1e9) | 0).slice(0, n);
    };
    const raw = [
      ...take(QUESTIONS.easy, 4).map((q) => [q, 'easy']),
      ...take(QUESTIONS.medium, 3).map((q) => [q, 'medium']),
      ...take(QUESTIONS.hard, 3).map((q) => [q, 'hard']),
    ];
    return raw.map(([q, tier]) => {
      const [cat, text, correct, ...wrong] = q;
      const options = shuffled([correct, ...wrong], (Math.random() * 1e9) | 0);
      return { cat, text, tier, options, correct: options.indexOf(correct) };
    });
  }

  // ---------- Persistence ----------
  const defaults = () => ({
    settings: { sound: true, haptics: true, light: false },
    stats: { played: 0, total: 0, best: 0, cur: 0, max: 0, xp: 0, shields: 0, lastPlayedDay: null, checkedDay: null, history: [] },
    run: null,
    practice: null,
    premium: null,
    seen: [],
  });
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const d = defaults(), s = JSON.parse(raw);
      return { settings: { ...d.settings, ...s.settings }, stats: { ...d.stats, ...s.stats }, run: s.run || null, practice: s.practice || null, premium: s.premium || null, seen: s.seen || [] };
    } catch { return defaults(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ } }

  const state = load();
  const newRun = () => ({ day: today, status: 'intro', phase: null, i: 0, answers: [], score: 0, combo: 0, bestCombo: 0, life: { fifty: false, freeze: false, double: false }, cur: null, wager: null });
  if (!state.run || state.run.day !== today) state.run = newRun();
  let run = state.run;
  const isPremium = () => !!state.premium;

  // Streak check with shields (once per day)
  const pendingToasts = [];
  (function checkStreak() {
    const st = state.stats;
    if (st.checkedDay === today) return;
    st.checkedDay = today;
    if (st.lastPlayedDay == null || st.cur === 0) return;
    const missed = today - st.lastPlayedDay - 1;
    if (missed <= 0) return;
    if (st.shields >= missed) {
      st.shields -= missed;
      st.lastPlayedDay = today - 1;
      pendingToasts.push(`🛡️ A shield saved your ${st.cur}-day streak!`);
    } else {
      if (st.cur >= 3) pendingToasts.push(`💔 Your ${st.cur}-day streak ended. Start a new one today.`);
      st.cur = 0;
    }
  })();
  save();

  // ---------- Feedback: sound, haptics, toasts, confetti ----------
  let ac = null;
  const SFX = {
    right: [[660, 0], [880, 0.07], [1320, 0.14]],
    wrong: [[200, 0], [150, 0.12]],
    tick: [[1100, 0]],
    wager: [[392, 0], [523, 0.1], [659, 0.2]],
    finish: [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.36]],
  };
  function sfx(name) {
    if (!state.settings.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      for (const [f, t] of SFX[name]) {
        const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t;
        o.type = name === 'wrong' ? 'sawtooth' : 'triangle';
        o.frequency.value = f;
        const len = name === 'tick' ? 0.05 : 0.2;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(name === 'tick' ? 0.06 : 0.14, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + len);
        o.connect(g).connect(ac.destination);
        o.start(at); o.stop(at + len + 0.05);
      }
    } catch { /* audio unavailable */ }
  }
  function buzz(p) { if (state.settings.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch { /* ignore */ } }
  function toast(msg, ms = 1500) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
  }
  function floatPts(anchor, n) {
    if (!n) return;
    const r = anchor.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'float-pts ' + (n > 0 ? 'plus' : 'minus');
    el.textContent = (n > 0 ? '+' : '−') + fmt(Math.abs(n));
    el.style.left = r.left + r.width / 2 + 'px';
    el.style.top = r.top - 10 + 'px';
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
  function confetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = $('confetti'), ctx = cv.getContext('2d'), dpr = devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#ffb020', '#2ed39a', '#7fd4ff', '#ff5a5f', '#f3f1ea'];
    const parts = Array.from({ length: 150 }, () => ({
      x: innerWidth / 2, y: innerHeight * 0.35, vx: (Math.random() - 0.5) * 16, vy: -Math.random() * 15 - 4,
      s: Math.random() * 6 + 4, c: colors[(Math.random() * colors.length) | 0], r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    }));
    const start = performance.now();
    (function frame(t) {
      const el = t - start;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.vy += 0.35; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.max(0, 1 - el / 2800);
        ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore();
      }
      if (el < 2800) requestAnimationFrame(frame); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(start);
  }

  // ---------- Header / level ----------
  function levelInfo(xp) {
    let lvl = 1, need = 150, rem = xp;
    while (rem >= need) { rem -= need; lvl++; need = 150 + (lvl - 1) * 100; }
    return { lvl, rem, need, name: LEVELS[Math.min(lvl - 1, LEVELS.length - 1)] };
  }
  function renderHeader() {
    $('day-no').textContent = run.mode === 'practice' ? '∞ Unlimited' : `#${today + 1}`;
    $('day-no').classList.toggle('pro', run.mode === 'practice');
    $('streak-count').textContent = state.stats.cur;
    $('btn-stats').classList.toggle('hot', state.stats.cur >= 3);
    const { lvl, rem, need, name } = levelInfo(state.stats.xp);
    $('lvl-name').textContent = `Lv ${lvl} · ${name}`;
    $('xp-text').textContent = `${rem} / ${need} XP`;
    $('xp-fill').style.width = `${(rem / need) * 100}%`;
  }

  // ---------- Screens ----------
  const screen = $('screen');
  let raf = null, locked = false, lastTickSec = null;

  function render() {
    cancelAnimationFrame(raf);
    if (run.status === 'intro') return renderIntro();
    if (run.status === 'done') return renderDone(false);
    if (run.phase === 'wager') return renderWager();
    return renderQuestion();
  }

  function renderIntro() {
    const st = state.stats;
    const cats = [...new Set(QS.map((q) => q.cat))];
    const avg = st.played ? st.total / st.played : 0;
    const target = st.played
      ? `<div><b>${fmt(st.best)}</b></div><span>Your best score. Your average is ${fmt(avg)}. Can you beat it today?</span>`
      : `<div><b>New</b></div><span>Your first run sets the score to beat.</span>`;
    const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
    screen.innerHTML = `
      <section class="intro">
        <div class="eyebrow">${esc(date)}</div>
        <h2 class="hero">Ten questions.<br><em>One shot.</em></h2>
        <p class="lede">Answer fast for bonus points, chain right answers into combos, then bet your score on the final question.</p>
        <div class="chips">${cats.map((c) => `<span class="chip">${esc(c)}</span>`).join('')}</div>
        <div class="target">${target}</div>
        <button class="go" id="btn-start">Play today's ten</button>
        <p class="fine">20 seconds a question. The clock keeps running if you leave.</p>
      </section>`;
    $('btn-start').addEventListener('click', startRun);
  }

  function pipsHTML() {
    return `<div class="pips">${Array.from({ length: QN }, (_, k) => {
      const a = run.answers[k];
      const cls = a ? (a.ok ? 'ok' : 'no') : k === run.i ? 'now' : '';
      return `<i class="pip ${cls}${k === QN - 1 ? ' final' : ''}"></i>`;
    }).join('')}</div>`;
  }
  function comboText() { return run.combo >= 2 ? `🔥 ×${comboMult(run.combo + 1)}` : run.combo === 1 ? 'Combo ×1.2 next' : 'No combo'; }

  function renderQuestion() {
    const q = QS[run.i], c = run.cur;
    const nextMult = comboMult(run.combo + 1);
    const maxPts = Math.round(TIER_PTS[q.tier] * 1.5 * nextMult * (c.doubled ? 2 : 1));
    const L = run.life;
    screen.innerHTML = `
      ${pipsHTML()}
      <div class="hud-row">
        <div class="score"><span>Score</span><b id="score">${fmt(run.score)}</b></div>
        <div class="combo ${run.combo >= 2 ? 'on' : ''}" id="combo">${comboText()}</div>
      </div>
      <div class="timer" id="timer"><div class="timer-fill" id="timer-fill"></div><span class="timer-num" id="timer-num"></span></div>
      <div class="q-card">
        <div class="q-meta">
          <span class="cat">${esc(q.cat)}</span>
          <span class="tier ${q.tier}">${q.tier[0].toUpperCase() + q.tier.slice(1)}</span>
          ${c.doubled ? '<span class="badge">×2</span>' : ''}
          ${run.i === QN - 1 && run.wager ? `<span class="badge">Wager ${fmt(run.wager)}</span>` : ''}
          <span class="worth">Q${run.i + 1}/10 · up to ${fmt(maxPts)}</span>
        </div>
        <h2 class="q-text">${esc(q.text)}</h2>
      </div>
      <div class="options" id="options">
        ${q.options.map((o, k) => `<button class="opt" data-k="${k}" ${c.removed.includes(k) ? 'disabled data-removed' : ''}><span class="letter">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}
      </div>
      <div class="lifelines">
        <button class="life ${c.removed.length ? 'active' : ''}" data-life="fifty" ${L.fifty ? 'disabled' : ''}>50:50<small>Remove 2</small></button>
        <button class="life ${c.frozenLeft != null ? 'active' : ''}" data-life="freeze" ${L.freeze ? 'disabled' : ''}>❄️ Freeze<small>Stop clock</small></button>
        <button class="life ${c.doubled ? 'active' : ''}" data-life="double" ${L.double ? 'disabled' : ''}>×2 Double<small>Risky</small></button>
      </div>`;
    screen.querySelectorAll('.life').forEach((b) => { if (b.classList.contains('active')) b.disabled = true; });
    $('options').addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (b && !b.disabled) answer(+b.dataset.k); });
    screen.querySelector('.lifelines').addEventListener('click', (e) => { const b = e.target.closest('[data-life]'); if (b && !b.disabled) useLife(b.dataset.life); });
    startTimer();
  }

  function timeLeft() {
    const c = run.cur;
    if (c.frozenLeft != null) return c.frozenLeft;
    return Math.max(0, TIME - (Date.now() - c.startedAt) / 1000);
  }
  function startTimer() {
    const fill = $('timer-fill'), num = $('timer-num'), box = $('timer');
    const tick = () => {
      if (run.phase !== 'q' || locked) return;
      const t = timeLeft();
      fill.style.transform = `scaleX(${t / TIME})`;
      const sec = Math.ceil(t);
      num.textContent = run.cur.frozenLeft != null ? `❄️ ${sec}s frozen` : `${sec}s`;
      box.classList.toggle('frozen', run.cur.frozenLeft != null);
      box.classList.toggle('warn', t <= 10 && t > 5);
      box.classList.toggle('danger', t <= 5 && run.cur.frozenLeft == null);
      if (t <= 5 && run.cur.frozenLeft == null && sec !== lastTickSec && sec > 0) { lastTickSec = sec; sfx('tick'); }
      if (t <= 0) return answer(-1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function startRun() {
    sfx('tick'); // unlock audio on the user's tap
    run.status = 'playing';
    beginQuestion();
  }
  function beginQuestion() {
    lastTickSec = null;
    if (run.i === QN - 1 && run.wager == null) { run.phase = 'wager'; save(); return render(); }
    run.phase = 'q';
    run.cur = { startedAt: Date.now(), frozenLeft: null, removed: [], doubled: false };
    save();
    render();
  }

  function useLife(kind) {
    if (locked || run.phase !== 'q' || run.life[kind]) return;
    const c = run.cur, q = QS[run.i];
    run.life[kind] = true;
    if (kind === 'fifty') {
      const wrong = [0, 1, 2, 3].filter((k) => k !== q.correct);
      c.removed = shuffled(wrong, today * 7 + run.i).slice(0, 2);
    } else if (kind === 'freeze') {
      c.frozenLeft = timeLeft();
      toast('❄️ Clock frozen. Take your time.');
    } else if (kind === 'double') {
      c.doubled = true;
      toast('×2: double points if right, lose its value if wrong', 2000);
    }
    save();
    render();
  }

  function answer(k) {
    if (locked || run.phase !== 'q') return;
    locked = true;
    cancelAnimationFrame(raf);
    const q = QS[run.i], c = run.cur, left = timeLeft();
    const ok = k === q.correct;
    let pts = 0;
    if (ok) {
      run.combo++;
      run.bestCombo = Math.max(run.bestCombo, run.combo);
      pts = Math.round(TIER_PTS[q.tier] * (1 + 0.5 * (left / TIME)) * comboMult(run.combo));
      if (c.doubled) pts *= 2;
    } else {
      run.combo = 0;
      if (c.doubled) pts = -TIER_PTS[q.tier];
    }
    if (run.i === QN - 1 && run.wager) pts += ok ? run.wager : -run.wager;
    const before = run.score;
    run.score = Math.max(0, run.score + pts);
    run.answers.push({ k, ok, left: Math.round(left * 10) / 10, pts: run.score - before });
    run.i++;
    run.cur = null;
    const finished = run.i >= QN;
    if (finished) finishRun();
    save();

    // Reveal
    const btns = [...screen.querySelectorAll('.opt')];
    btns.forEach((b, idx) => {
      b.disabled = true;
      if (idx === q.correct) b.classList.add('right');
      else if (idx === k) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    screen.querySelectorAll('.life').forEach((b) => (b.disabled = true));
    const anchor = k >= 0 ? btns[k] : $('timer');
    floatPts(anchor, run.score - before);
    countTo($('score'), before, run.score, 600);
    const comboEl = $('combo');
    comboEl.textContent = comboText();
    comboEl.classList.toggle('on', run.combo >= 2);
    if (ok) {
      sfx('right'); buzz(25);
      if (run.combo >= 2) { comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump'); }
      if (run.combo === 5) toast('🔥 5 in a row! Max combo ×2.5');
    } else {
      sfx('wrong'); buzz([40, 50, 40]);
      toast(k === -1 ? "⏱ Time's up!" : 'Not quite');
    }
    $('timer').classList.remove('danger', 'warn');
    setTimeout(() => {
      locked = false;
      if (finished) { renderDone(true); } else beginQuestion();
    }, ok ? 1100 : 1900);
  }

  function renderWager() {
    const q = QS[QN - 1];
    const opts = [[0, 'Play safe'], [0.25, '25%'], [0.5, '50%'], [1, 'All in']];
    screen.innerHTML = `
      ${pipsHTML()}
      <section class="wager">
        <div class="eyebrow">Final question · Hard</div>
        <h2>The category is ${esc(q.cat)}.</h2>
        <p>You have <b>${fmt(run.score)}</b> points. How much will you bet on getting it right? Win and you add your bet; miss and you lose it.</p>
        <div class="wager-opts">
          ${opts.map(([f, label]) => `<button data-w="${f}" class="${f === 1 ? 'allin' : ''}"><b>${label}</b><span>${f ? '±' + fmt(run.score * f) : 'No risk'}</span></button>`).join('')}
        </div>
      </section>`;
    screen.querySelector('.wager-opts').addEventListener('click', (e) => {
      const b = e.target.closest('[data-w]');
      if (!b) return;
      run.wager = Math.round(run.score * +b.dataset.w);
      sfx('wager'); buzz(30);
      beginQuestion();
    });
  }

  function finishRun() {
    const st = state.stats;
    run.status = 'done';
    run.phase = null;
    if (run.mode === 'practice') {
      // Unlimited rounds earn XP but never touch the daily streak, best or average.
      const correct = run.answers.filter((a) => a.ok).length;
      run.prevBest = st.practiceBest || 0;
      run.newBest = run.prevBest > 0 && run.score > run.prevBest;
      st.practiceBest = Math.max(run.prevBest, run.score);
      st.practicePlayed = (st.practicePlayed || 0) + 1;
      run.xp = Math.round(run.score / 50) + correct * 2;
      const before = levelInfo(st.xp).lvl;
      st.xp += run.xp;
      run.leveledUp = levelInfo(st.xp).lvl > before;
      return;
    }
    run.prevBest = st.best;
    run.newBest = st.played > 0 && run.score > st.best;
    st.played++;
    st.total += run.score;
    st.best = Math.max(st.best, run.score);
    st.cur = st.lastPlayedDay === today - 1 ? st.cur + 1 : 1;
    st.lastPlayedDay = today;
    st.max = Math.max(st.max, st.cur);
    if (st.cur % 7 === 0 && st.shields < 2) { st.shields++; run.earnedShield = true; }
    const correct = run.answers.filter((a) => a.ok).length;
    run.xp = Math.round(run.score / 25) + correct * 5 + (correct === QN ? 100 : 0);
    const lvlBefore = levelInfo(st.xp).lvl;
    st.xp += run.xp;
    run.leveledUp = levelInfo(st.xp).lvl > lvlBefore;
    st.history = [...st.history.filter((h) => h.day !== today), { day: today, score: run.score, correct }].slice(-60);
  }

  function rankFor(score) { let name = RANKS[0][1]; for (const [min, n] of RANKS) if (score >= min) name = n; return name; }

  function renderDone(fresh) {
    const st = state.stats;
    const correct = run.answers.filter((a) => a.ok).length;
    const avg = st.played ? st.total / st.played : 0;
    const practice = run.mode === 'practice';
    let compare = '';
    if (run.newBest) compare = `You beat your old best of <b>${fmt(run.prevBest)}</b>.`;
    else if (practice) compare = `Your Unlimited best is <b>${fmt(st.practiceBest)}</b>.`;
    else if (st.played > 1) compare = `Your best is <b>${fmt(st.best)}</b> and your average is <b>${fmt(avg)}</b>.`;
    else compare = `That's your score to beat tomorrow.`;
    const unlimitedRow = practice
      ? `<div class="more-row"><button class="go" id="btn-again">Play another round</button><button class="ghost" id="btn-back">Back to today</button></div>`
      : isPremium()
        ? `<button class="go" id="btn-unlimited">∞ Play an Unlimited round</button>`
        : `<button class="upsell" id="btn-unlimited"><span>🔒 Can't wait until tomorrow?</span><b>Play unlimited rounds · ${PRICE}</b></button>`;
    screen.innerHTML = `
      <section class="done">
        ${pipsHTML()}
        <div class="eyebrow">${practice ? 'Unlimited round complete' : `Day #${today + 1} complete`}</div>
        <div class="rank">${rankFor(run.score)}${correct === QN ? ' · Perfect 10!' : ''}</div>
        <div class="final-score" id="final-score">${fresh ? 0 : fmt(run.score)}</div>
        <div class="pts-label">points</div>
        ${run.newBest ? '<div class="badge-best">🏆 New personal best</div>' : ''}
        <div class="summary">
          <div><b>${correct}/10</b><span>Correct</span></div>
          <div><b>${run.bestCombo}</b><span>Best combo</span></div>
          <div><b>+${run.xp}</b><span>XP earned</span></div>
        </div>
        <p class="compare">${compare} ${st.cur > 1 && !practice ? `🔥 ${st.cur}-day streak.` : ''}</p>
        ${practice ? unlimitedRow : ''}
        <div class="next-row">
          <div class="next"><span>Next daily ten in</span><b id="countdown">--:--:--</b></div>
          <button class="share-btn" id="btn-share">Share score</button>
        </div>
        ${practice ? '' : unlimitedRow}
        <details class="review">
          <summary>Review ${practice ? 'this round' : "today's answers"}</summary>
          <ol>${QS.map((q, idx) => {
            const a = run.answers[idx];
            const yours = a && a.k >= 0 ? q.options[a.k] : 'No answer';
            return `<li>${esc(q.text)}<span class="ans ${a && a.ok ? 'ok' : 'no'}">${a && a.ok ? '✓ ' + esc(q.options[q.correct]) : '✗ ' + esc(yours) + ' → ' + esc(q.options[q.correct])}</span></li>`;
          }).join('')}</ol>
        </details>
      </section>`;
    $('btn-share').addEventListener('click', share);
    if (practice) {
      $('btn-again').addEventListener('click', () => enterPractice(false));
      $('btn-back').addEventListener('click', exitPractice);
    } else {
      $('btn-unlimited').addEventListener('click', () => enterPractice(false));
    }
    tickCountdown();
    renderHeader();
    if (fresh) {
      sfx('finish');
      countTo($('final-score'), 0, run.score, 1400);
      if (correct >= 7 || run.newBest) confetti();
      buzz([30, 60, 30, 60, 120]);
      const msgs = [];
      if (run.leveledUp) msgs.push(`⬆️ Level up! ${$('lvl-name').textContent}`);
      if (run.earnedShield) msgs.push('🛡️ 7-day streak! You earned a streak shield');
      msgs.forEach((m, i) => setTimeout(() => toast(m, 2600), 1500 + i * 2800));
    }
  }

  function countTo(el, from, to, ms) {
    if (!el) return;
    const start = performance.now();
    (function step(t) {
      const p = Math.min(1, (t - start) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  function shareText() {
    const correct = run.answers.filter((a) => a.ok).length;
    const grid = run.answers.map((a) => (a.ok ? (a.left >= TIME / 2 ? '⚡' : '🟩') : a.k === -1 ? '⬛' : '🟥')).join('');
    const extra = [state.stats.cur > 1 ? `🔥${state.stats.cur}` : '', run.bestCombo >= 3 ? `combo ${run.bestCombo}` : ''].filter(Boolean).join(' · ');
    const label = run.mode === 'practice' ? 'Tenfold Unlimited' : `Tenfold #${today + 1}`;
    return `${label}: ${fmt(run.score)} pts (${correct}/10)\n${grid}${extra ? '\n' + extra : ''}`;
  }

  // ---------- Unlimited mode, paywall and unlock codes ----------
  function enterPractice(resume) {
    if (!isPremium()) return openPaywall();
    if (!resume || !state.practice || state.practice.status === 'done') {
      const qs = buildPractice(state.seen);
      state.seen = [...state.seen, ...qs.map((q) => q.text)].slice(-200);
      state.practice = { ...newRun(), mode: 'practice', status: 'playing', qs };
    }
    run = state.practice;
    QS = run.qs;
    renderHeader();
    if (run.status === 'playing' && !run.phase) { sfx('tick'); beginQuestion(); } else render();
  }
  function exitPractice() {
    run = state.run;
    QS = DAILY_QS;
    renderHeader();
    render();
  }

  function openPaywall() {
    $('pay-price').textContent = PRICE;
    $('modal-pay').hidden = false;
  }
  function subscribe(e) {
    // With a payment link set, the button is a real link and opens checkout in a new tab.
    if (PAYMENT_LINK) return;
    e.preventDefault();
    toast("Subscriptions aren't open yet. Check back soon!", 2600);
  }

  async function sha256(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  async function redeem(raw) {
    const code = String(raw || '').trim().toUpperCase();
    if (!code) return false;
    let role = null;
    try { role = CODE_HASHES[await sha256(code)] || null; } catch { /* crypto unavailable */ }
    if (!role) { toast("That code didn't work. Check it and try again."); return false; }
    state.premium = { role, since: Date.now() };
    save();
    renderPremium();
    hideModals();
    toast(role === 'owner' ? '👑 Owner mode: Unlimited is on' : '∞ Unlimited unlocked. Enjoy!', 2600);
    sfx('wager');
    if (run.status === 'done') render();
    return true;
  }
  function renderPremium() {
    const p = state.premium;
    $('premium-status').textContent = p ? (p.role === 'owner' ? '👑 Owner: Unlimited is on' : '∞ Unlimited is on') : `Free plan · Unlimited is ${PRICE}`;
    $('code-row').hidden = !!p;
  }

  async function share() {
    const text = shareText();
    try {
      if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) { await navigator.share({ text }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); toast('Copied! Paste it to your friends.'); }
    catch { toast('Could not copy on this device'); }
  }

  function tickCountdown() {
    if (dayIndex() !== today && run.status !== 'playing') { location.reload(); return; }
    const el = $('countdown');
    if (!el) return;
    const now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((next - now) / 1000)), p = (n) => String(n).padStart(2, '0');
    el.textContent = `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  }

  // ---------- Modals ----------
  function openStats() {
    const st = state.stats;
    $('s-played').textContent = st.played;
    $('s-avg').textContent = st.played ? fmt(st.total / st.played) : 0;
    $('s-best').textContent = fmt(st.best);
    $('s-cur').textContent = st.cur;
    const toNext = 7 - (st.cur % 7);
    $('shield-row').textContent = st.shields
      ? `Streak shields: ${'🛡️'.repeat(st.shields)}`
      : `Play ${toNext} more day${toNext === 1 ? '' : 's'} in a row to earn a 🛡️ streak shield`;
    $('max-streak').textContent = `Longest streak: ${st.max} day${st.max === 1 ? '' : 's'}`;
    const days = Array.from({ length: 7 }, (_, k) => today - 6 + k);
    const maxScore = Math.max(1, ...st.history.map((h) => h.score));
    $('week').innerHTML = days.map((d) => {
      const h = st.history.find((x) => x.day === d);
      const label = d < 0 ? '' : new Date(EPOCH + d * 864e5).toLocaleDateString(undefined, { weekday: 'narrow', timeZone: 'UTC' });
      return `<div class="bar ${d === today ? 'today' : h ? 'played' : ''}"><span>${h ? fmt(h.score) : ''}</span><i style="height:${h ? Math.max(6, (h.score / maxScore) * 80) : 4}px"></i><span>${label}</span></div>`;
    }).join('');
    $('modal-stats').hidden = false;
  }
  function hideModals() { document.querySelectorAll('.modal').forEach((m) => (m.hidden = true)); }

  function applySettings() {
    document.documentElement.classList.toggle('light', state.settings.light);
    $('set-sound').checked = state.settings.sound;
    $('set-haptics').checked = state.settings.haptics;
    $('set-light').checked = state.settings.light;
  }

  // ---------- Events ----------
  document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-close]')) hideModals();
  }));
  $('btn-stats').addEventListener('click', openStats);
  $('btn-help').addEventListener('click', () => ($('modal-help').hidden = false));
  $('btn-settings').addEventListener('click', () => ($('modal-settings').hidden = false));
  ['sound', 'haptics', 'light'].forEach((k) => $('set-' + k).addEventListener('change', (e) => {
    state.settings[k] = e.target.checked; save(); applySettings();
  }));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return hideModals();
    if (document.querySelector('.modal:not([hidden])') || e.ctrlKey || e.metaKey) return;
    if (run.phase === 'q') {
      const k = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (k >= 0 && !run.cur.removed.includes(k)) answer(k);
    }
  });

  if (PAYMENT_LINK) $('btn-subscribe').href = PAYMENT_LINK;
  $('btn-subscribe').addEventListener('click', subscribe);
  $('btn-have-code').addEventListener('click', () => { hideModals(); $('modal-settings').hidden = false; $('code-input').focus(); });
  $('code-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await redeem($('code-input').value)) $('code-input').value = '';
  });

  // ---------- Boot ----------
  applySettings();
  renderPremium();
  // A link ending in #<code> unlocks Unlimited on this device, then the code is cleared from the address.
  if (location.hash.length > 1) {
    const code = decodeURIComponent(location.hash.slice(1));
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
    if (/^(OWNER|PLAY)-/i.test(code) && !isPremium()) redeem(code);
  }
  if (state.run.status !== 'playing' && state.practice && state.practice.status === 'playing' && isPremium()) {
    enterPractice(true);
  }
  renderHeader();
  render();
  setInterval(tickCountdown, 1000);
  pendingToasts.forEach((m, i) => setTimeout(() => toast(m, 3000), 400 + i * 3200));
  let firstVisit = false;
  try { firstVisit = !localStorage.getItem('tenfold:seen'); localStorage.setItem('tenfold:seen', '1'); } catch { /* ignore */ }
  if (firstVisit && state.stats.played === 0 && run.status === 'intro') $('modal-help').hidden = false;

  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
