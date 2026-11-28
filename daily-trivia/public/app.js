(() => {
  'use strict';

  // ---------- Settings (edit config.js, not this file) ----------
  const CFG = Object.assign({
    supabaseUrl: '', supabaseAnonKey: '', paymentLink: '', price: '$3.99/month', shareUrl: '',
    supabaseJs: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js',
  }, window.TENFOLD_CONFIG || {});
  const PAYMENT_LINK = CFG.paymentLink;
  const PRICE = CFG.price;
  const SHARE_URL = CFG.shareUrl;
  const ONLINE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  // SHA-256 hashes of unlock codes. Only the hashes live in the app, not the codes.
  const CODE_HASHES = {
    '4d6442488030c1af8092eb9aaf6b45792e78c22a40958b37919efb67463939c9': 'owner',
    '6fa052d0a82076f392f73d92145631ec0126bfa1ac602f5f8f36d78cdd6718bf': 'subscriber',
    'd2cf92ac53c7e83e22b9f79ba78b6f11bcf2e1758cf591acb097e5ac1c0ed20b': 'friend', // free trial code to share with friends
  };

  // ---------- Game constants ----------
  const QN = 10;
  const TIME = 20; // seconds per question
  const LIVES = 3; // Survival mode
  const EPOCH = Date.UTC(2026, 10, 27); // day #1
  const KEY = 'tenfold:v1';
  const TIER_PTS = [100, 200, 300];
  const TIER_NAME = ['Easy', 'Medium', 'Hard'];
  const COMBO_MULT = [1, 1, 1.2, 1.5, 2, 2.5];
  const LEVELS = ['Rookie', 'Curious', 'Sharp', 'Clever', 'Brainy', 'Scholar', 'Sage', 'Mastermind', 'Oracle', 'Legend'];
  const RANKS = [[0, 'Warming up'], [1500, 'Getting sharp'], [3000, 'Quick thinker'], [4500, 'Brainiac'], [6000, 'Genius'], [8000, 'Legendary']];
  const MODE_LABEL = { quick: '∞ Quick Ten', category: '∞ Topic', survival: '∞ Survival' };
  const BADGES = [
    ['first', '🌱', 'First steps', 'Finish your first daily ten'],
    ['streak3', '🔥', 'Warming up', 'Play 3 days in a row'],
    ['streak7', '📅', 'Week warrior', 'Play 7 days in a row'],
    ['streak30', '🏅', 'Unstoppable', 'Play 30 days in a row'],
    ['perfect', '💯', 'Perfect 10', 'Get all ten right in a round'],
    ['combo5', '⚡', 'On a roll', 'Get 5 right in a row'],
    ['combo10', '🌩️', 'Flawless chain', 'Get 10 right in a row'],
    ['allin', '🎲', 'High roller', 'Win an all-in final wager'],
    ['quick', '🏎️', 'Lightning', 'Answer correctly within 2 seconds'],
    ['k5', '🎯', '5K club', 'Score 5,000 points in one round'],
    ['k8', '👑', 'Legend', 'Score 8,000 points in one round'],
    ['purist', '🧘', 'Purist', 'Get 8+ right in a daily without lifelines'],
    ['survivor', '❤️', 'Survivor', 'Get 10 right in one Survival run'],
    ['ironmind', '🧠', 'Iron mind', 'Get 25 right in one Survival run'],
    ['flags', '🚩', 'Flag spotter', 'Name 10 flags correctly'],
    ['specialist', '🎓', 'Specialist', 'Get 9+ right in a topic round'],
    ['bookworm', '📚', 'Bookworm', 'Answer 500 questions'],
    ['encyclo', '🏛️', 'Encyclopedia', 'Answer 2,500 questions'],
    ['lvl5', '⭐', 'Rising star', 'Reach level 5'],
    ['lvl10', '🌟', 'Mastermind', 'Reach level 10'],
  ];

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('en-US');
  const comboMult = (c) => COMBO_MULT[Math.min(c, COMBO_MULT.length - 1)];

  // ---------- Randomness ----------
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

  // ---------- Question bank ----------
  // Row: [category index, tier, checked, question, correct, wrong, wrong, wrong]
  // daily.js (small, loaded first) has the categories, counts and daily line-up, so the home screen
  // appears at once. The full bank (questions.js) loads in the background and is only needed for
  // Unlimited and offline play.
  const IDX = window.QDAILY;
  const CAT_COUNTS = IDX.catCounts;
  let BANK = null, ROWS = [], HASHES = [], bankPromise = null;
  function loadBank() {
    if (BANK) return Promise.resolve(BANK);
    if (!bankPromise) {
      bankPromise = (window.QBANK ? Promise.resolve() : loadScript('questions.js')).then(() => {
        BANK = window.QBANK;
        ROWS = BANK.q;
        HASHES = new Array(ROWS.length);
        return BANK;
      }).catch((e) => { bankPromise = null; throw e; });
    }
    return bankPromise;
  }
  const FLAG_RE = /([\u{1F1E6}-\u{1F1FF}]{2})/u;

  function textHash(s) {
    let h = 5381;
    for (let k = 0; k < s.length; k++) h = ((h << 5) + h + s.charCodeAt(k)) | 0;
    return (h >>> 0).toString(36);
  }
  function qHash(i) {
    if (HASHES[i] === undefined) HASHES[i] = textHash(ROWS[i][3]);
    return HASHES[i];
  }
  function makeQ(id, seed) {
    const r = ROWS[id];
    const options = shuffled(r.slice(4, 8), seed);
    return { id, cat: IDX.cats[r[0]], tier: r[1], text: r[3], options, correct: options.indexOf(r[4]) };
  }
  const qAt = (r, k) => makeQ(r.ids[k], r.seed + k * 7919);
  // Online daily runs get their questions from the server; everything else comes from the local bank.
  function currentQ() {
    if (!run.online) return qAt(run, run.i);
    const q = run.serverQ;
    return { id: null, cat: q.category, tier: q.tier, text: q.question || '', options: q.options || [], correct: -1 };
  }
  function pastQ(r, idx) {
    if (!r.online) return qAt(r, idx);
    const h = r.history[idx];
    return { id: null, cat: h.category, tier: h.tier, text: h.question, options: h.options, correct: h.correct };
  }
  const answerText = (a) => (a.text != null ? a.text : ROWS[a.id][3]);

  // ---------- Day ----------
  function dayIndex(d = new Date()) {
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5);
  }
  const today = Math.max(0, dayIndex());

  // ---------- Persistence ----------
  const defaults = () => ({
    settings: { sound: true, haptics: true, light: false, music: true, voice: true },
    stats: {
      played: 0, total: 0, best: 0, cur: 0, max: 0, xp: 0, shields: 0, lastPlayedDay: null, checkedDay: null, history: [],
      rounds: 0, bestQuick: 0, bestSurvival: 0, answered: 0, right: 0, flagsRight: 0,
    },
    run: null, extra: null, premium: null, trialUsed: false, seen: [], flagged: [], badges: {},
  });
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      const d = defaults(), s = JSON.parse(raw);
      return { ...d, ...s, settings: { ...d.settings, ...s.settings }, stats: { ...d.stats, ...s.stats } };
    } catch { return defaults(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ } }

  const state = load();
  delete state.practice; // from an earlier version

  function newRun(mode, ids, extra) {
    return Object.assign({
      mode, day: today, status: 'playing', phase: null, i: 0, ids,
      seed: mode === 'daily' ? today * 131 + 5 : (Math.random() * 1e9) | 0,
      answers: [], score: 0, combo: 0, bestCombo: 0, life: { fifty: false, freeze: false, double: false },
      usedLifeline: false, cur: null, wager: null, wagerFrac: null, lives: mode === 'survival' ? LIVES : null,
    }, extra || {});
  }
  if (!state.run || state.run.day !== today || !state.run.ids) {
    state.run = Object.assign(newRun('daily', IDX.daily[today % IDX.daily.length].slice()), { status: 'intro' });
  }
  // Unlimited: an owner/subscriber code, or a 24-hour free day won at the Survival table.
  const isPremium = () => !!state.premium && (!state.premium.until || state.premium.until > Date.now());
  const FREE_DAY_TARGET = 30;

  let run = state.run;
  let view = 'run'; // 'run' | 'hub' | 'cats'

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

  // ---------- Picking questions for Unlimited ----------
  function picker(exclude) {
    const seen = new Set(state.seen);
    const flagged = new Set(state.flagged.map((f) => f.h));
    const chosen = new Set(exclude || []);
    return (test) => {
      let fresh = [], any = [];
      for (let i = 0; i < ROWS.length; i++) {
        if (chosen.has(i) || !test(ROWS[i])) continue;
        const h = qHash(i);
        if (flagged.has(h)) continue;
        any.push(i);
        if (!seen.has(h)) fresh.push(i);
      }
      const pool = fresh.length ? fresh : any; // once a pool is used up, repeats are allowed
      if (!pool.length) return null;
      const id = pool[(Math.random() * pool.length) | 0];
      chosen.add(id);
      return id;
    };
  }
  function pickMany(pick, specs) {
    const ids = [];
    for (const [n, test, fallback] of specs) {
      for (let k = 0; k < n; k++) {
        let id = pick(test);
        if (id == null && fallback) id = pick(fallback);
        if (id != null) ids.push(id);
      }
    }
    return ids;
  }
  // Quick Ten: 3 easy, 4 medium, 3 hard; half of the harder ones are checked questions.
  function quickIds() {
    const pick = picker();
    return pickMany(pick, [
      [3, (r) => r[1] === 0],
      [2, (r) => r[1] === 1 && r[2], (r) => r[1] === 1],
      [2, (r) => r[1] === 1 && !r[2], (r) => r[1] === 1],
      [1, (r) => r[1] === 2 && r[2], (r) => r[1] === 2],
      [2, (r) => r[1] === 2 && !r[2], (r) => r[1] === 2],
    ]);
  }
  function categoryIds(ci) {
    const pick = picker();
    const ids = pickMany(pick, [
      [3, (r) => r[0] === ci && r[1] === 0, (r) => r[0] === ci],
      [4, (r) => r[0] === ci && r[1] === 1, (r) => r[0] === ci],
      [3, (r) => r[0] === ci && r[1] === 2, (r) => r[0] === ci],
    ]);
    return ids.sort((a, b) => ROWS[a][1] - ROWS[b][1]);
  }
  // Survival gets harder: easy for the first 5, medium until 15, then hard.
  function survivalNext(r) {
    const n = r.ids.length, tier = n < 5 ? 0 : n < 15 ? 1 : 2;
    const pick = picker(r.ids);
    const checkedFirst = tier === 0 || Math.random() < 0.5;
    return pick((q) => q[1] === tier && (!checkedFirst || q[2])) ?? pick((q) => q[1] === tier) ?? pick(() => true);
  }

  // ---------- Feedback: sound, haptics, toasts, confetti ----------
  let ac = null;
  const SFX = {
    right: [[660, 0], [880, 0.07], [1320, 0.14]],
    wrong: [[200, 0], [150, 0.12]],
    tick: [[1100, 0]],
    wager: [[392, 0], [523, 0.1], [659, 0.2]],
    finish: [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.36]],
    badge: [[784, 0], [988, 0.09], [1175, 0.18], [1568, 0.27]],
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
  // ---------- Music: an EDM loop generated live in the browser ----------
  // Four-on-the-floor kick, offbeat bass, claps, hats, chord stabs and an arpeggio at 124 BPM, all made
  // with Web Audio oscillators and noise: no files to download. A filter opens up as the combo grows.
  const Music = (() => {
    const BPM = 124, STEP = 60 / BPM / 4; // one sixteenth note
    const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am  F  C  G
    const ROOTS = [33, 29, 36, 31];
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    let ctx = null, out = null, filt = null, noise = null, timer = null, next = 0, step = 0, playing = false, energy = 0.4;

    function setup() {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      ctx = ac;
      out = ctx.createGain();
      out.gain.value = 0;
      out.connect(ctx.destination);
      filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.Q.value = 6;
      filt.frequency.value = 900;
      filt.connect(out);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    function env(node, t, peak, len) {
      node.gain.setValueAtTime(0.0001, t);
      node.gain.exponentialRampToValueAtTime(peak, t + 0.005);
      node.gain.exponentialRampToValueAtTime(0.0001, t + len);
    }
    function kick(t) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      env(g, t, 0.9, 0.32);
      o.connect(g).connect(out);
      o.start(t); o.stop(t + 0.35);
    }
    function hiss(t, type, freq, peak, len) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise;
      f.type = type; f.frequency.value = freq;
      env(g, t, peak, len);
      s.connect(f).connect(g).connect(out);
      s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
    }
    function synth(t, midi, wave, peak, len, dest, detune) {
      const g = ctx.createGain();
      env(g, t, peak, len);
      g.connect(dest);
      for (const dt of detune) {
        const o = ctx.createOscillator();
        o.type = wave; o.frequency.value = hz(midi); o.detune.value = dt;
        o.connect(g); o.start(t); o.stop(t + len + 0.02);
      }
    }
    function play(s, t) {
      const bar = Math.floor(s / 16) % 4, i = s % 16, chord = CHORDS[bar];
      if (i % 4 === 0) kick(t);
      if (i % 4 === 2) { hiss(t, 'highpass', 8000, 0.12, 0.05); synth(t, ROOTS[bar], 'sawtooth', 0.22, STEP * 1.6, filt, [0, 7]); }
      if (i === 4 || i === 12) hiss(t, 'bandpass', 1600, 0.35, 0.14);
      if (energy > 0.55 && i % 2 === 1) hiss(t, 'highpass', 9000, 0.04, 0.03);
      if (i === 6 || i === 14) for (const n of chord) synth(t, n + 12, 'sawtooth', 0.05, 0.22, filt, [-9, 9]);
      if (energy > 0.45) synth(t, chord[i % 3] + 24, 'triangle', 0.045, STEP * 0.9, filt, [0]);
    }
    function tick() {
      while (next < ctx.currentTime + 0.15) { play(step, next); next += STEP; step++; }
    }
    return {
      start() {
        if (playing) return;
        try {
          if (!ctx) setup();
          if (ctx.state === 'suspended') ctx.resume();
          playing = true;
          next = ctx.currentTime + 0.06;
          out.gain.cancelScheduledValues(ctx.currentTime);
          out.gain.setTargetAtTime(0.22, ctx.currentTime, 0.6);
          this.energy(energy);
          timer = setInterval(tick, 25);
        } catch { playing = false; }
      },
      stop() {
        if (!playing) return;
        playing = false;
        out.gain.setTargetAtTime(0, ctx.currentTime, 0.25);
        setTimeout(() => { if (!playing) clearInterval(timer); }, 900);
      },
      // 0 = calm (filtered, no arpeggio) ... 1 = full drop.
      energy(e) {
        energy = Math.max(0, Math.min(1, e));
        if (filt) filt.frequency.setTargetAtTime(500 + energy * energy * 7000, ctx.currentTime, 0.4);
      },
      // Turn the music down while the host is talking.
      duck(ms) {
        if (!playing) return;
        out.gain.setTargetAtTime(0.07, ctx.currentTime, 0.15);
        clearTimeout(this._duck);
        this._duck = setTimeout(() => { if (playing) out.gain.setTargetAtTime(0.22, ctx.currentTime, 0.5); }, ms);
      },
      get playing() { return playing; },
    };
  })();
  const musicOn = () => state.settings.music && !document.hidden;
  // Browsers only allow sound after a tap, so the music starts on the first one.
  document.addEventListener('pointerdown', () => { if (musicOn()) Music.start(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) Music.stop(); else if (musicOn() && ac) Music.start(); });

  function buzz(p) { if (state.settings.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch { /* ignore */ } }
  function toast(msg, ms = 1500) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
  }
  function floatPts(anchor, n) {
    if (!n || !anchor) return;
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

  // ---------- 3D stage and host ----------
  // stage.js draws the table, host and cases behind the HTML game. Every call is optional: without
  // WebGL (or before the 3D library has loaded) the game plays exactly as before in 2D.
  function stage(fn, ...args) {
    try { if (window.Stage && window.Stage.ok) return window.Stage[fn](...args); } catch { /* the game never depends on it */ }
    return undefined;
  }
  // Bring the stage in line with whatever screen is showing (used when it finishes loading).
  function syncStage() {
    if (view !== 'run') { stage('mood', 'lobby'); stage('lives', null); stage('hideCases'); return; }
    stage('lives', run.mode === 'survival' && run.status === 'playing' ? run.lives : null);
    if (run.status === 'done') stage('mood', 'done');
    else if (run.status !== 'playing') stage('mood', 'lobby');
    else if (run.phase === 'wager') { stage('mood', 'final'); stage('showCases'); }
    else stage('mood', run.mode === 'survival' ? 'survival' : 'question', survivalHeat());
  }
  const survivalHeat = () => (run.mode === 'survival' ? Math.min(1, run.answers.length / 25) : 0);
  window.addEventListener('stage-ready', () => {
    document.body.classList.add('stage-on');
    stage('onPick', (i) => pickCase(i));
    syncStage();
    if (view === 'run' && run.status === 'intro') hostGreet();
  });
  // The host's voice: recorded clips (voice/<id>.mp3, made from host-lines.js) played through Web Audio.
  const HOST = window.HOST_LINES || {};
  const Voice = (() => {
    const cache = new Map();
    let src = null, gain = null, token = 0;
    const ctx = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); return ac; } catch { return null; } };
    function load(id) {
      if (!cache.has(id)) {
        const c = ctx();
        const p = fetch(`voice/${id}.mp3`)
          .then((r) => { if (!r.ok) throw new Error(`voice ${r.status}`); return r.arrayBuffer(); })
          .then((buf) => new Promise((res, rej) => c.decodeAudioData(buf, res, rej)));
        p.catch(() => cache.delete(id));
        cache.set(id, p);
      }
      return cache.get(id);
    }
    return {
      preload(ids) { if (state.settings.voice && ctx()) ids.forEach((id) => HOST[id] && load(id).catch(() => {})); },
      stop() { token++; try { if (src) src.stop(); } catch { /* already stopped */ } src = null; },
      async play(id, onStart) {
        const c = ctx();
        if (!c || !HOST[id]) return;
        if (c.state === 'suspended') c.resume().catch(() => {});
        const mine = ++token;
        let buf;
        try { buf = await load(id); } catch { return; }
        if (mine !== token || c.state !== 'running' || document.hidden) return;
        try { if (src) src.stop(); } catch { /* already stopped */ }
        if (!gain) { gain = c.createGain(); gain.gain.value = 1; gain.connect(c.destination); }
        src = c.createBufferSource();
        src.buffer = buf;
        src.connect(gain);
        src.start();
        onStart(buf.duration * 1000);
      },
    };
  })();
  let bubbleTimer = null;
  // The host says a line: a speech bubble over the table, his mouth moves, and his recorded voice plays.
  function hostSay(id, display) {
    if (!(window.Stage && window.Stage.ok)) return;
    const text = display || HOST[id] || '';
    if (!text) return;
    const b = $('host-bubble');
    const showFor = (ms) => { clearTimeout(bubbleTimer); bubbleTimer = setTimeout(() => (b.hidden = true), ms + 900); };
    const est = Math.max(1400, text.length * 62);
    b.textContent = text;
    b.hidden = false;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    showFor(est);
    if (!state.settings.voice) { Voice.stop(); stage('talk', est); return; }
    stage('talk', Math.min(est, 600));
    Voice.play(id, (ms) => { stage('talk', ms); showFor(Math.max(est, ms)); Music.duck(ms + 300); });
  }
  const pickLine = (lines) => lines[Math.floor(Math.random() * lines.length)];
  let greeted = false;
  function hostGreet() {
    if (greeted || !(window.Stage && window.Stage.ok)) return;
    greeted = true;
    const name = online.me && online.me.name ? `, ${online.me.name}` : '';
    const id = state.stats.played ? 'greetBack' : 'greetNew';
    hostSay(id, name && HOST[id] ? HOST[id].replace(/^(Welcome to TenFold|Ah, you're back)/, `$1${name}`) : undefined);
  }

  // ---------- Header / level ----------
  function levelInfo(xp) {
    let lvl = 1, need = 150, rem = xp;
    while (rem >= need) { rem -= need; lvl++; need = 150 + (lvl - 1) * 100; }
    return { lvl, rem, need, name: LEVELS[Math.min(lvl - 1, LEVELS.length - 1)] };
  }
  function renderHeader() {
    const extra = view === 'run' && run.mode !== 'daily';
    const label = view === 'board' ? 'Rankings' : view === 'hub' || view === 'cats' ? '∞ Unlimited' : extra ? MODE_LABEL[run.mode] : `#${today + 1}`;
    $('day-no').textContent = label;
    $('day-no').classList.toggle('pro', view === 'hub' || view === 'cats' || extra);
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
    renderHeader();
    screen.scrollTop = 0;
    try {
      return renderView();
    } catch (e) {
      // A saved round that can't be shown must never leave the player stuck: drop it and go home.
      if (window.console) console.error(e);
      if (run !== state.run) state.extra = null;
      else if (run.status === 'playing' && !run.online) state.run = Object.assign(newRun('daily', run.ids), { status: 'intro' });
      run = state.run;
      view = 'run';
      save();
      toast("That round couldn't be resumed, so it was closed.", 2600);
      return renderView();
    }
  }
  function renderView() {
    if (view === 'hub') return renderHub();
    if (view === 'cats') return renderCats();
    if (view === 'board') return renderBoard();
    if (view === 'connect') return renderConnect();
    if (run.status === 'intro') return renderIntro();
    if (run.status === 'done') return renderDone(false);
    if (run.phase === 'wager') return renderWager();
    // Saved between questions (the app was closed while an answer was being revealed): carry on.
    if (!run.cur) {
      if (run.online) {
        screen.innerHTML = '<section class="hub"><div class="eyebrow">Reconnecting</div><h2 class="hub-title">Back to your round…</h2></section>';
        call('daily_state', { p_day: today }).then(applyState).catch(onlineError);
        return;
      }
      return beginQuestion();
    }
    return renderQuestion();
  }
  function go(newView, newRun) {
    view = newView;
    if (newRun) run = newRun;
    render();
    screen.scrollTop = 0;
  }

  function renderIntro() {
    Music.energy(0.35);
    stage('mood', 'lobby'); stage('lives', null); stage('hideCases');
    setTimeout(hostGreet, 600);
    const st = state.stats;
    const cats = [...new Set(IDX.dcats[today % IDX.dcats.length].map((c) => IDX.cats[c]))];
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
        ${ONLINE ? '<div class="live" id="live-count" hidden></div>' : ''}
        <button class="go" id="btn-start">Play today's ten</button>
        <div class="two"><button class="ghost" id="btn-board">🏆 Rankings</button><button class="ghost" id="btn-hub">∞ Unlimited${isPremium() ? '' : ' 🔒'}</button></div>
        <p class="fine">${ONLINE && !run.offline ? 'Everyone plays the same ten. Your score goes on today\'s leaderboard. ' : ''}20 seconds a question. The clock keeps running if you leave.</p>
      </section>`;
    $('btn-start').addEventListener('click', startDaily);
    if (ONLINE) loadLiveCount();
    $('btn-hub').addEventListener('click', () => go('hub'));
    $('btn-board').addEventListener('click', () => go('board'));
  }

  function pipsHTML() {
    if (run.mode === 'survival') {
      const n = Math.max(0, run.lives);
      return `<div class="lives" aria-label="${n} lives left">${'❤️'.repeat(n)}${'🖤'.repeat(LIVES - n)}<span>${run.answers.filter((a) => a.ok).length} right</span></div>`;
    }
    const total = run.ids.length;
    return `<div class="pips" style="grid-template-columns:repeat(${total},1fr)">${Array.from({ length: total }, (_, k) => {
      const a = run.answers[k];
      const cls = a ? (a.ok ? 'ok' : 'no') : k === run.i ? 'now' : '';
      return `<i class="pip ${cls}${k === total - 1 ? ' final' : ''}"></i>`;
    }).join('')}</div>`;
  }
  function comboText() { return run.combo >= 2 ? `🔥 ×${comboMult(run.combo + 1)}` : run.combo === 1 ? 'Combo ×1.2 next' : 'No combo'; }
  const isFinal = (r) => r.mode !== 'survival' && r.i === r.ids.length - 1;

  function renderQuestion() {
    stage('mood', run.mode === 'survival' ? 'survival' : 'question', survivalHeat());
    stage('lives', run.mode === 'survival' ? run.lives : null);
    if (run.i === 0 && !run.greetedQ1) { run.greetedQ1 = true; hostSay(run.mode === 'survival' ? 'firstSurvival' : 'firstDaily'); }
    if (run.i === 0) Voice.preload(['hot1', 'hot2', 'hot3', 'miss1', 'miss2', 'miss3', 'miss4', 'combo3', 'combo5', 'combo7', 'final', 'case25', 'case50', 'case75', 'case100']);
    Music.energy(isFinal(run) ? 1 : 0.5 + Math.min(run.combo, 5) * 0.1);
    const q = currentQ(), c = run.cur;
    const nextMult = comboMult(run.combo + 1);
    const maxPts = Math.round(TIER_PTS[q.tier] * 1.5 * nextMult * (c.doubled ? 2 : 1));
    const L = run.life;
    const m = q.text.match(FLAG_RE);
    const flag = m ? m[1] : '';
    const text = flag ? q.text.replace(flag, '').trim() : q.text;
    const counter = run.mode === 'survival' ? `Q${run.i + 1}` : `Q${run.i + 1}/${run.ids.length}`;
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
          <span class="tier t${q.tier}">${TIER_NAME[q.tier]}</span>
          ${c.doubled ? '<span class="badge">×2</span>' : ''}
          ${isFinal(run) && run.wager ? `<span class="badge">Wager ${fmt(run.wager)}</span>` : ''}
          <span class="worth">${counter} · up to ${fmt(maxPts)}</span>
        </div>
        ${flag ? `<div class="q-flag" role="img" aria-label="A national flag">${flag}</div>` : ''}
        <h2 class="q-text" id="q-text">${esc(text)}</h2>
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
    let lastLabel = '';
    const tick = () => {
      if (view !== 'run' || run.phase !== 'q' || locked) return;
      const t = timeLeft();
      fill.style.transform = `scaleX(${t / TIME})`;
      const sec = Math.ceil(t);
      const frozen = run.cur.frozenLeft != null;
      // Only touch the text and colours when they change, not every frame.
      const label = frozen ? `❄️ ${sec}s frozen` : `${sec}s`;
      if (label !== lastLabel) {
        lastLabel = label;
        num.textContent = label;
        box.classList.toggle('frozen', frozen);
        box.classList.toggle('warn', t <= 10 && t > 5);
        box.classList.toggle('danger', t <= 5 && !frozen);
      }
      if (t <= 5 && !frozen && sec !== lastTickSec && sec > 0) { lastTickSec = sec; sfx('tick'); }
      if (t <= 0) return answer(-1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function beginQuestion() {
    lastTickSec = null;
    if (run.mode === 'survival' && run.i >= run.ids.length) {
      const id = survivalNext(run);
      if (id == null) { finishRun(); save(); return renderDone(true); }
      run.ids.push(id);
    }
    if (isFinal(run) && run.wager == null) { run.phase = 'wager'; save(); return render(); }
    run.phase = 'q';
    run.cur = { startedAt: Date.now(), frozenLeft: null, removed: [], doubled: false };
    save();
    render();
  }

  function useLife(kind) {
    if (locked || run.phase !== 'q' || run.life[kind]) return;
    if (run.online) {
      locked = true;
      run.usedLifeline = true;
      call('daily_lifeline', { p_day: today, p_kind: kind }).then((s) => {
        locked = false;
        if (kind === 'freeze') toast('❄️ Clock frozen. Take your time.');
        if (kind === 'double') toast('×2: double points if right, lose its value if wrong', 2000);
        applyState(s);
      }).catch(onlineError);
      return;
    }
    const c = run.cur, q = qAt(run, run.i);
    run.life[kind] = true;
    run.usedLifeline = true;
    if (kind === 'fifty') {
      const wrong = [0, 1, 2, 3].filter((k) => k !== q.correct);
      c.removed = shuffled(wrong, run.seed + run.i).slice(0, 2);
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
    if (run.online) return answerOnline(k);
    const q = qAt(run, run.i), c = run.cur, left = timeLeft();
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
      if (run.mode === 'survival') run.lives--;
    }
    if (isFinal(run) && run.wager) pts += ok ? run.wager : -run.wager;
    const before = run.score;
    run.score = Math.max(0, run.score + pts);
    run.answers.push({ id: q.id, k, ok, left: Math.round(left * 10) / 10, pts: run.score - before });
    run.i++;
    run.cur = null;
    state.seen.push(qHash(q.id));
    if (state.seen.length > 8000) state.seen.splice(0, state.seen.length - 8000);
    const finished = run.mode === 'survival' ? run.lives <= 0 : run.i >= run.ids.length;
    if (finished) finishRun();
    save();
    reveal(q.correct, k, ok, before, finished);
  }

  // The server scores online answers; the app shows the result the same way as offline.
  function answerOnline(k) {
    const slot = run.i, before = run.score;
    const btn = screen.querySelector(`.opt[data-k="${k}"]`);
    if (btn) btn.classList.add('pending');
    screen.querySelectorAll('.opt, .life').forEach((b) => (b.disabled = true));
    call('daily_answer', { p_day: today, p_slot: slot, p_choice: k }).then(({ result, state: s }) => {
      mirrorState(s);
      if (result.ok) run.bestCombo = Math.max(run.bestCombo, run.combo);
      const finished = s.status === 'done';
      if (finished) finishRun();
      save();
      reveal(result.correct, k, result.ok, before, finished);
    }).catch(onlineError);
  }

  function reveal(correct, k, ok, before, finished) {
    const btns = [...screen.querySelectorAll('.opt')];
    btns.forEach((b, idx) => {
      b.disabled = true;
      b.classList.remove('pending');
      if (idx === correct) b.classList.add('right');
      else if (idx === k) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    screen.querySelectorAll('.life').forEach((b) => (b.disabled = true));
    floatPts(k >= 0 ? btns[k] : $('timer'), run.score - before);
    countTo($('score'), before, run.score, 600);
    const comboEl = $('combo');
    comboEl.textContent = comboText();
    comboEl.classList.toggle('on', run.combo >= 2);
    stage('react', ok ? 'right' : 'wrong');
    if (ok && run.combo >= 3 && run.combo % 2 === 1) hostSay(HOST[`combo${run.combo}`] && Math.random() < 0.6 ? `combo${run.combo}` : pickLine(['hot1', 'hot2', 'hot3']));
    else if (!ok && Math.random() < 0.5) hostSay(pickLine(['miss1', 'miss2', 'miss3', 'miss4']));
    if (run.mode === 'survival' && ok) survivalMilestone();
    if (ok) {
      sfx('right'); buzz(25);
      if (run.combo >= 2) { comboEl.classList.remove('bump'); void comboEl.offsetWidth; comboEl.classList.add('bump'); }
      if (run.combo === 5) toast('🔥 5 in a row! Max combo ×2.5');
    } else {
      sfx('wrong'); buzz([40, 50, 40]);
      if (run.mode === 'survival') toast(run.lives > 0 ? `💔 ${run.lives} ${run.lives === 1 ? 'life' : 'lives'} left` : 'Out of lives!');
      else toast(k === -1 ? "⏱ Time's up!" : 'Not quite');
    }
    if (run.mode === 'survival') { const lv = screen.querySelector('.lives'); if (lv) lv.outerHTML = pipsHTML(); }
    $('timer').classList.remove('danger', 'warn');
    setTimeout(() => {
      locked = false;
      if (finished) renderDone(true);
      else if (run.online) call('daily_state', { p_day: today }).then(applyState).catch(onlineError);
      else beginQuestion();
    }, ok ? 1100 : 1900);
  }

  // The final wager: four closed cases hiding 25%, 50%, 75% and 100% of your score. You pick one blind.
  function renderWager() {
    const q = currentQ();
    screen.innerHTML = `
      ${pipsHTML()}
      <section class="wager">
        <div class="eyebrow">Final question · ${esc(q.cat)}</div>
        <h2>Pick a case.</h2>
        <p>One case hides 25% of your <b>${fmt(run.score)}</b> points, one 50%, one 75%, and one <b>everything</b>. Get the last question right and you win that amount; get it wrong and you lose it.</p>
        <div class="cases" id="cases">${[0, 1, 2, 3].map((i) => `<button class="case" data-case="${i}" aria-label="Case ${i + 1}"><span class="case-ico">💼</span><b>${i + 1}</b><em></em></button>`).join('')}</div>
        ${window.Stage && window.Stage.ok ? '<p class="fine">Tap a case here or on the table.</p>' : ''}
      </section>`;
    stage('mood', 'final');
    stage('showCases');
    const catLine = `cat${IDX.cats.indexOf(q.cat)}`;
    hostSay(HOST[catLine] && Math.random() < 0.5 ? catLine : 'final');
    $('cases').addEventListener('click', (e) => { const b = e.target.closest('[data-case]'); if (b) pickCase(+b.dataset.case); });
  }
  let picking = false;
  async function pickCase(i) {
    if (picking || run.phase !== 'wager') return;
    picking = true;
    screen.querySelectorAll('.case').forEach((b) => (b.disabled = true));
    sfx('wager'); buzz(30);
    let fracs, frac;
    try {
      if (run.online) {
        try {
          const r = await call('daily_open_case', { p_day: today, p_case: i });
          fracs = r.cases.map(Number); frac = Number(r.fraction);
        } catch (e) {
          // Server not updated with the cases function yet: fall back to the older wager call.
          if (!/daily_open_case|schema cache|Could not find the function/i.test(String(e && e.message))) throw e;
          fracs = shuffled([0.25, 0.5, 0.75, 1], (Math.random() * 1e9) | 0);
          if (fracs[i] === 0.75) { const k = (i + 1) % 4; [fracs[i], fracs[k]] = [fracs[k], fracs[i]]; }
          frac = fracs[i];
          await call('daily_wager', { p_day: today, p_fraction: frac });
        }
      } else {
        fracs = shuffled([0.25, 0.5, 0.75, 1], (Math.random() * 1e9) | 0);
        frac = fracs[i];
        run.wager = Math.round(run.score * frac);
      }
    } catch (e) {
      picking = false;
      return onlineError(e);
    }
    run.wagerFrac = frac;
    save();
    const btns = [...screen.querySelectorAll('.case')];
    const show = (k) => { const b = btns[k]; if (!b) return; b.classList.add('open'); if (k === i) b.classList.add('mine'); b.querySelector('em').textContent = `${Math.round(fracs[k] * 100)}%`; };
    show(i);
    hostSay(`case${Math.round(frac * 100)}`);
    setTimeout(() => btns.forEach((b, k) => k !== i && show(k)), 900);
    await Promise.all([stage('openCase', i, fracs) || null, new Promise((r) => setTimeout(r, 2300))]);
    picking = false;
    stage('hideCases');
    if (run.online) call('daily_state', { p_day: today }).then(applyState).catch(onlineError);
    else beginQuestion();
  }

  // Survival: harder questions as you go, and a free day of Unlimited at the target.
  function survivalMilestone() {
    const right = run.answers.filter((a) => a.ok).length;
    if (right === 5) hostSay('surv5');
    if (right === 15 && !run.wonFreeDay) hostSay('surv15');
    if (right === FREE_DAY_TARGET - 5 && !run.wonFreeDay) hostSay('surv25');
    if (right === FREE_DAY_TARGET && !run.wonFreeDay) {
      run.wonFreeDay = true;
      const sub = state.premium && !state.premium.until;
      if (sub) {
        if (state.stats.shields < 2) { state.stats.shields++; toast(`🛡️ ${FREE_DAY_TARGET} survived! You earned a streak shield`, 3000); }
        hostSay('shield');
      } else {
        state.premium = { role: 'freeday', until: Date.now() + 24 * 3600 * 1000 };
        renderPremium();
        toast(`🎉 ${FREE_DAY_TARGET} survived! You won 24 hours of free Unlimited`, 3500);
        hostSay('freeDay');
      }
      save();
      syncProgress();
    }
  }

  function finishRun() {
    const st = state.stats, r = run;
    r.status = 'done';
    r.phase = null;
    const correct = r.answers.filter((a) => a.ok).length;
    st.answered += r.answers.length;
    st.right += correct;
    st.flagsRight += r.answers.filter((a) => a.ok && FLAG_RE.test(answerText(a))).length;
    const lvlBefore = levelInfo(st.xp).lvl;
    if (r.mode === 'daily') {
      r.prevBest = st.best;
      r.newBest = st.played > 0 && r.score > st.best;
      st.played++;
      st.total += r.score;
      st.best = Math.max(st.best, r.score);
      st.cur = st.lastPlayedDay === today - 1 ? st.cur + 1 : 1;
      st.lastPlayedDay = today;
      st.max = Math.max(st.max, st.cur);
      if (st.cur % 7 === 0 && st.shields < 2) { st.shields++; r.earnedShield = true; }
      r.xp = Math.round(r.score / 25) + correct * 5 + (correct === QN ? 100 : 0);
      st.history = [...st.history.filter((h) => h.day !== today), { day: today, score: r.score, correct }].slice(-60);
    } else {
      st.rounds++;
      if (r.mode === 'survival') {
        r.prevBest = st.bestSurvival;
        r.newBest = r.prevBest > 0 && correct > r.prevBest;
        st.bestSurvival = Math.max(st.bestSurvival, correct);
        r.xp = correct * 4 + Math.round(r.score / 60);
      } else {
        if (r.mode === 'quick') {
          r.prevBest = st.bestQuick;
          r.newBest = r.prevBest > 0 && r.score > r.prevBest;
          st.bestQuick = Math.max(st.bestQuick, r.score);
        }
        r.xp = Math.round(r.score / 50) + correct * 2;
      }
    }
    st.xp += r.xp;
    r.leveledUp = levelInfo(st.xp).lvl > lvlBefore;
    r.newBadges = checkBadges(r, correct);
    syncProgress();
  }

  function checkBadges(r, correct) {
    const st = state.stats, have = state.badges, lvl = levelInfo(st.xp).lvl;
    const last = r.answers[r.answers.length - 1];
    const tests = {
      first: r.mode === 'daily', streak3: st.cur >= 3, streak7: st.cur >= 7, streak30: st.cur >= 30,
      perfect: r.mode !== 'survival' && r.ids.length === QN && correct === QN,
      combo5: r.bestCombo >= 5, combo10: r.bestCombo >= 10,
      allin: r.wagerFrac === 1 && r.wager > 0 && last && last.ok,
      quick: r.answers.some((a) => a.ok && a.left >= TIME - 2),
      k5: r.score >= 5000, k8: r.score >= 8000,
      purist: r.mode === 'daily' && correct >= 8 && !r.usedLifeline,
      survivor: r.mode === 'survival' && correct >= 10, ironmind: r.mode === 'survival' && correct >= 25,
      flags: st.flagsRight >= 10, specialist: r.mode === 'category' && correct >= 9,
      bookworm: st.answered >= 500, encyclo: st.answered >= 2500, lvl5: lvl >= 5, lvl10: lvl >= 10,
    };
    const got = [];
    for (const [id] of BADGES) if (tests[id] && !have[id]) { have[id] = Date.now(); got.push(id); }
    return got;
  }

  function rankFor(score) { let name = RANKS[0][1]; for (const [min, n] of RANKS) if (score >= min) name = n; return name; }

  function renderDone(fresh) {
    Music.energy(0.7);
    stage('mood', 'done'); stage('lives', null); stage('hideCases');
    const st = state.stats, r = run, daily = r.mode === 'daily', survival = r.mode === 'survival';
    const correct = r.answers.filter((a) => a.ok).length;
    if (fresh) hostSay(survival ? 'doneSurvival' : correct === 10 && r.ids.length === 10 ? 'donePerfect' : 'doneDaily');
    const avg = st.played ? st.total / st.played : 0;
    let compare = '';
    if (r.newBest) compare = survival ? `New Survival record! Your old best was <b>${r.prevBest}</b> right.` : `You beat your old best of <b>${fmt(r.prevBest)}</b>.`;
    else if (survival) compare = `Your Survival record is <b>${st.bestSurvival}</b> right.`;
    else if (r.mode === 'quick') compare = `Your Quick Ten best is <b>${fmt(st.bestQuick)}</b>.`;
    else if (r.mode === 'category') compare = `That was ${correct} out of ${r.ids.length} on ${esc(r.catName)}.`;
    else if (st.played > 1) compare = `Your best is <b>${fmt(st.best)}</b> and your average is <b>${fmt(avg)}</b>.`;
    else compare = `That's your score to beat tomorrow.`;
    const title = daily ? `Day #${today + 1} complete` : survival ? 'Survival run over'
      : r.mode === 'category' ? `${esc(r.catName)} round complete` : 'Quick Ten complete';
    const rank = survival ? `${correct} right before your last life` : rankFor(r.score) + (correct === QN && r.ids.length === QN ? ' · Perfect 10!' : '');
    const badges = (r.newBadges || []).map((id) => BADGES.find((b) => b[0] === id)).filter(Boolean);
    const again = r.mode === 'category' ? 'Another round of ' + esc(r.catName) : survival ? 'Try Survival again' : 'Play another Quick Ten';
    const keepPlaying = daily
      ? `<button class="${isPremium() ? 'go' : 'upsell'}" id="btn-hub">${isPremium()
        ? '∞ Keep playing Unlimited'
        : `<span>Can't wait until tomorrow?</span><b>${state.trialUsed ? 'Unlimited modes · ' + PRICE : '⚡ Try an Unlimited round free'}</b>`}</button>`
      : `<div class="more-row"><button class="go" id="btn-again">${again}</button>
           <div class="two"><button class="ghost" id="btn-hub">More modes</button><button class="ghost" id="btn-today">Back to today</button></div></div>`;
    screen.innerHTML = `
      <section class="done">
        ${pipsHTML()}
        <div class="eyebrow">${title}</div>
        <div class="rank">${rank}</div>
        <div class="final-score" id="final-score">${fresh ? 0 : fmt(r.score)}</div>
        <div class="pts-label">points</div>
        ${r.newBest ? '<div class="badge-best">🏆 New personal best</div>' : ''}
        ${badges.length ? `<div class="new-badges"><span class="nb-label">${badges.length === 1 ? 'New badge' : `${badges.length} new badges`}</span>${badges.map((b) => `<span class="nb" title="${esc(b[3])}">${b[1]} ${esc(b[2])}</span>`).join('')}</div>` : ''}
        <div class="summary">
          <div><b>${survival ? correct : `${correct}/${r.ids.length}`}</b><span>Correct</span></div>
          <div><b>${r.bestCombo}</b><span>Best combo</span></div>
          <div><b>+${r.xp}</b><span>XP earned</span></div>
        </div>
        <p class="compare">${compare} ${st.cur > 1 && daily ? `🔥 ${st.cur}-day streak.` : ''}</p>
        ${daily ? `<div class="rank-card" id="rank-card">${r.online ? '<span class="fine">Checking today\'s ranking…</span>'
          : `<span class="fine">${ONLINE ? 'This round was played offline, so it isn\'t on the leaderboard.' : 'Online rankings arrive when TenFold goes live on the web.'}</span>`}</div>` : ''}
        ${daily ? '' : keepPlaying}
        <div class="next-row">
          <div class="next"><span>${daily ? 'Next ten in' : 'Next daily ten in'}</span><b id="countdown">--:--:--</b></div>
          <button class="share-btn" id="btn-share">Share score</button>
        </div>
        ${daily ? keepPlaying : ''}
        <details class="review">
          <summary>Review ${daily ? "today's answers" : 'this round'}</summary>
          <ol>${r.answers.map((a, idx) => {
            const q = pastQ(r, idx);
            const yours = a.k >= 0 ? q.options[a.k] : 'No answer';
            const reported = state.flagged.some((f) => f.h === textHash(q.text));
            return `<li data-slot="${idx}"><span class="rq">${esc(q.text)}</span><span class="ans ${a.ok ? 'ok' : 'no'}">${a.ok ? '✓ ' + esc(q.options[q.correct]) : '✗ ' + esc(yours) + ' → ' + esc(q.options[q.correct])}</span>
              <button class="report" data-idx="${idx}" ${reported ? 'disabled' : ''}>${reported ? 'Reported' : 'Report a problem'}</button></li>`;
          }).join('')}</ol>
        </details>
      </section>`;
    $('btn-share').addEventListener('click', share);
    $('btn-hub').addEventListener('click', () => go('hub'));
    if (!daily) {
      $('btn-again').addEventListener('click', () => startExtra(r.mode, r.cat));
      $('btn-today').addEventListener('click', () => go('run', state.run));
    }
    screen.querySelector('.review').addEventListener('click', (e) => {
      const b = e.target.closest('.report');
      if (b) { const q = pastQ(r, +b.dataset.idx); report(q.text, q.options[q.correct], b); }
    });
    tickCountdown();
    renderHeader();
    if (daily && r.online) { loadRankCard(); loadAnswerStats(); }
    if (fresh) {
      sfx('finish');
      countTo($('final-score'), 0, r.score, 1400);
      if (correct >= 7 || r.newBest || (survival && correct >= 10)) confetti();
      buzz([30, 60, 30, 60, 120]);
      // New badges are shown on the results screen itself, so only level-ups and shields get a toast.
      const msgs = [];
      if (r.leveledUp) msgs.push(`⬆️ Level up! ${$('lvl-name').textContent}`);
      if (r.earnedShield) msgs.push('🛡️ 7-day streak! You earned a streak shield');
      if (badges.length) setTimeout(() => sfx('badge'), 1500);
      msgs.forEach((m, i) => setTimeout(() => toast(m, 2600), 1500 + i * 2800));
    }
  }

  function renderHub() {
    stage('mood', 'lobby'); stage('lives', null); stage('hideCases');
    const st = state.stats, premium = isPremium(), trial = !premium && !state.trialUsed;
    const lock = premium ? '' : '<span class="lock">🔒</span>';
    screen.innerHTML = `
      <section class="hub">
        <div class="eyebrow">TenFold Unlimited</div>
        <h2 class="hub-title">Keep playing.</h2>
        <p class="lede">${premium ? `${fmt(IDX.n)} questions across ${IDX.cats.length} topics. Pick a mode.`
          : `Unlimited is ${PRICE}. Your daily ten always stay free.${trial ? ' Try one Quick Ten on us.' : ''}`}</p>
        <div class="modes">
          <button class="mode" data-mode="quick"><span class="mode-ico">⚡</span><div><b>Quick Ten ${trial ? '<span class="free">Free try</span>' : lock}</b>
            <span>Ten fresh questions, easy to hard, with the final wager.</span>${st.bestQuick ? `<em>Best ${fmt(st.bestQuick)}</em>` : ''}</div></button>
          <button class="mode" data-mode="survival"><span class="mode-ico">❤️</span><div><b>Survival ${premium ? '' : state.freeSurvivalDay !== today ? '<span class="free">Free today</span>' : lock}</b>
            <span>Three lives at the table. It gets harder the longer you last.${premium ? '' : ` Survive ${FREE_DAY_TARGET} to win a free day of Unlimited.`}</span>${st.bestSurvival ? `<em>Record ${st.bestSurvival} right</em>` : ''}</div></button>
          <button class="mode" data-mode="category"><span class="mode-ico">🎯</span><div><b>Pick a topic ${lock}</b>
            <span>Ten questions from one of ${IDX.cats.length} categories.</span></div></button>
        </div>
        ${premium ? '' : `<button class="go" id="btn-unlock">Unlock Unlimited · ${PRICE}</button>`}
        <button class="ghost" id="btn-today">Back to today</button>
      </section>`;
    screen.querySelector('.modes').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      if (b.dataset.mode === 'category') return isPremium() ? go('cats') : openPaywall();
      startExtra(b.dataset.mode);
    });
    if (!premium) $('btn-unlock').addEventListener('click', openPaywall);
    $('btn-today').addEventListener('click', () => go('run', state.run));
  }

  function renderCats() {
    const order = IDX.cats.map((c, i) => i).sort((a, b) => IDX.cats[a].localeCompare(IDX.cats[b]));
    screen.innerHTML = `
      <section class="hub">
        <div class="eyebrow">Pick a topic</div>
        <h2 class="hub-title">What do you know best?</h2>
        <div class="cat-grid">${order.map((i) => `<button class="cat-btn" data-cat="${i}"><b>${esc(IDX.cats[i])}</b><span>${fmt(CAT_COUNTS[i])} questions</span></button>`).join('')}</div>
        <button class="ghost" id="btn-back">Back</button>
      </section>`;
    screen.querySelector('.cat-grid').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (b) startExtra('category', +b.dataset.cat);
    });
    $('btn-back').addEventListener('click', () => go('hub'));
  }

  async function startExtra(mode, cat) {
    const premium = isPremium();
    const freeSurvival = !premium && mode === 'survival' && state.freeSurvivalDay !== today;
    const trial = (!premium && !state.trialUsed && mode === 'quick') || freeSurvival;
    if (!premium && !trial) return openPaywall();
    if (!BANK) {
      toast('Loading questions…', 1200);
      try { await loadBank(); } catch { toast("Couldn't load the questions. Check your connection and try again.", 3000); return; }
    }
    if (freeSurvival) { state.freeSurvivalDay = today; toast(`❤️ Your free Survival game today. Survive ${FREE_DAY_TARGET} for a free day of Unlimited!`, 3000); }
    else if (trial) { state.trialUsed = true; toast('⚡ Your free Unlimited round. Enjoy!', 2200); }
    const extra = { trial };
    let ids = [];
    if (mode === 'quick') ids = quickIds();
    else if (mode === 'category') { ids = categoryIds(cat); extra.cat = cat; extra.catName = IDX.cats[cat]; }
    state.extra = newRun(mode, ids, extra);
    view = 'run';
    run = state.extra;
    sfx('tick');
    renderHeader();
    beginQuestion();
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
    const r = run, correct = r.answers.filter((a) => a.ok).length;
    const grid = r.answers.map((a) => (a.ok ? (a.left >= TIME / 2 ? '⚡' : '🟩') : a.k === -1 ? '⬛' : '🟥')).join('');
    let head;
    if (r.mode === 'daily') head = `TenFold #${today + 1}: ${fmt(r.score)} pts (${correct}/10)`;
    else if (r.mode === 'survival') head = `TenFold Survival: ${correct} right, ${fmt(r.score)} pts`;
    else if (r.mode === 'category') head = `TenFold ${r.catName}: ${correct}/${r.ids.length}, ${fmt(r.score)} pts`;
    else head = `TenFold Quick Ten: ${fmt(r.score)} pts (${correct}/10)`;
    const extra = [r.mode === 'daily' && state.stats.cur > 1 ? `🔥${state.stats.cur}` : '', r.bestCombo >= 3 ? `combo ${r.bestCombo}` : ''].filter(Boolean).join(' · ');
    return `${head}\n${grid}${extra ? '\n' + extra : ''}${SHARE_URL ? '\n' + SHARE_URL : ''}`;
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
    if (dayIndex() !== today && !(view === 'run' && run.status === 'playing')) { location.reload(); return; }
    const el = $('countdown');
    if (!el) return;
    const now = new Date(), next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((next - now) / 1000)), p = (n) => String(n).padStart(2, '0');
    el.textContent = `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  }

  // ---------- Reporting questions ----------
  function report(text, answerGiven, btn) {
    const h = textHash(text);
    if (!state.flagged.some((f) => f.h === h)) state.flagged.push({ h, q: text, a: answerGiven });
    save();
    btn.disabled = true;
    btn.textContent = 'Reported';
    toast("Thanks. You won't see that question again.");
    renderReports();
  }
  function renderReports() {
    const n = state.flagged.length;
    $('report-count').textContent = n ? `${n} question${n === 1 ? '' : 's'} hidden on this device` : 'None yet';
    $('btn-copy-reports').hidden = !n;
  }
  async function copyReports() {
    const text = state.flagged.map((f, i) => `${i + 1}. ${f.q} (answer given: ${f.a})`).join('\n');
    try { await navigator.clipboard.writeText(text); toast('Copied the reported questions'); }
    catch { toast('Could not copy on this device'); }
  }

  // ---------- Online: sign-in, server calls, the online daily ----------
  const online = { sb: null, ready: null, me: null };
  class AppError extends Error {}

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = resolve;
      el.onerror = () => reject(new Error('Could not load ' + src));
      document.head.appendChild(el);
    });
  }
  // Connect and sign in (anonymously: no email or password, just this device).
  function initOnline() {
    if (!ONLINE) return Promise.reject(new Error('offline'));
    if (!online.ready) {
      online.ready = (async () => {
        if (!window.supabase) await withTimeout(loadScript(CFG.supabaseJs), 12000);
        online.sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
          auth: { persistSession: true, autoRefreshToken: true, storageKey: 'tenfold-auth' },
        });
        const { data } = await withTimeout(online.sb.auth.getSession(), 10000);
        if (!data.session) {
          const { error } = await withTimeout(online.sb.auth.signInAnonymously(), 12000);
          if (error) throw error;
        }
        online.me = await call('get_me');
        await refreshAccount();
        if (account && online.me && online.me.progress) mergeProgress(online.me.progress);
        renderNameSetting();
        return true;
      })().catch((e) => { online.ready = null; throw e; });
    }
    return online.ready;
  }
  // Call a database function. Network failures are retried; errors from the server itself are not.
  // A request that takes too long counts as a dropped connection, so the screen never freezes.
  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error('Connection timed out')), ms))]);
  }
  async function call(fn, args = {}) {
    let last;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const { data, error } = await withTimeout(online.sb.rpc(fn, args), 12000);
        if (!error) return data;
        if (/^(PGRST\d+|[0-9A-Z]{5})$/.test(error.code || '')) throw new AppError(error.message);
        last = error;
      } catch (e) {
        if (e instanceof AppError) throw e;
        last = e;
      }
      await new Promise((res) => setTimeout(res, 600 * (attempt + 1)));
    }
    throw new Error((last && last.message) || 'Network error');
  }

  async function startDaily() {
    sfx('tick');
    if (ONLINE && !run.offline) {
      const btn = $('btn-start');
      if (btn) { btn.disabled = true; btn.textContent = 'Connecting…'; }
      try {
        await initOnline();
        if (!online.me && !(await askName())) { render(); return; }
        const s = await call('daily_state', { p_day: today });
        run.online = true;
        run.status = 'playing';
        applyState(s);
      } catch (e) {
        connectError = e instanceof AppError ? e.message : null;
        go('connect');
      }
      return;
    }
    await playOffline();
  }
  async function playOffline() {
    const btn = $('btn-start') || $('btn-offline');
    if (!BANK && btn) { btn.disabled = true; btn.textContent = 'Loading questions…'; }
    try { await loadBank(); } catch {
      if (btn) { btn.disabled = false; btn.textContent = 'Try again'; }
      toast("Couldn't load the questions. Check your connection and try again.", 3000);
      return;
    }
    run = state.run;
    view = 'run';
    run.status = 'playing';
    beginQuestion();
  }

  // Copy the server's view of the run into the local run (score, answers, questions seen).
  function mirrorState(s) {
    const r = state.run;
    r.online = true;
    r.score = s.score;
    r.combo = s.combo;
    r.bestCombo = s.best_combo;
    r.wager = s.wager;
    r.life = { fifty: s.lifelines.fifty, freeze: s.lifelines.freeze, double: s.lifelines.double };
    r.history = s.history;
    r.answers = s.history.map((h) => ({ id: null, text: h.question, k: h.k, ok: h.ok, left: h.left, pts: h.pts }));
    r.i = s.slot;
    r.serverQ = s.question;
  }
  // Mirror the state and draw it: the next question, the wager, or the results.
  function applyState(s) {
    const r = state.run;
    mirrorState(s);
    view = 'run';
    run = r;
    if (s.status === 'done') {
      const fresh = r.status !== 'done';
      if (fresh) finishRun();
      save();
      return renderDone(fresh);
    }
    r.status = 'playing';
    if (s.status === 'wager') {
      r.phase = 'wager';
    } else {
      const q = s.question;
      r.phase = 'q';
      r.cur = {
        startedAt: Date.now() - (TIME - q.time_left) * 1000,
        frozenLeft: q.frozen ? q.time_left : null,
        removed: q.removed || [],
        doubled: !!q.doubled,
      };
    }
    lastTickSec = null;
    save();
    render();
  }

  let connectError = null;
  function onlineError(e) {
    locked = false;
    connectError = e instanceof AppError ? e.message : null;
    go('connect');
  }
  function renderConnect() {
    const started = run.online && run.status === 'playing';
    screen.innerHTML = `
      <section class="hub">
        <div class="eyebrow">${started ? 'Connection lost' : "Can't reach the leaderboard"}</div>
        <h2 class="hub-title">${started ? 'Hang on.' : 'No connection.'}</h2>
        <p class="lede">${connectError ? esc(connectError) + '. ' : ''}${started
          ? "Your round is saved on the server. When you're back online, carry on where you left off. Any time you were away still counts."
          : "Today's ten need a connection to go on the leaderboard. You can try again, or play offline without a ranking."}</p>
        <button class="go" id="btn-retry">Try again</button>
        ${started ? '' : '<button class="ghost" id="btn-offline">Play offline (not ranked)</button>'}
      </section>`;
    $('btn-retry').addEventListener('click', async () => {
      $('btn-retry').disabled = true;
      $('btn-retry').textContent = 'Connecting…';
      try {
        await initOnline();
        if (!online.me && !(await askName())) { go('run', state.run); return; }
        const s = await call('daily_state', { p_day: today });
        state.run.online = true;
        applyState(s);
      } catch (e) {
        connectError = e instanceof AppError ? e.message : null;
        renderConnect();
        toast('Still no connection');
      }
    });
    if (!started) $('btn-offline').addEventListener('click', () => {
      state.run.offline = true;
      playOffline();
    });
  }

  // Daily tiers by percentile, so a solid mid-table finish still feels like progress.
  const TIERS = [[0.01, '💎', 'Diamond'], [0.05, '🔷', 'Platinum'], [0.15, '🥇', 'Gold'], [0.40, '🥈', 'Silver'], [1, '🥉', 'Bronze']];
  function tierBadge(rank, total) {
    if (!total) return '';
    const share = (rank - 1) / total; // share of players ahead of you: #1 is always Diamond
    const [, icon, name] = TIERS.find(([cut]) => share <= cut) || TIERS[TIERS.length - 1];
    return `<div class="tier-badge tier-${name.toLowerCase()}"><span>${icon}</span><b>${name} tier</b><small>today</small></div>`;
  }
  async function loadLiveCount() {
    try {
      await initOnline();
      const n = await call('daily_player_count', { p_day: today });
      const el = $('live-count');
      if (!el || !n) return;
      el.innerHTML = `<i></i>${fmt(n)} ${n === 1 ? 'player has' : 'players have'} played today`;
      el.hidden = false;
    } catch { /* the counter is a nice-to-have */ }
  }
  // After the daily: how many players got each question right.
  async function loadAnswerStats() {
    try {
      await initOnline();
      const stats = await call('daily_answer_stats', { p_day: today });
      if (!Array.isArray(stats) || !stats.length) return;
      for (const s of stats) {
        const li = screen.querySelector(`.review li[data-slot="${s.slot}"]`);
        if (!li || li.querySelector('.pct')) continue;
        const bar = document.createElement('span');
        bar.className = 'pct';
        bar.innerHTML = `<i style="width:${s.pct}%"></i><em>${s.pct}% of players got this right</em>`;
        li.insertBefore(bar, li.querySelector('.report'));
      }
      const hardest = stats.reduce((a, b) => (b.pct < a.pct ? b : a));
      const sum = screen.querySelector('.review summary');
      if (sum && stats[0].players >= 3 && !sum.dataset.hard) {
        sum.dataset.hard = '1';
        sum.insertAdjacentHTML('beforeend', `<small> · hardest: Q${hardest.slot + 1} (${hardest.pct}% right)</small>`);
      }
    } catch { /* optional extra */ }
  }

  async function loadRankCard() {
    try {
      await initOnline();
      const d = await call('leaderboard', { p_period: 'day', p_day: today, p_limit: 3 });
      const el = $('rank-card');
      if (!el || !d.me) return;
      const pct = Math.max(1, Math.round((d.me.rank / d.total) * 100));
      el.innerHTML = `
        <div class="rank-big"><b>#${fmt(d.me.rank)}</b><span>of ${fmt(d.total)} ${d.total === 1 ? 'player' : 'players'} today${d.total >= 10 ? ` · top ${pct}%` : ''}</span></div>
        ${tierBadge(d.me.rank, d.total)}
        <ol class="podium">${d.rows.map((x) => `<li class="${x.me ? 'me' : ''}"><span>${MEDAL[x.rank - 1] || '#' + x.rank}</span><b>${esc(x.name)}</b><em>${fmt(x.value)}</em></li>`).join('')}</ol>
        <button class="ghost" id="btn-rank-more">See all rankings</button>
        ${account ? '' : '<button class="link-btn" id="btn-rank-save">💾 Save your streak: create a free account</button>'}`;
      $('btn-rank-more').addEventListener('click', () => go('board'));
      if (!account) $('btn-rank-save').addEventListener('click', () => openAccount('signup'));
    } catch {
      if ($('rank-card')) $('rank-card').innerHTML = '<span class="fine">Couldn\'t load the ranking. Check your connection.</span>';
    }
  }

  // ---------- Leaderboards ----------
  const MEDAL = ['🥇', '🥈', '🥉'];
  const BOARD_TABS = [['day', 'Today'], ['week', 'This week'], ['all', 'All time'], ['streak', 'Streaks']];
  let boardTab = 'day';
  function renderBoard() {
    stage('mood', 'lobby'); stage('lives', null);
    screen.innerHTML = `
      <section class="hub board">
        <div class="eyebrow">Leaderboards · Day #${today + 1}</div>
        <h2 class="hub-title">Who's on top?</h2>
        <div class="tabs" role="tablist">${BOARD_TABS.map(([k, label]) =>
          `<button role="tab" aria-selected="${k === boardTab}" class="tab ${k === boardTab ? 'on' : ''}" data-tab="${k}">${label}</button>`).join('')}</div>
        <div class="board-body" id="board-body">${ONLINE
          ? '<p class="fine">Loading the rankings…</p>'
          : '<p class="lede">Online rankings start when TenFold goes live on the web. In this preview, your scores stay on your device.</p>'}</div>
        <button class="ghost" id="btn-back">Back</button>
      </section>`;
    screen.querySelector('.tabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (b && b.dataset.tab !== boardTab) { boardTab = b.dataset.tab; renderBoard(); }
    });
    $('btn-back').addEventListener('click', () => go('run', run.mode === 'daily' ? state.run : run));
    if (ONLINE) loadBoard(boardTab);
  }
  async function loadBoard(tab) {
    const body = () => $('board-body');
    try {
      await initOnline();
      const d = await call('leaderboard', { p_period: tab, p_day: today, p_limit: 100 });
      if (!body() || tab !== boardTab) return;
      const unit = (x) => tab === 'streak' ? `${x.value} ${x.value === 1 ? 'day' : 'days'}` : fmt(x.value);
      const sub = (x) => tab === 'day' ? `${x.games}/10 right` : tab === 'streak' ? '' : `${x.games} ${x.games === 1 ? 'day' : 'days'} played`;
      if (!d.rows.length) {
        body().innerHTML = `<p class="lede">${tab === 'day' ? "Nobody has finished today's ten yet. Be the first on the board!" : 'No rankings yet. Play the daily ten to get on the board.'}</p>`;
        return;
      }
      const meIn = d.rows.some((x) => x.me);
      body().innerHTML = `
        <p class="fine">${fmt(d.total)} ${d.total === 1 ? 'player' : 'players'} ranked${tab === 'week' ? ' · last 7 days' : tab === 'streak' ? ' · days in a row' : ''}</p>
        <ol class="board-list">${d.rows.map((x) => `
          <li class="${x.me ? 'me' : ''} ${x.rank <= 3 ? 'top' : ''}">
            <span class="br">${MEDAL[x.rank - 1] || x.rank}</span>
            <span class="bn"><b>${esc(x.name)}${x.me ? ' (you)' : ''}</b>${sub(x) ? `<small>${sub(x)}</small>` : ''}</span>
            <span class="bv">${unit(x)}</span>
          </li>`).join('')}</ol>
        ${d.me && !meIn ? `<div class="board-me"><span class="br">${fmt(d.me.rank)}</span><span class="bn"><b>${esc(d.me.name)} (you)</b></span><span class="bv">${unit(d.me)}</span></div>` : ''}
        ${!d.me ? `<p class="fine">${online.me ? "You're not on this board yet." : 'Play the daily ten to get on the board.'}</p>` : ''}`;
    } catch {
      if (body()) body().innerHTML = '<p class="lede">Couldn\'t load the rankings. Check your connection and try again.</p>';
    }
  }

  // ---------- Accounts (email and password) ----------
  // Players start as anonymous guests. Creating an account adds an email and password to the same
  // guest account, so their name and scores stay. Progress kept on the device (streak, level,
  // badges, bests, Unlimited) is saved to the server and merged back in when they sign in elsewhere.
  let account = null; // { email } once signed in with an account
  async function refreshAccount() {
    try {
      const { data } = await online.sb.auth.getUser();
      const u = data && data.user;
      account = u && !u.is_anonymous && u.email ? { email: u.email } : null;
    } catch { account = null; }
    renderAccount();
  }
  function renderAccount() {
    $('account-row').hidden = !ONLINE;
    $('account-status').textContent = account
      ? `Signed in as ${account.email}`
      : 'Create an account to keep your name, streak and scores on any device.';
    $('btn-account').textContent = account ? 'Sign out' : 'Sign up';
  }
  const progressSnapshot = () => ({ stats: state.stats, badges: state.badges, premium: state.premium });
  let syncTimer = null;
  function syncProgress() {
    if (!ONLINE || !online.sb || !online.me) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => { call('save_progress', { p_progress: progressSnapshot() }).catch(() => {}); }, 800);
  }
  // Combine saved progress with this device's: highest numbers win, badges add up, the latest streak counts.
  function mergeProgress(p) {
    if (!p || typeof p !== 'object') return;
    const st = state.stats, ps = p.stats || {};
    for (const k of ['played', 'total', 'best', 'max', 'xp', 'rounds', 'bestQuick', 'bestSurvival', 'answered', 'right', 'flagsRight', 'shields']) {
      if (typeof ps[k] === 'number') st[k] = Math.max(st[k] || 0, ps[k]);
    }
    if (ps.lastPlayedDay != null && (st.lastPlayedDay == null || ps.lastPlayedDay > st.lastPlayedDay
        || (ps.lastPlayedDay === st.lastPlayedDay && (ps.cur || 0) > (st.cur || 0)))) {
      st.lastPlayedDay = ps.lastPlayedDay;
      st.cur = ps.cur || 0;
    }
    if (Array.isArray(ps.history)) {
      const byDay = new Map(st.history.map((h) => [h.day, h]));
      for (const h of ps.history) if (h && (!byDay.has(h.day) || h.score > byDay.get(h.day).score)) byDay.set(h.day, h);
      st.history = [...byDay.values()].sort((a, b) => a.day - b.day).slice(-60);
    }
    if (p.badges && typeof p.badges === 'object') for (const [k, v] of Object.entries(p.badges)) if (!state.badges[k]) state.badges[k] = v;
    if (p.premium && (!state.premium || (p.premium.role === 'owner' && state.premium.role !== 'owner'))) state.premium = p.premium;
    save();
    renderPremium();
    renderHeader();
  }

  let acctMode = 'signup';
  function openAccount(mode) {
    acctMode = mode;
    hideModals();
    $('acct-error').textContent = '';
    renderAcctMode();
    $('modal-account').hidden = false;
  }
  function renderAcctMode() {
    const up = acctMode === 'signup';
    document.querySelectorAll('[data-acct]').forEach((b) => {
      b.classList.toggle('on', b.dataset.acct === acctMode);
      b.setAttribute('aria-selected', b.dataset.acct === acctMode);
    });
    $('acct-submit').textContent = up ? 'Create account' : 'Sign in';
    $('acct-pass').setAttribute('autocomplete', up ? 'new-password' : 'current-password');
    $('acct-help').textContent = up
      ? 'Keep your name, streak, badges and scores on any device. Everything you have now comes with you.'
      : 'Sign in to bring your name and progress to this device.';
  }
  function authMessage(err) {
    const m = (err && (err.message || err.msg)) || '';
    if (/already (been )?registered|already exists|email_exists/i.test(m)) return 'That email already has an account. Tap "Sign in" instead.';
    if (/invalid login|invalid_grant|invalid_credentials/i.test(m)) return 'Wrong email or password.';
    if (/password/i.test(m) && /(6|short|weak|characters)/i.test(m)) return 'Use a password with at least 6 characters.';
    if (/email/i.test(m) && /(invalid|valid|format)/i.test(m)) return 'Check the email address.';
    if (/rate|too many|security purposes/i.test(m)) return 'Too many tries. Wait a minute and try again.';
    if (/confirm/i.test(m)) return m;
    return m || "Couldn't connect. Check your connection and try again.";
  }
  async function submitAccount(e) {
    e.preventDefault();
    const email = $('acct-email').value.trim(), password = $('acct-pass').value;
    const btn = $('acct-submit');
    btn.disabled = true;
    $('acct-error').textContent = '';
    try {
      await initOnline();
      const auth = online.sb.auth;
      if (acctMode === 'signup') {
        if (!online.me) {
          // A leaderboard name comes first, so the account has somewhere to keep progress.
          $('modal-account').hidden = true;
          const named = await askName();
          $('modal-account').hidden = false;
          if (!named) return;
        }
        let r = await auth.updateUser({ email });
        if (r.error) throw r.error;
        r = await auth.updateUser({ password });
        if (r.error) throw r.error;
        await refreshAccount();
        if (!account) throw new Error('The account needs email confirmation. In Supabase, switch "Confirm email" off.');
        call('save_progress', { p_progress: progressSnapshot() }).catch(() => {});
        toast('Account created. Your progress is saved.', 2600);
      } else {
        const { error } = await auth.signInWithPassword({ email, password });
        if (error) throw error;
        online.me = await call('get_me');
        await refreshAccount();
        if (online.me && online.me.progress) mergeProgress(online.me.progress);
        if (online.me) call('save_progress', { p_progress: progressSnapshot() }).catch(() => {});
        renderNameSetting();
        toast(online.me ? `Welcome back, ${online.me.name}!` : 'Signed in', 2600);
      }
      $('modal-account').hidden = true;
      $('acct-pass').value = '';
      if (!(view === 'run' && run.status === 'playing')) render();
    } catch (err) {
      $('acct-error').textContent = authMessage(err);
    } finally {
      btn.disabled = false;
    }
  }
  async function signOut() {
    try { await initOnline(); await online.sb.auth.signOut(); } catch { /* signed out locally anyway */ }
    try { localStorage.removeItem('tenfold-auth'); } catch { /* ignore */ }
    online.ready = null;
    online.me = null;
    account = null;
    renderNameSetting();
    renderAccount();
    toast('Signed out');
    initOnline().catch(() => {});
  }

  // ---------- Leaderboard name ----------
  let nameResolve = null;
  function askName() {
    $('name-input').value = online.me ? online.me.name : '';
    $('name-error').textContent = '';
    $('modal-name').hidden = false;
    setTimeout(() => $('name-input').focus(), 50);
    return new Promise((resolve) => { nameResolve = resolve; });
  }
  function closeName(saved) {
    $('modal-name').hidden = true;
    if (nameResolve) { nameResolve(saved); nameResolve = null; }
  }
  async function saveName(e) {
    e.preventDefault();
    const btn = $('name-save');
    btn.disabled = true;
    $('name-error').textContent = '';
    try {
      await initOnline();
      online.me = await call('set_player_name', { p_name: $('name-input').value });
      renderNameSetting();
      toast(`You're on the board as ${online.me.name}`);
      syncProgress();
      closeName(true);
    } catch (err) {
      $('name-error').textContent = err instanceof AppError ? err.message : "Couldn't save. Check your connection.";
    } finally {
      btn.disabled = false;
    }
  }
  function renderNameSetting() {
    $('name-row').hidden = !ONLINE;
    $('name-current').textContent = online.me ? online.me.name : 'Not set yet';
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
    const acc = st.answered ? Math.round((st.right / st.answered) * 100) : 0;
    $('u-stats').innerHTML = `
      <div><b>${fmt(st.answered)}</b><span>Answered</span></div>
      <div><b>${acc}%</b><span>Accuracy</span></div>
      <div><b>${fmt(st.bestQuick)}</b><span>Quick Ten best</span></div>
      <div><b>${st.bestSurvival}</b><span>Survival record</span></div>`;
    const got = Object.keys(state.badges).length;
    $('badge-count').textContent = `${got} of ${BADGES.length}`;
    $('badge-grid').innerHTML = BADGES.map(([id, icon, name, desc]) => {
      const on = !!state.badges[id];
      return `<div class="bdg ${on ? 'on' : ''}" title="${esc(desc)}"><span>${on ? icon : '🔒'}</span><b>${esc(name)}</b><small>${esc(desc)}</small></div>`;
    }).join('');
    $('modal-stats').hidden = false;
  }
  function hideModals() { document.querySelectorAll('.modal').forEach((m) => (m.hidden = true)); }

  function applySettings() {
    document.documentElement.classList.toggle('light', state.settings.light);
    $('set-sound').checked = state.settings.sound;
    $('set-haptics').checked = state.settings.haptics;
    $('set-light').checked = state.settings.light;
    $('set-music').checked = state.settings.music;
    $('set-voice').checked = state.settings.voice;
  }

  // ---------- Unlimited: paywall and unlock codes ----------
  function openPaywall() {
    $('pay-price').textContent = PRICE;
    $('pay-count').textContent = fmt(IDX.n);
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
    syncProgress();
    sfx('badge');
    if (view !== 'run' || run.status !== 'playing') render();
    return true;
  }
  function renderPremium() {
    const p = state.premium;
    const on = isPremium();
    const hrs = p && p.until ? Math.max(1, Math.round((p.until - Date.now()) / 3600000)) : 0;
    $('premium-status').textContent = !on ? `Free plan · Unlimited is ${PRICE}`
      : p.role === 'owner' ? '👑 Owner: Unlimited is on'
      : p.until ? `🎉 Free day of Unlimited: ${hrs} hour${hrs === 1 ? '' : 's'} left` : '∞ Unlimited is on';
    $('code-row').hidden = on && !p.until;
  }

  // ---------- Events ----------
  document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-close]')) {
      if (m.id === 'modal-name') closeName(false); else hideModals();
    }
  }));
  $('btn-stats').addEventListener('click', openStats);
  $('btn-rankings').addEventListener('click', () => { if (!(view === 'run' && run.status === 'playing')) go('board'); else toast('Finish this round first'); });
  $('btn-help').addEventListener('click', () => { hideModals(); $('modal-help').hidden = false; });
  $('name-form').addEventListener('submit', saveName);
  $('name-cancel').addEventListener('click', () => closeName(false));
  $('btn-account').addEventListener('click', () => (account ? signOut() : openAccount('signup')));
  document.querySelector('.acct-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-acct]');
    if (b) { acctMode = b.dataset.acct; $('acct-error').textContent = ''; renderAcctMode(); }
  });
  $('acct-form').addEventListener('submit', submitAccount);
  $('btn-name-change').addEventListener('click', async () => { hideModals(); try { await initOnline(); } catch { /* askName shows errors */ } askName(); });
  $('btn-settings').addEventListener('click', () => ($('modal-settings').hidden = false));
  $('set-music').addEventListener('change', (e) => {
    state.settings.music = e.target.checked; save();
    if (e.target.checked) Music.start(); else Music.stop();
  });
  $('set-voice').addEventListener('change', (e) => { state.settings.voice = e.target.checked; save(); if (!e.target.checked) Voice.stop(); });
  ['sound', 'haptics', 'light'].forEach((k) => $('set-' + k).addEventListener('change', (e) => {
    state.settings[k] = e.target.checked; save(); applySettings();
  }));
  $('btn-copy-reports').addEventListener('click', copyReports);
  if (PAYMENT_LINK) $('btn-subscribe').href = PAYMENT_LINK;
  $('btn-subscribe').addEventListener('click', subscribe);
  $('btn-have-code').addEventListener('click', () => { hideModals(); $('modal-settings').hidden = false; $('code-input').focus(); });
  $('code-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await redeem($('code-input').value)) $('code-input').value = '';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return hideModals();
    if (document.querySelector('.modal:not([hidden])') || e.ctrlKey || e.metaKey || view !== 'run') return;
    if (run.phase === 'q' && run.cur) {
      const k = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (k >= 0 && !run.cur.removed.includes(k)) answer(k);
    }
  });

  // ---------- Boot ----------
  applySettings();
  renderPremium();
  renderReports();
  // A link ending in #<code> unlocks Unlimited on this device, then the code is cleared from the address.
  // Also when the link is opened in a tab where the game is already running (only the #part changes).
  function redeemFromHash() {
    if (location.hash.length <= 1) return;
    const code = decodeURIComponent(location.hash.slice(1));
    if (!/^(OWNER|PLAY|FRIEND)-/i.test(code)) return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch { /* ignore */ }
    if (!isPremium() || (/^OWNER-/i.test(code) && state.premium.role !== 'owner')) redeem(code);
  }
  redeemFromHash();
  window.addEventListener('hashchange', redeemFromHash);
  renderNameSetting();
  renderAccount();
  // Pick an unfinished Unlimited round back up after a reload.
  const ex = state.extra;
  if (ex && ex.status === 'playing' && ex.day === today && (isPremium() || ex.trial) && state.run.status !== 'playing') run = ex;
  if (ONLINE && state.run.online && state.run.status === 'playing') {
    // An online daily in progress: the server has the clock, so ask it where we are.
    screen.innerHTML = '<section class="hub"><div class="eyebrow">Reconnecting</div><h2 class="hub-title">Back to your round…</h2></section>';
    initOnline().then(() => call('daily_state', { p_day: today })).then(applyState).catch(onlineError);
  } else {
    const needsBank = run !== state.run || (state.run.status !== 'intro' && !state.run.online);
    if (needsBank) loadBank().then(render).catch(() => { state.extra = null; run = state.run; render(); });
    else render();
    if (ONLINE) initOnline().catch(() => { /* retried when needed */ });
  }
  // Fetch the full bank quietly once the page is idle, so Unlimited starts instantly.
  setTimeout(() => loadBank().catch(() => {}), 2500);
  setInterval(tickCountdown, 1000);
  pendingToasts.forEach((m, i) => setTimeout(() => toast(m, 3000), 400 + i * 3200));
  let firstVisit = false;
  try { firstVisit = !localStorage.getItem('tenfold:seen'); localStorage.setItem('tenfold:seen', '1'); } catch { /* ignore */ }
  if (firstVisit && state.stats.played === 0 && run.status === 'intro') $('modal-help').hidden = false;

  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
