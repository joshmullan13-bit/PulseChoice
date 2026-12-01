(() => {
  'use strict';

  // ---------- Settings (edit config.js, not this file) ----------
  const CFG = Object.assign({
    supabaseUrl: '', supabaseAnonKey: '', paymentLink: '', portalLink: '', price: '£3.99', shareUrl: '',
    supabaseJs: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.0/dist/umd/supabase.js',
  }, window.TENFOLD_CONFIG || {});
  const PAYMENT_LINK = CFG.paymentLink;
  const PRICE = CFG.price;
  const SHARE_URL = CFG.shareUrl;
  const ONLINE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
  // SHA-256 hashes of unlock codes. Only the hashes live in the app, not the codes.
  const CODE_HASHES = {
    '4d6442488030c1af8092eb9aaf6b45792e78c22a40958b37919efb67463939c9': 'owner',
  };

  // ---------- Game constants ----------
  const QN = 10;
  const TIME = 20; // seconds per question
  const TYPE_TIME = 30; // Type It gives you longer
  const timeFor = (r) => (r && r.mode === 'typeit' ? TYPE_TIME : TIME);
  const LIVES = 3; // Survival mode
  const EPOCH = Date.UTC(2026, 10, 27); // day #1
  const KEY = 'tenfold:v1';
  const TIER_PTS = [100, 200, 300];
  const TIER_NAME = ['Easy', 'Medium', 'Hard'];
  const COMBO_MULT = [1, 1, 1.2, 1.5, 2, 2.5];
  const LEVELS = ['Rookie', 'Curious', 'Sharp', 'Clever', 'Brainy', 'Scholar', 'Sage', 'Mastermind', 'Oracle', 'Legend'];
  const RANKS = [[0, 'Warming up'], [1500, 'Getting sharp'], [3000, 'Quick thinker'], [4500, 'Brainiac'], [6000, 'Genius'], [8000, 'Legendary']];
  const MODE_LABEL = { typeit: 'Type It', quick: 'Quick Ten', category: 'Topic', survival: 'Survival', duel: 'Duel', advent: 'Advent', pub: 'Pub Quiz' };
  const VIEW_LABEL = { weekly: 'Weekly League', backs: 'Collection', owner: 'Your stats', board: 'Rankings', hub: 'Unlimited', cats: 'Unlimited', leagues: 'Leagues', league: 'League', leaguejoin: 'League', duels: 'Duels', duel: 'Duel', advent: 'Advent', pub: 'Pub Quiz', missions: 'Missions' };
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
    ['duelist', '⚔️', 'Duelist', 'Win 5 duels'],
    ['crown', '👑', 'League champion', 'Win a week in a friend league'],
    ['pubquiz', '🍺', 'Pub regular', 'Play a Friday Pub Quiz Night'],
    ['advent', '🎄', 'Advent complete', 'Open all 24 advent doors'],
    ['missions', '🎯', 'Mission control', 'Finish all three daily missions'],
  ];

  const $ = (id) => document.getElementById(id);
  const icon = (name, cls) => (window.TF_ICON ? window.TF_ICON(name, cls) : '');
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
  // Event rounds (the advent quiz) carry their own question rows in run.qs, with the topic name in place of an index.
  function makeQ(id, seed, row) {
    const r = row || ROWS[id];
    const options = shuffled(r.slice(4, 8), seed);
    return { id, cat: typeof r[0] === 'string' ? r[0] : IDX.cats[r[0]], tier: r[1], text: r[3], options, correct: options.indexOf(r[4]), custom: !!row };
  }
  const qAt = (r, k) => makeQ(r.ids[k], r.seed + k * 7919, r.qs ? r.qs[k] : null);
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
    settings: { sound: true, haptics: true, light: false, music: true, voice: true, cinema: true, stats: true },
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
  // Twist rounds (emoji riddles, odd one out...) replace three of the daily ten's questions (twists.js).
  const TW = window.TF_TWISTS || { twistFor: () => null, goldenSlot: () => -1 };
  function dailyTwists(day) {
    const qs = Array.from({ length: QN }, (_, k) => TW.twistFor(day, k));
    return qs.some(Boolean) ? qs : null;
  }
  const dailyRun = () => Object.assign(newRun('daily', IDX.daily[today % IDX.daily.length].slice()), { status: 'intro', qs: dailyTwists(today) });
  if (!state.run || state.run.day !== today || !state.run.ids) state.run = dailyRun();
  // Unlimited: a paid unlock (the server's word, kept here for offline play), the owner code,
  // or a 24-hour free day won at the Survival table.
  const paidUp = () => !!state.paid && (!state.paid.until || state.paid.until + 864e5 > Date.now());
  const isPremium = () => paidUp() || (!!state.premium && (!state.premium.until || state.premium.until > Date.now()));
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
    let ctx = null, out = null, filt = null, noise = null, timer = null, next = 0, step = 0, playing = false, energy = 0.4, festive = false;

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
      if (festive) {
        // Sleigh bells on the off-beats and a glockenspiel line on top.
        if (i % 2 === 1) { hiss(t, 'bandpass', 7200, 0.07, 0.07); synth(t, 108 + (i % 4), 'triangle', 0.012, 0.05, out, [0]); }
        if (i % 4 === 0) synth(t, chord[(i / 4) % 3] + 36, 'sine', 0.05, 0.4, out, [0, 1200]);
      }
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
      set festive(v) { festive = !!v; },
    };
  })();
  // ---------- Studio sound: crowd, stings, drumroll and heartbeat, all synthesised (no audio files) ----------
  const Studio = (() => {
    let noiseBuf = null;
    const ctx = () => {
      if (!state.settings.sound || document.hidden) return null;
      try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; }
    };
    const noise = (c) => {
      if (!noiseBuf) {
        noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      return noiseBuf;
    };
    const bus = (c, vol) => { const g = c.createGain(); g.gain.value = vol; g.connect(c.destination); return g; };
    function env(g, t, peak, a, len) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    }
    function hit(c, dest, t, type, freq, q, len, peak) {
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise(c); f.type = type; f.frequency.value = freq; f.Q.value = q;
      env(g, t, peak, 0.004, len);
      s.connect(f).connect(g).connect(dest);
      s.start(t, Math.random() * 1.5); s.stop(t + len + 0.03);
    }
    function tone(c, dest, t, freq, type, len, peak, glideTo, filt) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + len * 0.9);
      env(g, t, peak, Math.min(0.04, len / 4), len);
      if (filt) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filt; o.connect(f).connect(g); } else o.connect(g);
      g.connect(dest); o.start(t); o.stop(t + len + 0.05);
    }
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    // A studio audience clapping: hundreds of tiny hand-claps over a soft bed of noise.
    function applause(secs = 2, level = 1) {
      const c = ctx(); if (!c) return;
      const dest = bus(c, 0.45 * level), t0 = c.currentTime + 0.02;
      const n = Math.floor(secs * 80 * level + 25);
      for (let i = 0; i < n; i++) {
        const t = t0 + Math.pow(Math.random(), 1.4) * secs; // more claps early, then it dies away
        hit(c, dest, t, 'bandpass', 900 + Math.random() * 2400, 1.4, 0.025 + Math.random() * 0.035, 0.18 + Math.random() * 0.3);
      }
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      s.buffer = noise(c); s.loop = true; f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.5;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.05 * level, t0 + 0.12);
      g.gain.setValueAtTime(0.05 * level, t0 + secs * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + secs);
      s.connect(f).connect(g).connect(dest); s.start(t0); s.stop(t0 + secs + 0.1);
    }
    // A cheer: applause plus rising "whoo"s.
    function cheer(secs = 2) {
      applause(secs, 1.25);
      const c = ctx(); if (!c) return;
      const dest = bus(c, 0.5), t0 = c.currentTime;
      for (let v = 0; v < 7; v++) {
        const t = t0 + Math.random() * 0.6, f0 = 330 + Math.random() * 220;
        const o = c.createOscillator(), vib = c.createOscillator(), vg = c.createGain(), bp = c.createBiquadFilter(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.7, t + 0.35); o.frequency.exponentialRampToValueAtTime(f0 * 1.3, t + 0.9);
        vib.frequency.value = 5 + Math.random() * 2; vg.gain.value = 9; vib.connect(vg).connect(o.frequency);
        bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 3;
        env(g, t, 0.02, 0.08, 1.0);
        o.connect(bp).connect(g).connect(dest); o.start(t); vib.start(t); o.stop(t + 1.1); vib.stop(t + 1.1);
      }
    }
    // The audience's sympathetic "aww".
    function aww() {
      const c = ctx(); if (!c) return;
      const dest = bus(c, 0.5), t0 = c.currentTime;
      for (let v = 0; v < 8; v++) {
        const f0 = 300 + Math.random() * 120;
        tone(c, dest, t0 + Math.random() * 0.12, f0, 'sawtooth', 1.1 + Math.random() * 0.3, 0.012, f0 * 0.62, 900);
      }
      hit(c, dest, t0, 'lowpass', 700, 0.7, 1.1, 0.05);
    }
    // Short musical stings.
    function sting(kind) {
      const c = ctx(); if (!c) return;
      const dest = bus(c, 0.32), t = c.currentTime + 0.01;
      const brass = (m, at, len, peak = 0.16) => { tone(c, dest, t + at, hz(m), 'sawtooth', len, peak, null, 2400); tone(c, dest, t + at, hz(m) * 1.003, 'sawtooth', len, peak * 0.6, null, 1800); };
      const bell = (m, at, len = 1.2) => tone(c, dest, t + at, hz(m), 'sine', len, 0.12);
      if (kind === 'right') { [72, 76, 79].forEach((m, i) => brass(m, i * 0.07, 0.28)); brass(84, 0.21, 0.6); bell(96, 0.21); }
      else if (kind === 'wrong') { brass(62, 0, 0.35, 0.12); tone(c, dest, t + 0.3, hz(57), 'sawtooth', 0.7, 0.12, hz(52), 900); }
      else if (kind === 'golden') { [79, 83, 86, 91].forEach((m, i) => { bell(m + 12, i * 0.08, 1.4); brass(m, i * 0.08, 0.5, 0.08); }); }
      else if (kind === 'fanfare') { [67, 72, 76, 79, 76, 79, 84].forEach((m, i) => brass(m, i * 0.12, i === 6 ? 1.2 : 0.22)); [84, 88, 91].forEach((m) => bell(m + 12, 0.75, 1.6)); }
      else if (kind === 'cases') { [60, 64, 67, 72].forEach((m, i) => brass(m, i * 0.1, 0.5, 0.1)); }
      if (kind === 'right' || kind === 'golden' || kind === 'fanfare') hit(c, dest, t + (kind === 'fanfare' ? 0.72 : 0.2), 'highpass', 6000, 0.5, 1.2, 0.16); // cymbal
    }
    // A snare drumroll that builds while you wait for the reveal.
    function drumroll(ms) {
      const c = ctx(); if (!c) return;
      const dest = bus(c, 0.5), t0 = c.currentTime, secs = ms / 1000;
      for (let k = 0, t = 0; t < secs; k++, t += 1 / 26) hit(c, dest, t0 + t, 'highpass', 1800, 0.6, 0.05, 0.08 + 0.3 * (t / secs));
    }
    function heartbeat() {
      const c = ctx(); if (!c) return;
      const dest = bus(c, 0.7), t = c.currentTime;
      tone(c, dest, t, 62, 'sine', 0.16, 0.5, 45); tone(c, dest, t + 0.2, 58, 'sine', 0.18, 0.4, 42);
    }
    return { applause, cheer, aww, sting, drumroll, heartbeat };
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
    applyBack();
    document.body.classList.add('stage-on');
    stage('season', isXmas() ? 'xmas' : null);
    stage('quality', state.settings.cinema ? 'high' : 'low');
    if (cineShown) stage('swoop');
    stage('onPick', (i) => pickCase(i));
    stage('onCard', (i) => onCardTap(i));
    syncStage();
    if (view === 'run' && run.status === 'intro') hostGreet();
  });
  // The host's voice: recorded clips (voice/<host>/<key>-<n>.mp3, made from host-lines.js) played through
  // Web Audio. Michael hosts all year, Santa all December; each moment has many takes.
  const HOST_VOICES = window.HOST_VOICES || { michael: {} };
  const hostName = () => (HOST_VOICES.santa && isXmas() ? 'santa' : 'michael');
  const takesFor = (key) => (HOST_VOICES[hostName()] || {})[key] || [];
  const HOST = new Proxy({}, { get: (_, key) => (typeof key === 'string' && takesFor(key).length ? takesFor(key)[0] : undefined) });
  // Pick a take, avoiding the ones used most recently for that moment (remembered across visits).
  const recentTakes = (() => { try { return JSON.parse(localStorage.getItem('tf:takes') || '{}'); } catch { return {}; } })();
  const nextTake = {};
  function chooseTake(key) {
    const host = hostName(), takes = takesFor(key), slot = `${host}:${key}`;
    if (!takes.length) return null;
    if (nextTake[slot] != null) { const n = nextTake[slot]; delete nextTake[slot]; return n; }
    const recent = recentTakes[slot] || [];
    const fresh = takes.map((_, i) => i).filter((i) => !recent.includes(i));
    const pool = fresh.length ? fresh : takes.map((_, i) => i);
    const n = pool[Math.floor(Math.random() * pool.length)];
    recentTakes[slot] = [n, ...recent].slice(0, Math.max(0, Math.min(takes.length - 1, 12)));
    try { localStorage.setItem('tf:takes', JSON.stringify(recentTakes)); } catch { /* ignore */ }
    return n;
  }
  const clipId = (key, n) => `${hostName()}/${key}-${n}`;
  const Voice = (() => {
    const cache = new Map();
    let src = null, gain = null, analyser = null, token = 0;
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
      // Pick (and remember) the next take for each of these moments and start downloading it.
      preload(keys) {
        if (!state.settings.voice || !ctx()) return;
        keys.forEach((key) => {
          const slot = `${hostName()}:${key}`;
          if (nextTake[slot] == null) { const n = chooseTake(key); if (n == null) return; nextTake[slot] = n; }
          load(clipId(key, nextTake[slot])).catch(() => {});
        });
      },
      stop() { token++; try { if (src) src.stop(); } catch { /* already stopped */ } src = null; },
      async play(id, onStart) {
        const c = ctx();
        if (!c || !id) return;
        if (c.state === 'suspended') c.resume().catch(() => {});
        const mine = ++token;
        let buf;
        try { buf = await load(id); } catch { return; }
        if (mine !== token || c.state !== 'running' || document.hidden) return;
        try { if (src) src.stop(); } catch { /* already stopped */ }
        if (!gain) {
          gain = c.createGain(); gain.gain.value = 1;
          // An analyser lets the host's jaw follow the loudness of his voice.
          analyser = c.createAnalyser(); analyser.fftSize = 512;
          gain.connect(analyser); analyser.connect(c.destination);
          const buf2 = new Float32Array(analyser.fftSize);
          stage('voice', () => { if (!src) return -1; analyser.getFloatTimeDomainData(buf2); let sum = 0; for (let i = 0; i < buf2.length; i++) sum += buf2[i] * buf2[i]; return Math.sqrt(sum / buf2.length); });
        }
        src = c.createBufferSource();
        src.buffer = buf;
        src.connect(gain);
        src.start();
        const me = src;
        src.onended = () => { if (src === me) src = null; };
        onStart(buf.duration * 1000);
      },
    };
  })();
  let bubbleTimer = null;
  // The host says a line: a speech bubble over the table, his mouth moves, and his recorded voice plays.
  function hostSay(key, display) {
    if (!(window.Stage && window.Stage.ok)) return;
    const n = chooseTake(key);
    if (n == null) return;
    const id = clipId(key, n);
    const text = display || takesFor(key)[n] || '';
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
  let greeted = false;
  function hostGreet() {
    if (greeted || !(window.Stage && window.Stage.ok)) return;
    greeted = true;
    stage('gesture', 'wave', 2200);
    hostSay(state.stats.played ? 'greetBack' : 'greetNew');
  }

  // ---------- Header / level ----------
  function levelInfo(xp) {
    let lvl = 1, need = 150, rem = xp;
    while (rem >= need) { rem -= need; lvl++; need = 150 + (lvl - 1) * 100; }
    return { lvl, rem, need, name: LEVELS[Math.min(lvl - 1, LEVELS.length - 1)] };
  }
  function renderHeader() {
    const extra = view === 'run' && run.mode !== 'daily';
    const label = VIEW_LABEL[view] || (extra ? MODE_LABEL[run.mode] : `#${today + 1}`);
    $('day-no').textContent = label;
    $('day-no').classList.toggle('pro', view !== 'run' || extra);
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
    clearInterval(liveTimer);
    // Leave the table (first-person view) on any screen that isn't a question.
    if (!(view === 'run' && run.status === 'playing' && run.phase === 'q')) { document.body.classList.remove('cards-on'); stage('seat', false); dealtKey = null; }
    renderHeader();
    screen.scrollTop = 0;
    try {
      return renderView();
    } catch (e) {
      // A saved round that can't be shown must never leave the player stuck: drop it and go home.
      if (window.console) console.error(e);
      if (run !== state.run) state.extra = null;
      else if (run.status === 'playing' && !run.online) state.run = dailyRun();
      run = state.run;
      view = 'run';
      save();
      toast("That round couldn't be resumed, so it was closed.", 2600);
      return renderView();
    }
  }
  function renderView() {
    // A round played from the local question bank can't be drawn until the bank has downloaded.
    if (view === 'run' && run.status !== 'intro' && !run.online && !BANK && (!run.qs || run.ids.some((_, k) => !run.qs[k]))) {
      screen.innerHTML = '<div class="splash" aria-label="Loading"><img class="splash-card" src="logo-card.svg" alt="TenFold, the daily game show" width="150" height="200" /><div class="splash-bar"><i></i></div></div>';
      loadBank().then(render).catch(() => toast("Couldn't load the questions. Check your connection.", 3000));
      return;
    }
    if (view === 'hub') return renderHub();
    if (view === 'cats') return renderCats();
    if (view === 'board') return renderBoard();
    if (view === 'connect') return renderConnect();
    if (view === 'owner') return renderOwner();
    if (view === 'backs') return renderBacks();
    if (view === 'weekly') return renderWeekly();
    if (SOCIAL_VIEWS[view]) return SOCIAL_VIEWS[view]();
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
    if (['rare', 'rush', 'word'].includes(newView) && view !== newView && isPremium()) track('mode_start', { mode: newView });
    view = newView;
    if (newRun) run = newRun;
    render();
    screen.scrollTop = 0;
  }

  // ---- Home: today's ten as a ticket, your week, and the rail of every other game.
  const GAME_TAG = {
    quick: 'Ten more, any time', survival: 'Three lives. How far?', category: 'Your best subject', typeit: 'No options. Just you.',
    rare: 'Rare answers score big', rush: '60 seconds. Name them all', word: "Today's five-letter clue", duels: 'Beat a mate head to head',
    leagues: 'Weekly table, one crown', pub: 'Live every Friday', advent: '24 doors of Christmas',
  };
  function gamesRailHTML(home) {
    const lockIco = isPremium() ? '' : `<em class="g-lock">${icon('lock')}</em>`;
    return `<div class="rail-head"><b>The ten is just the start</b><button class="link-btn rail-all" ${home ? 'id="btn-hub"' : ''}>${HUB_MODES.length} more games ${icon('infinity')}</button></div>
      <div class="games-rail" id="games-rail">${ONLINE ? `<button class="game-tile g-weekly" data-game="weekly"><i>${icon('trophy')}</i><b>Weekly League</b><span>Climb from Bronze to Legend</span></button>` : ''}${HUB_MODES.map(([id, ico, name]) => `
        <button class="game-tile g-${id}" data-game="${id}"><i>${icon(ico)}</i><b>${name}</b><span>${GAME_TAG[id] || ''}</span>${lockIco}</button>`).join('')}</div>`;
  }
  function bindGamesRail() {
    const r = $('games-rail');
    if (!r) return;
    const all = screen.querySelector('.rail-all');
    if (all) all.addEventListener('click', () => go('hub'));
    r.addEventListener('click', (e) => {
      const b = e.target.closest('[data-game]');
      if (!b) return;
      const m = b.dataset.game, name = (HUB_MODES.find((x) => x[0] === m) || [])[2];
      if (m === 'weekly') return go('weekly'); // free for everyone: your daily ten scores are your league points
      if (!needPremium(name)) return;
      if (m === 'category') return go('cats');
      if (m === 'quick' || m === 'survival' || m === 'typeit') return startExtra(m);
      go(m);
    });
  }
  // The last seven days: which ones you played.
  function weekHTML() {
    const played = new Set(state.stats.history.map((h) => h.day));
    return `<div class="week-dots">${Array.from({ length: 7 }, (_, k) => {
      const d = today - 6 + k, date = new Date(EPOCH + d * 864e5);
      const cls = played.has(d) ? 'on' : d === today ? 'now' : '';
      return `<i class="${cls}"><b>${'SMTWTFS'[date.getUTCDay()]}</b></i>`;
    }).join('')}</div>`;
  }
  function renderIntro() {
    Music.energy(0.35);
    stage('wall', 'TenFold.', 'The daily game show', 'logo');
    stage('mood', 'lobby'); stage('lives', null); stage('hideCases');
    setTimeout(hostGreet, 600);
    const st = state.stats;
    const date = new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
    const beat = beatToday();
    const twists = (run.qs || []).filter(Boolean).map((r) => r[0]);
    const golden = TW.goldenSlot(today) >= 0;
    screen.innerHTML = `
      <section class="home">
        ${beat ? `<div class="beat-banner" id="beat-banner">${beatBannerHTML(beat)}</div>` : ''}
        ${streakRiskHTML()}
        <div class="ticket">
          <div class="ticket-top"><span>Daily ten · #${today + 1}</span><span>${esc(date)}</span></div>
          <h2 class="hero">Ten questions.<br><em>One shot.</em></h2>
          <div class="ticket-stats">
            <div><b>${st.cur}</b><span>day streak</span></div>
            <div><b>${st.best ? fmt(st.best) : '—'}</b><span>your best</span></div>
            <div><b id="live-n">${ONLINE ? '…' : '—'}</b><span>played today</span></div>
          </div>
          ${twists.length || golden ? `<div class="ticket-extras">${twists.map((t) => `<span>${esc(t)}</span>`).join('')}${golden ? '<span class="gold">★ Golden question ×3</span>' : ''}</div>` : ''}
          <button class="go play-btn" id="btn-start"><b>Play today's ten</b><small>Same ten for everyone · 20 seconds a question</small></button>
          ${weekHTML()}
        </div>
        ${gamesRailHTML(true)}
        ${missionsHTML()}
        <div class="two"><button class="ghost" id="btn-board">${icon('trophy')} Rankings</button><button class="ghost" id="btn-remind">${icon('calendar')} ${remindersOn() ? 'Reminders on' : 'Streak reminders'}</button></div>
        <footer class="home-foot"><a href="about.html">About</a><a href="about.html#contact">Contact</a><a href="privacy.html">Privacy</a><a href="terms.html">Terms</a><span>Made in Belfast</span></footer>
      </section>`;
    bindGamesRail();
    $('btn-start').addEventListener('click', startDaily);
    $('btn-remind').addEventListener('click', () => (pushSupported() ? toggleReminders() : downloadIcs('daily')));
    if (ONLINE) loadLiveCount();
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
  // The golden question: one of the daily ten each day scores triple.
  const isGolden = (r) => r.mode === 'daily' && (r.online ? !!(r.serverQ && r.serverQ.golden) : TW.goldenSlot(r.day) === r.i);

  // A big game-show caption that sweeps across the screen ("The main event", "Golden question").
  function actBanner(title, sub) {
    const el = document.createElement('div');
    el.className = 'act-banner';
    el.innerHTML = `<b>${esc(title)}</b><span>${esc(sub)}</span>`;
    document.body.appendChild(el);
    sfx('wager');
    setTimeout(() => el.remove(), 2100);
  }
  // After an online answer: how many players got it right ("Big brain!" when hardly anyone did).
  async function showSlotPct(slot, ok) {
    try {
      const d = await call('daily_slot_pct', { p_day: today, p_slot: slot });
      if (!d || d.players < 3) return;
      const el = document.createElement('div');
      el.className = `pct-pill ${ok && d.pct <= 25 ? 'brain' : ok ? 'ok' : 'no'}`;
      el.textContent = ok && d.pct <= 25 ? `Big brain! Only ${d.pct}% got this right` : `${d.pct}% of players got this right`;
      document.body.appendChild(el);
      if (ok && d.pct <= 25) hostSay('bigBrain');
      setTimeout(() => el.remove(), 2200);
    } catch { /* optional */ }
  }

  function renderQuestion() {
    stage('mood', run.mode === 'survival' ? 'survival' : 'question', survivalHeat());
    stage('lives', run.mode === 'survival' ? run.lives : null);
    if (run.i === 0 && !run.greetedQ1) { run.greetedQ1 = true; hostSay({ survival: 'firstSurvival', pub: 'pubWelcome', advent: 'adventWelcome', duel: 'duelWelcome', quick: 'firstQuick', category: 'firstTopic', typeit: 'firstTypeit' }[run.mode] || 'firstDaily'); }
    if (run.i === 0) Voice.preload(['golden', 'actMain', 'actFinish', 'bigBrain', 'right', 'rightFast', 'hot', 'miss', 'timeUp', 'lockIn', 'combo3', 'combo5', 'combo7', 'final', 'case25', 'case50', 'case75', 'case100']);
    Music.energy(isFinal(run) ? 1 : 0.5 + Math.min(run.combo, 5) * 0.1);
    const q = currentQ(), c = run.cur;
    const nextMult = comboMult(run.combo + 1);
    const golden = isGolden(run);
    const maxPts = Math.round(TIER_PTS[q.tier] * 1.5 * nextMult * (c.doubled ? 2 : 1) * (golden ? 3 : 1));
    if (!c.announced) {
      c.announced = true;
      stage('wall', golden ? 'Golden question' : isFinal(run) ? 'Final question' : `Question ${run.i + 1}`, golden ? 'Triple points' : q.cat, golden || isFinal(run) ? 'tension' : 'logo');
      if (golden) Studio.sting('golden');
      if (golden) { actBanner('Golden question', 'Triple points'); hostSay('golden'); }
      else if (run.mode === 'daily' && run.i === 3) { actBanner('The main event', 'Questions 4 to 7'); hostSay('actMain'); }
      else if (run.mode === 'daily' && run.i === 7) { actBanner('The big finish', 'Three to go'); hostSay('actFinish'); }
      else if (run.mode === 'daily' && TW.twistFor(run.day, run.i) && !run.online) actBanner(q.cat, 'Twist round');
      else if (run.mode === 'daily' && run.online && run.serverQ && /Emoji|Odd One|Came First|Closest|Who Said/.test(run.serverQ.category)) actBanner(q.cat, 'Twist round');
    }
    const L = run.life;
    const m = q.text.match(FLAG_RE);
    const flag = m ? m[1] : '';
    const text = flag ? q.text.replace(flag, '').trim() : q.text;
    const counter = run.mode === 'survival' ? `Q${run.i + 1}` : `Q${run.i + 1}/${run.ids.length}`;
    const cm = cardMode();
    document.body.classList.toggle('cards-on', cm);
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
          ${golden ? '<span class="badge gold">★ Golden ×3</span>' : ''}
          ${isFinal(run) && run.wager ? `<span class="badge">Wager ${fmt(run.wager)}</span>` : ''}
          <span class="worth">${counter} · up to ${fmt(maxPts)}</span>
        </div>
        ${flag ? `<div class="q-flag" role="img" aria-label="A national flag">${flag}</div>` : ''}
        <h2 class="q-text" id="q-text">${esc(text)}</h2>
      </div>
      ${cm ? `<div class="card-confirm" id="card-confirm"><span class="card-hint" id="card-hint">Tap a card to pick it up</span>
        <button class="go lock-btn" id="btn-lock" hidden>Lock in <b id="lock-letter">A</b></button></div>` : ''}
      ${run.mode === 'typeit' ? `<form class="type-form" id="type-form" autocomplete="off">
          <input id="type-input" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer" aria-label="Your answer" />
          <button class="go small" type="submit">Go</button></form>
          ${c.removed.length ? `<p class="type-hint">Hint: <b>${esc(typeHint(q.options[q.correct]))}</b></p>` : ''}
          <p class="type-result" id="type-result" aria-live="polite"></p>` : `<div class="options" id="options">
        ${q.options.map((o, k) => `<button class="opt" data-k="${k}" ${c.removed.includes(k) ? 'disabled data-removed' : ''}><span class="letter">${'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}
      </div>`}
      <div class="lifelines">
        <button class="life ${c.removed.length ? 'active' : ''}" data-life="fifty" ${L.fifty ? 'disabled' : ''}>${run.mode === 'typeit' ? 'Hint<small>First letter</small>' : '50:50<small>Remove 2</small>'}</button>
        <button class="life ${c.frozenLeft != null ? 'active' : ''}" data-life="freeze" ${L.freeze ? 'disabled' : ''}>Freeze<small>Stop clock</small></button>
        <button class="life ${c.doubled ? 'active' : ''}" data-life="double" ${L.double ? 'disabled' : ''}>×2 Double<small>Risky</small></button>
      </div>`;
    screen.querySelectorAll('.life').forEach((b) => { if (b.classList.contains('active')) b.disabled = true; });
    if (run.mode === 'typeit') {
      const inp = $('type-input');
      $('type-form').addEventListener('submit', (e) => { e.preventDefault(); answerTyped(inp.value); });
      setTimeout(() => inp.focus(), 50);
    } else $('options').addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (b && !b.disabled) answer(+b.dataset.k); });
    screen.querySelector('.lifelines').addEventListener('click', (e) => { const b = e.target.closest('[data-life]'); if (b && !b.disabled) useLife(b.dataset.life); });
    if (cm) {
      stage('seat', true);
      const key = `${run.mode}:${run.day}:${run.i}:${q.text}`;
      if (dealtKey !== key) {
        dealtKey = key; pendingCard = -1;
        stage('question', { text, flag, golden, meta: golden ? `★ GOLDEN QUESTION · triple points` : `${q.cat} · ${TIER_NAME[q.tier]}`, counter: isFinal(run) && run.wager ? `Wager ${fmt(run.wager)}` : counter, options: q.options, removed: c.removed });
      }
      c.removed.forEach((k) => stage('removeCard', k));
      if (pendingCard >= 0 && c.removed.includes(pendingCard)) pendingCard = -1;
      updateLock();
      $('btn-lock').addEventListener('click', () => { if (pendingCard >= 0) answer(pendingCard); });
    }
    startTimer();
  }

  function timeLeft() {
    const c = run.cur;
    if (c.frozenLeft != null) return c.frozenLeft;
    const T = timeFor(run);
    return Math.min(T, Math.max(0, T - (Date.now() - c.startedAt) / 1000));
  }
  // ---- The card table: tap a card to pick it up and read it, tap it again (or Lock in) to answer.
  let pendingCard = -1, dealtKey = null;
  const cardMode = () => !!(window.Stage && window.Stage.ok && window.Stage.question) && run.mode !== 'typeit';
  function updateLock() {
    const btn = $('btn-lock'), hint = $('card-hint');
    if (!btn) return;
    btn.hidden = pendingCard < 0;
    // The hint teaches the move once; after a few picks it stays out of the way of the cards.
    hint.hidden = pendingCard >= 0 || (state.stats.answered || 0) >= 6;
    if (pendingCard >= 0) $('lock-letter').textContent = 'ABCD'[pendingCard];
  }
  function onCardTap(i) {
    if (view !== 'run' || run.phase !== 'q' || locked || !run.cur) return;
    if (i < 0 || run.cur.removed.includes(i)) { if (pendingCard >= 0) { pendingCard = -1; stage('select', -1); updateLock(); } return; }
    if (pendingCard === i) return answer(i);
    pendingCard = i;
    stage('select', i);
    sfx('tick'); buzz(8);
    updateLock();
  }
  function startTimer() {
    const fill = $('timer-fill'), num = $('timer-num'), box = $('timer');
    let lastLabel = '';
    const tick = () => {
      if (view !== 'run' || run.phase !== 'q' || locked) return;
      const t = timeLeft();
      fill.style.transform = `scaleX(${t / timeFor(run)})`;
      box.style.setProperty('--p', (t / timeFor(run)).toFixed(4));
      const sec = Math.ceil(t);
      const frozen = run.cur.frozenLeft != null;
      // Only touch the text and colours when they change, not every frame.
      const label = frozen ? (document.body.classList.contains('cards-on') ? `❄️${sec}` : `❄️ ${sec}s frozen`) : document.body.classList.contains('cards-on') ? `${sec}` : `${sec}s`;
      if (label !== lastLabel) {
        lastLabel = label;
        num.textContent = label;
        box.classList.toggle('frozen', frozen);
        box.classList.toggle('warn', t <= 10 && t > 5);
        box.classList.toggle('danger', t <= 5 && !frozen);
      }
      if (t <= 5 && !frozen && sec !== lastTickSec && sec > 0) { lastTickSec = sec; sfx('tick'); buzz(sec <= 3 ? [18, 90, 12] : 10); if (isFinal(run) || isGolden(run)) Studio.heartbeat(); }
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
    // At the card table the clock starts once the cards are dealt (and after the walk to the table).
    const delay = cardMode() ? (window.Stage.walking ? 2400 : 1200) : 0; // the deal and the flip
    run.cur = { startedAt: Date.now() + delay, frozenLeft: null, removed: [], doubled: false };
    save();
    render();
  }

  function useLife(kind) {
    if (locked || run.phase !== 'q' || run.life[kind]) return;
    hostSay(kind);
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

  // ---- Typed answers: forgiving about case, accents, punctuation, "the", spaces and small typos.
  function norm(t) {
    return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/&/g, ' and ')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 3) return 9;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }
  function sameAnswer(input, target) {
    const a = norm(input), b = norm(target);
    if (!a || !b) return false;
    if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return true;
    if (/\d/.test(b)) return a.replace(/ /g, '') === b.replace(/ /g, '');
    const words = b.split(' ');
    if (words.length >= 2 && a.length >= 4 && a === words[words.length - 1] && /^[A-Z]/.test(String(target).trim())) return true; // "Einstein" for "Albert Einstein"
    const tol = b.length >= 9 ? 2 : b.length >= 5 ? 1 : 0;
    return lev(a, b) <= tol;
  }
  const typeHint = (t) => String(t).split('').map((ch, i) => (i === 0 ? ch.toUpperCase() : /[A-Za-z0-9]/.test(ch) ? '_' : ch)).join(' ');
  function answerTyped(value) {
    if (locked || run.phase !== 'q' || !run.cur) return;
    const q = qAt(run, run.i), text = String(value || '').trim();
    if (!text && timeLeft() > 0) return;
    run.cur.typed = text;
    if ($('type-input')) $('type-input').disabled = true;
    answer(sameAnswer(text, q.options[q.correct]) ? q.correct : text ? (q.correct + 1) % 4 : -1);
  }
  // Questions that work without options: short answers, and not "which of these".
  function typeIds() {
    const pick = picker();
    const fits = (r) => r[4].length <= 24 && r[4].split(' ').length <= 3 && !/\b(which of|of these|following|not\b|true or false)/i.test(r[3]) && !/^(true|false|yes|no|none|all)/i.test(r[4]);
    return pickMany(pick, [
      [3, (r) => r[1] === 0 && fits(r), fits],
      [4, (r) => r[1] === 1 && fits(r), fits],
      [3, (r) => r[1] === 2 && fits(r), fits],
    ]);
  }

  // The "final answer?" beat: the lights drop and a drumroll builds before the reveal.
  function suspenseMs(k) {
    if (k === -1) return 0; // time ran out: straight to the answer
    return isFinal(run) ? 1500 : run.mode === 'survival' || run.mode === 'typeit' ? 550 : 850;
  }
  let lastQ = null; // the question just answered: golden? final? answered fast?
  function suspense(ms) {
    lastQ = { golden: isGolden(run), final: isFinal(run), fast: run.cur ? timeLeft() >= timeFor(run) - 4 : false };
    if (!ms) return;
    if (lastQ.final || lastQ.golden || Math.random() < 0.25) hostSay('lockIn');
    stage('tension', true);
    stage('wall', isFinal(run) ? 'Final answer?' : 'Locked in', '', 'tension');
    Studio.drumroll(ms);
    if (isFinal(run)) Studio.heartbeat();
    Music.duck(ms + 600);
    if ($('card-confirm')) $('card-confirm').hidden = true;
  }
  function answer(k) {
    if (locked || run.phase !== 'q') return;
    locked = true;
    screen.querySelectorAll('.opt, .life').forEach((b) => (b.disabled = true));
    cancelAnimationFrame(raf);
    if (run.online) return answerOnline(k);
    const q = qAt(run, run.i), c = run.cur, left = timeLeft();
    const ok = k === q.correct;
    let pts = 0;
    if (ok) {
      run.combo++;
      run.bestCombo = Math.max(run.bestCombo, run.combo);
      pts = Math.round(TIER_PTS[q.tier] * (1 + 0.5 * (left / timeFor(run))) * comboMult(run.combo) * (run.mode === 'typeit' ? 1.5 : 1));
      if (c.doubled) pts *= 2;
      if (isGolden(run)) pts *= 3;
    } else {
      run.combo = 0;
      if (c.doubled) pts = -TIER_PTS[q.tier];
      if (run.mode === 'survival') run.lives--;
    }
    if (isFinal(run) && run.wager) pts += ok ? run.wager : -run.wager;
    const before = run.score;
    run.score = Math.max(0, run.score + pts);
    run.answers.push(Object.assign({ id: q.id, k, ok, left: Math.round(left * 10) / 10, pts: run.score - before }, q.custom ? { text: q.text } : {}, c.typed != null ? { typed: c.typed } : {}));
    run.i++;
    run.cur = null;
    if (!q.custom) state.seen.push(qHash(q.id));
    if (state.seen.length > 8000) state.seen.splice(0, state.seen.length - 8000);
    const finished = run.mode === 'survival' ? run.lives <= 0 : run.i >= run.ids.length;
    if (finished) finishRun();
    save();
    const ms = suspenseMs(k);
    suspense(ms);
    setTimeout(() => reveal(q.correct, k, ok, before, finished), ms);
  }

  // The server scores online answers; the app shows the result the same way as offline.
  function answerOnline(k) {
    const slot = run.i, before = run.score;
    const btn = screen.querySelector(`.opt[data-k="${k}"]`);
    if (btn) btn.classList.add('pending');
    screen.querySelectorAll('.opt, .life').forEach((b) => (b.disabled = true));
    const ms = suspenseMs(k), t0 = Date.now();
    suspense(ms);
    call('daily_answer', { p_day: today, p_slot: slot, p_choice: k }).then(async ({ result, state: s }) => {
      const wait = ms - (Date.now() - t0);
      if (wait > 0) await new Promise((res) => setTimeout(res, wait));
      mirrorState(s);
      if (result.ok) run.bestCombo = Math.max(run.bestCombo, run.combo);
      const finished = s.status === 'done';
      if (finished) finishRun();
      save();
      reveal(result.correct, k, result.ok, before, finished);
      showSlotPct(slot, result.ok);
    }).catch(onlineError);
  }

  function reveal(correct, k, ok, before, finished) {
    stage('tension', false);
    const gained = run.score - before;
    if (ok) {
      Studio.sting('right');
      if (run.combo >= 3) Studio.cheer(1.6); else Studio.applause(1.3, 0.7);
      stage('wall', run.combo >= 3 ? `${run.combo} in a row!` : 'Correct!', gained > 0 ? `+${fmt(gained)} points` : '', 'logo');
    } else {
      Studio.sting('wrong');
      Studio.aww();
      stage('wall', k === -1 ? "Time's up!" : 'Unlucky', 'So close', 'logo');
    }
    const btns = [...screen.querySelectorAll('.opt')];
    btns.forEach((b, idx) => {
      b.disabled = true;
      b.classList.remove('pending');
      if (idx === correct) b.classList.add('right');
      else if (idx === k) b.classList.add('wrong');
      else b.classList.add('dim');
    });
    screen.querySelectorAll('.life').forEach((b) => (b.disabled = true));
    if (document.body.classList.contains('cards-on')) {
      stage('reveal', correct, k);
      pendingCard = -1;
      if ($('card-confirm')) $('card-confirm').hidden = true;
      setTimeout(() => { if (!finished) stage('clearCards'); }, ok ? 850 : 1600);
    }
    floatPts((k >= 0 && !document.body.classList.contains('cards-on') && btns[k]) || $('timer'), run.score - before);
    if (run.mode === 'typeit' && $('type-result')) {
      const q = qAt(run, run.i - (finished || run.cur == null ? 1 : 0));
      const el = $('type-result');
      el.className = `type-result ${ok ? 'ok' : 'no'}`;
      el.textContent = ok ? `✓ ${q.options[correct]}` : `✗ The answer was ${q.options[correct]}`;
      const inp = $('type-input'); if (inp) inp.disabled = true;
    }
    countTo($('score'), before, run.score, 600);
    const comboEl = $('combo');
    comboEl.textContent = comboText();
    comboEl.classList.toggle('on', run.combo >= 2);
    stage('react', ok ? 'right' : 'wrong', ok ? run.combo || 0 : 0);
    // The host reacts: big moments always, everyday answers often (not every time, so it stays fresh).
    const ctxQ = lastQ || {};
    lastQ = null;
    if (ctxQ.golden) hostSay(ok ? 'goldenRight' : 'goldenMiss');
    else if (ctxQ.final && run.mode !== 'survival') hostSay(ok ? 'finalRight' : 'finalMiss');
    else if (ok && run.combo >= 3 && run.combo % 2 === 1) hostSay(HOST[`combo${run.combo}`] && Math.random() < 0.5 ? `combo${run.combo}` : 'hot');
    else if (ok && ctxQ.fast && Math.random() < 0.7) hostSay('rightFast');
    else if (ok && Math.random() < 0.55) hostSay('right');
    else if (!ok && k < 0) hostSay('timeUp');
    else if (!ok && Math.random() < 0.7) hostSay('miss');
    if (run.mode === 'survival' && ok) survivalMilestone();
    if (ok) {
      const last = run.answers[run.answers.length - 1];
      missionEvent('right15');
      if (run.mode === 'daily') missionEvent('right8');
      if (last && last.left >= TIME - 5) missionEvent('fast3');
      if (run.combo === 5) missionEvent('combo5');
    }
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
    stage('wall', 'Pick a case', '25% · 50% · 75% · 100%', 'tension');
    Studio.sting('cases');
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
    stage('wall', `${Math.round(frac * 100)}%`, 'on the line', frac === 1 ? 'party' : 'tension');
    if (frac >= 0.75) Studio.cheer(1.8); else Studio.applause(1.2, 0.6);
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
    if (FREE_MODES.includes(r.mode)) afterSpecial(r, correct);
    track(r.mode === 'daily' ? 'daily_finish' : 'round_end', { mode: r.mode, score: r.score, right: correct });
    missionEvent('rounds2');
    if (r.score >= 6000) missionEvent('score6k');
    if (!r.usedLifeline && r.mode !== 'survival') missionEvent('nolife');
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
      duelist: (st.duelsWon || 0) >= 5, pubquiz: r.mode === 'pub' && !r.preview,
      advent: Object.keys(state.advent || {}).length >= 24,
    };
    const got = [];
    for (const [id] of BADGES) if (tests[id] && !have[id]) { have[id] = Date.now(); got.push(id); }
    return got;
  }

  function rankFor(score) { let name = RANKS[0][1]; for (const [min, n] of RANKS) if (score >= min) name = n; return name; }

  function renderDone(fresh) {
    document.body.classList.remove('cards-on');
    stage('seat', false);
    dealtKey = null;
    Music.energy(0.7);
    stage('mood', 'done'); stage('lives', null); stage('hideCases');
    const st = state.stats, r = run, daily = r.mode === 'daily', survival = r.mode === 'survival';
    const correct = r.answers.filter((a) => a.ok).length;
    const special = FREE_MODES.includes(r.mode);
    const ringPct = Math.round(Math.min(1, survival ? correct / FREE_DAY_TARGET : correct / Math.max(1, r.ids.length)) * 100);
    if (fresh && !special) hostSay(survival ? 'doneSurvival' : correct === 10 && r.ids.length === 10 ? 'donePerfect'
      : correct >= 7 ? 'doneGreat' : correct >= 4 ? 'doneOk' : 'doneLow');
    if (fresh && r.mode === 'advent') hostSay('adventDone');
    if (fresh && r.mode === 'pub') hostSay('pubDone');
    if (fresh) stage('gesture', correct >= Math.ceil(r.ids.length * 0.6) || survival ? 'clap' : 'shrug', 2200);
    if (fresh) {
      const perfect = !survival && correct === r.ids.length;
      if (perfect) { stage('celebrate'); Studio.sting('fanfare'); setTimeout(() => Studio.cheer(3), 300); }
      else if (correct >= Math.ceil(r.ids.length * 0.7) || (survival && correct >= 10)) { Studio.applause(2.6, 1); stage('wall', 'Great game!', `${fmt(r.score)} points`, 'party'); }
      else { Studio.applause(1.6, 0.5); stage('wall', `${survival ? correct : `${correct}/${r.ids.length}`}`, 'See you tomorrow', 'logo'); }
    } else stage('wall', fmt(r.score), 'points today', 'logo');
    const avg = st.played ? st.total / st.played : 0;
    let compare = '';
    if (r.newBest) compare = survival ? `New Survival record! Your old best was <b>${r.prevBest}</b> right.` : `You beat your old best of <b>${fmt(r.prevBest)}</b>.`;
    else if (survival) compare = `Your Survival record is <b>${st.bestSurvival}</b> right.`;
    else if (r.mode === 'quick') compare = `Your Quick Ten best is <b>${fmt(st.bestQuick)}</b>.`;
    else if (r.mode === 'category') compare = `That was ${correct} out of ${r.ids.length} on ${esc(r.catName)}.`;
    else if (r.mode === 'advent') compare = `Door ${r.door}: ${correct} out of ${r.ids.length}.${r.preview ? ' (Preview: not counted.)' : ''}`;
    else if (r.mode === 'pub') compare = `${correct} out of ${r.ids.length} at Pub Quiz Night.${r.preview ? ' (Practice round: not counted.)' : ''}`;
    else if (r.mode === 'duel') compare = `${correct} out of ${r.ids.length} in your duel.`;
    else if (st.played > 1) compare = `Your best is <b>${fmt(st.best)}</b> and your average is <b>${fmt(avg)}</b>.`;
    else compare = `That's your score to beat tomorrow.`;
    const title = daily ? `Day #${today + 1} complete` : survival ? 'Survival run over'
      : r.mode === 'category' ? `${esc(r.catName)} round complete` : r.mode === 'duel' ? 'Duel round complete'
      : r.mode === 'advent' ? `Advent door ${r.door} opened` : r.mode === 'pub' ? 'Pub Quiz Night: final scores' : r.mode === 'typeit' ? 'Type It round complete' : 'Quick Ten complete';
    const rank = survival ? `${correct} right before your last life` : rankFor(r.score) + (correct === QN && r.ids.length === QN ? ' · Perfect 10!' : '');
    const badges = (r.newBadges || []).map((id) => BADGES.find((b) => b[0] === id)).filter(Boolean);
    const again = r.mode === 'category' ? 'Another round of ' + esc(r.catName) : survival ? 'Try Survival again'
      : r.mode === 'duel' ? '⚔️ Start another duel' : r.mode === 'advent' ? '🎄 Back to the advent calendar'
      : r.mode === 'pub' ? '🍺 See the live leaderboard' : r.mode === 'typeit' ? 'Another Type It round' : 'Play another Quick Ten';
    const keepPlaying = daily
      ? `<button class="${isPremium() ? 'go' : 'upsell'}" id="btn-hub">${isPremium()
        ? '∞ Keep playing Unlimited'
        : `<span>Can't wait until tomorrow?</span><b>Unlock Unlimited · ${PRICE}</b>`}</button>`
      : `<div class="more-row"><button class="go" id="btn-again">${again}</button>
           <div class="two"><button class="ghost" id="btn-hub">${special ? 'Home' : 'More modes'}</button><button class="ghost" id="btn-today">Back to today</button></div></div>`;
    screen.innerHTML = `
      <section class="done">
        <div class="result-hero">
          <div class="eyebrow">${title}</div>
          <div class="ring">
            <svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#e3a33b"/></linearGradient></defs>
              <circle class="ring-bg" cx="60" cy="60" r="52"/><circle class="ring-fg" id="ring-fg" cx="60" cy="60" r="52" pathLength="100" style="stroke-dashoffset:${fresh ? 100 : 100 - ringPct}"/></svg>
            <div class="ring-in"><div class="final-score" id="final-score">${fresh ? 0 : fmt(r.score)}</div><div class="pts-label">points</div></div>
          </div>
          <div class="rank">${rank}</div>
          ${r.newBest ? `<div class="badge-best">${icon('trophy')} New personal best</div>` : ''}
        </div>
        <div class="answer-tiles ${fresh ? 'fresh' : ''}">${r.answers.slice(0, 30).map((a, k) => `<i class="${a.ok ? (a.left >= timeFor(r) / 2 ? 'fast' : 'ok') : a.k === -1 ? 'time' : 'no'}${daily && TW.goldenSlot(r.day) === k ? ' gold' : ''}" style="animation-delay:${fresh ? 500 + k * 110 : 0}ms">${a.ok ? (a.left >= timeFor(r) / 2 ? icon('bolt') : icon('check')) : '×'}</i>`).join('')}</div>
        ${badges.length ? `<div class="new-badges"><span class="nb-label">${badges.length === 1 ? 'New badge' : `${badges.length} new badges`}</span>${badges.map((b) => `<span class="nb" title="${esc(b[3])}">${b[1]} ${esc(b[2])}</span>`).join('')}</div>` : ''}
        <div class="summary">
          <div><b>${survival ? correct : `${correct}/${r.ids.length}`}</b><span>Correct</span></div>
          <div><b>${r.bestCombo}</b><span>Best combo</span></div>
          <div><b>+${r.xp}</b><span>XP earned</span></div>
        </div>
        <p class="compare">${compare} ${st.cur > 1 && daily ? `🔥 ${st.cur}-day streak.` : ''}</p>
        ${daily && !isPremium() ? offerHTML(correct, r.ids.length, fresh) : ''}
        ${daily ? `<div class="rank-card" id="rank-card">${r.online ? '<span class="fine">Checking today\'s ranking…</span>'
          : `<span class="fine">${ONLINE ? 'This round was played offline, so it isn\'t on the leaderboard.' : 'Online rankings arrive when TenFold goes live on the web.'}</span>`}</div>` : ''}
        ${special || (daily && beatToday()) ? '<div class="special-card" id="special-card"></div>' : ''}
        ${daily ? '' : keepPlaying}
        <div class="share-row"><button class="share-btn" id="btn-share">${icon('share')} Share score</button>
          ${daily && ONLINE ? `<button class="challenge-btn" id="btn-challenge">${icon('swords')} Challenge friends</button>` : ''}</div>
        <div class="next-row"><div class="next"><span>${daily ? 'Next ten in' : 'Next daily ten in'}</span><b id="countdown">--:--:--</b></div>${tomorrowHTML()}</div>
        ${daily && ONLINE ? '<div class="league-card" id="league-card" hidden></div>' : ''}
        ${daily ? boxHTML() : ''}
        ${daily ? installHTML() : ''}
        ${daily && isPremium() ? keepPlaying : ''}
        ${gamesRailHTML()}
        ${daily ? missionsHTML() : ''}
        <details class="review">
          <summary>Review ${daily ? "today's answers" : 'this round'}</summary>
          <ol>${r.answers.map((a, idx) => {
            const q = pastQ(r, idx);
            const yours = a.typed != null ? (a.typed || 'No answer') : a.k >= 0 ? q.options[a.k] : 'No answer';
            const reported = state.flagged.some((f) => f.h === textHash(q.text));
            return `<li data-slot="${idx}"><span class="rq">${esc(q.text)}</span><span class="ans ${a.ok ? 'ok' : 'no'}">${a.ok ? '✓ ' + esc(q.options[q.correct]) : '✗ ' + esc(yours) + ' → ' + esc(q.options[q.correct])}</span>
              <button class="report" data-idx="${idx}" ${reported ? 'disabled' : ''}>${reported ? 'Reported' : 'Report a problem'}</button></li>`;
          }).join('')}</ol>
        </details>
      </section>`;
    $('btn-share').addEventListener('click', () => shareResult(r));
    if ($('btn-challenge')) $('btn-challenge').addEventListener('click', () => shareResult(r, true));
    if ($('btn-hub')) $('btn-hub').addEventListener('click', () => go(special ? 'run' : 'hub', special ? state.run : undefined));
    if ($('btn-offer')) {
      track('offer_seen', { correct });
      $('btn-offer').addEventListener('click', () => { track('offer_click', { correct }); openPaywall(); });
      $('btn-offer-look').addEventListener('click', () => go('hub'));
    }
    if ($('special-card')) renderSpecialCard(r, fresh);
    bindGamesRail();
    bindInstall();
    bindBox();
    if (fresh) requestAnimationFrame(() => setTimeout(() => { const f = $('ring-fg'); if (f) f.style.strokeDashoffset = 100 - ringPct; }, 120));
    if (!daily) {
      $('btn-again').addEventListener('click', () => (r.mode === 'duel' ? newDuel() : r.mode === 'advent' ? go('advent')
        : r.mode === 'pub' ? go('pub') : startExtra(r.mode, r.cat)));
      $('btn-today').addEventListener('click', () => go('run', state.run));
    }
    screen.querySelector('.review').addEventListener('click', (e) => {
      const b = e.target.closest('.report');
      if (b) { const q = pastQ(r, +b.dataset.idx); report(q.text, q.options[q.correct], b); }
    });
    tickCountdown();
    renderHeader();
    if (daily && r.online) { loadRankCard(); loadAnswerStats(); loadLeagueCard(); }
    if (daily && fresh) setTimeout(() => offerReminders(), 6000);
    if (fresh) {
      sfx('finish');
      countTo($('final-score'), 0, r.score, 1400);
      if (correct >= 7 || r.newBest || (survival && correct >= 10)) confetti();
      buzz([30, 60, 30, 60, 120]);
      // New badges are shown on the results screen itself, so only level-ups and shields get a toast.
      const msgs = [];
      if (r.leveledUp) setTimeout(() => celebrateLevel(), 2300);
      if (r.earnedShield) msgs.push('🛡️ 7-day streak! You earned a streak shield');
      if (badges.length) setTimeout(() => sfx('badge'), 1500);
      msgs.forEach((m, i) => setTimeout(() => toast(m, 2600), 1500 + i * 2800));
      setTimeout(() => revealUnlocks(), r.leveledUp ? 5200 : 2600);
    }
  }

  // Unlimited: every mode beyond the daily ten. Free players see what they're missing, with a lock.
  const HUB_MODES = [
    ['quick', 'bolt', 'Quick Ten', 'Ten fresh questions, easy to hard, with the mystery cases.'],
    ['survival', 'heart', 'Survival', 'Three lives at the table. It gets harder the longer you last.'],
    ['category', 'target', 'Pick a topic', 'Ten questions from one of your favourite categories.'],
    ['typeit', 'keyboard', 'Type It', 'No options to lean on. Type the answer; small typos are forgiven.'],
    ['rare', 'gem', 'Rare Answers', 'Five open questions a day. The rarer your right answer, the more it scores.'],
    ['rush', 'timer', 'List Rush', 'Name as many as you can in 60 seconds.'],
    ['word', 'grid', 'Clue Word', "Guess the five-letter answer to today's clue in six tries."],
    ['duels', 'swords', 'Duels', 'Same ten questions as a friend. Higher score wins.'],
    ['leagues', 'users', 'Leagues', 'A weekly table with your group chat. Winner wears the crown.'],
    ['pub', 'glass', 'Pub Quiz Night', 'Fridays 8pm to 10pm UK time, live leaderboard.'],
    ['advent', 'gift', 'Advent quiz', '1 to 24 December: a door of Christmas questions every day.'],
  ];
  function renderHub() {
    stage('mood', 'lobby'); stage('lives', null); stage('hideCases');
    const st = state.stats, premium = isPremium();
    const best = { quick: st.bestQuick ? `Best ${fmt(st.bestQuick)}` : '', survival: st.bestSurvival ? `Record ${st.bestSurvival} right` : '' };
    screen.innerHTML = `
      <section class="hub">
        <div class="eyebrow">TenFold Unlimited</div>
        <h2 class="hub-title">${premium ? 'Pick your game.' : 'Ten a day is free. The rest is Unlimited.'}</h2>
        <p class="lede">${premium ? `${fmt(IDX.n)} questions, ${HUB_MODES.length} ways to play.` : `Every mode below, yours for good: one payment of ${PRICE}. No subscription.`}</p>
        <div class="modes">${HUB_MODES.map(([id, ico, name, desc]) => `
          <button class="mode" data-mode="${id}"><span class="mode-ico">${icon(ico)}</span><div><b>${name}${premium ? '' : `<span class="lock">${icon('lock')}</span>`}</b>
            <span>${desc}</span>${best[id] ? `<em>${best[id]}</em>` : ''}</div></button>`).join('')}</div>
        ${premium ? '' : `<button class="go" id="btn-unlock">Unlock Unlimited · ${PRICE}</button>`}
        <button class="ghost" id="btn-today">Back to today</button>
      </section>`;
    screen.querySelector('.modes').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      const m = b.dataset.mode;
      if (!needPremium((HUB_MODES.find((x) => x[0] === m) || [])[2])) return;
      if (m === 'category') return go('cats');
      if (m === 'quick' || m === 'survival' || m === 'typeit') return startExtra(m);
      go(m);
    });
    if (!premium) $('btn-unlock').addEventListener('click', () => openPaywall());
    $('btn-today').addEventListener('click', () => go('run', state.run));
  }
  // True for Unlimited players; everyone else sees the paywall.
  // Straight after the daily ten, when you most want to keep playing: what Unlimited gets you, in one card.
  // The headline answers how your show just went.
  function offerHTML(correct, n, fresh) {
    const head = correct === n ? ['Ten out of ten.', "You're too good for one show a day."]
      : correct >= 7 ? ['What a show.', "Don't let it end here."]
      : correct >= 4 ? ['So close.', 'Want another shot right now?']
      : ['Tough crowd today.', 'Get your practice in before tomorrow.'];
    const modes = [['heart', 'Survival'], ['bolt', 'Quick Ten'], ['swords', 'Duels'], ['keyboard', 'Type It'], ['target', 'Pick a topic'],
      isXmas() ? ['gift', 'Advent quiz'] : ['users', 'Leagues']];
    return `<div class="offer${fresh ? ' fresh' : ''}">
      <div class="offer-top"><span class="offer-tag">TenFold Unlimited</span><span class="offer-live"><i></i>Studio open</span></div>
      <h3>${head[0]} <em>${head[1]}</em></h3>
      <div class="offer-modes">${modes.map(([ic, t]) => `<span>${icon(ic)}${t}</span>`).join('')}</div>
      <p class="offer-more">${fmt(Math.floor(IDX.n / 500) * 500)}+ questions, every mode, every day. No adverts.</p>
      <div class="offer-buy">
        <div class="offer-price"><b>${PRICE}</b><span>once · yours for good</span></div>
        <button class="go offer-btn" id="btn-offer" type="button">Keep playing</button>
      </div>
      <p class="offer-fine">No subscription · 5-day money-back · <button class="link-btn" id="btn-offer-look" type="button">See every game</button></p>
    </div>`;
  }
  function needPremium(what) {
    if (isPremium()) return true;
    openPaywall(what);
    return false;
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
    if (!needPremium()) return;
    if (!BANK) {
      toast('Loading questions…', 1200);
      try { await loadBank(); } catch { toast("Couldn't load the questions. Check your connection and try again.", 3000); return; }
    }
    const extra = {};
    let ids = [];
    if (mode === 'quick') ids = quickIds();
    else if (mode === 'typeit') ids = typeIds();
    else if (mode === 'category') { ids = categoryIds(cat); extra.cat = cat; extra.catName = IDX.cats[cat]; }
    state.extra = newRun(mode, ids, extra);
    track('mode_start', { mode });
    view = 'run';
    run = state.extra;
    stage('seat', true, true);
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
        online.sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') recovering = true; });
        const { data } = await withTimeout(online.sb.auth.getSession(), 10000);
        if (!data.session) {
          const { error } = await withTimeout(online.sb.auth.signInAnonymously(), 12000);
          if (error) throw error;
        }
        online.me = applyMe(await call('get_me'));
        await refreshAccount();
        if (account && online.me && online.me.progress) mergeProgress(online.me.progress);
        if (online.me && online.me.hidden) setTimeout(() => { toast('Other players reported your leaderboard name. Please pick a new one.', 3600); askName(); }, 900);
        renderNameSetting();
        if (recovering) { recovering = false; setTimeout(() => openAccount('reset'), 400); }
        flushTrack();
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
    track('daily_start');
    stage('seat', true, true);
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
      if ($('live-n')) $('live-n').textContent = fmt(n || 0);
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
      if (state.run.mode === 'daily') { state.run.rankInfo = { rank: d.me.rank, total: d.total }; save(); }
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
    $('board-body').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-rep]');
      if (!b || !window.confirm(`Report the name "${b.dataset.rep}" as offensive? If enough players agree, it's hidden.`)) return;
      try { await ensureName(); await call('report_name', { p_name: b.dataset.rep }); b.disabled = true; toast('Thanks. Reported names are hidden when others agree.', 2600); }
      catch (err) { toast(errText(err), 2600); }
    });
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
            ${x.me ? '' : `<button class="rep" data-rep="${esc(x.name)}" aria-label="Report this name" title="Report an offensive name">⚑</button>`}
          </li>`).join('')}</ol>
        ${d.me && !meIn ? `<div class="board-me"><span class="br">${fmt(d.me.rank)}</span><span class="bn"><b>${esc(d.me.name)} (you)</b></span><span class="bv">${unit(d.me)}</span></div>` : ''}
        ${!d.me ? `<p class="fine">${online.me ? "You're not on this board yet." : 'Play the daily ten to get on the board.'}</p>` : ''}`;
    } catch {
      if (body()) body().innerHTML = '<p class="lede">Couldn\'t load the rankings. Check your connection and try again.</p>';
    }
  }

  // ---------- Social and events: share cards, challenges, duels, leagues, advent quiz, pub quiz, missions ----------
  // Duels, the advent quiz and Pub Quiz Night (all part of Unlimited).
  const FREE_MODES = ['duel', 'advent', 'pub']; // modes with their own leaderboard handling (all need Unlimited)
  const SITE = (SHARE_URL || location.origin + location.pathname.replace(/[^/]*$/, '')).replace(/\/$/, '');
  const linkTo = (q) => `${SITE}/?${q}`;
  const myName = () => (online.me && online.me.name) || '';
  const errText = (e) => (e instanceof AppError
    ? (/schema cache|Could not find the function/i.test(e.message) ? 'This feature is being switched on. Try again a little later.' : e.message)
    : "Couldn't connect. Check your connection and try again.");
  const pad2 = (n) => String(n).padStart(2, '0');
  let liveTimer = null;

  async function ensureName() {
    await initOnline();
    if (myName()) return true;
    return askName();
  }
  function startRun(mode, ids, extra) {
    stage('seat', true, true);
    Music.festive = mode === 'advent' || isXmas();
    stage('season', mode === 'advent' || isXmas() ? 'xmas' : null);
    state.extra = newRun(mode, ids, Object.assign({ free: true }, extra));
    track('mode_start', { mode });
    view = 'run';
    run = state.extra;
    sfx('tick');
    renderHeader();
    beginQuestion();
  }
  const back = () => go('run', state.run);
  function bindBack() { const b = $('btn-back'); if (b) b.addEventListener('click', back); }
  function lobby() { stage('mood', 'lobby'); stage('lives', null); stage('hideCases'); Music.energy(0.35); }

  // UK time, for Pub Quiz Night (Fridays 8pm to 10pm) and the advent calendar.
  function ukNow() {
    const p = {};
    for (const x of new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(new Date())) p[x.type] = x.value;
    return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour % 24, min: +p.minute, s: +p.second,
      dow: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday) };
  }
  function inWords(secs) {
    const d = Math.floor(secs / 86400), h = Math.floor((secs % 86400) / 3600), m = Math.floor((secs % 3600) / 60);
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${Math.max(1, m)}m`;
  }
  const isXmas = () => { const u = ukNow(); return u.m === 12 || (run && run.mode === 'advent'); };

  // ---- Sharing
  function shareText(r = run, url = SITE) {
    const correct = r.answers.filter((a) => a.ok).length;
    const grid = r.answers.slice(0, 20).map((a) => (a.ok ? (a.left >= TIME / 2 ? '⚡' : '🟩') : a.k === -1 ? '⬛' : '🟥')).join('');
    let head;
    if (r.mode === 'daily') head = `TenFold #${today + 1}: ${fmt(r.score)} pts (${correct}/10)`;
    else if (r.mode === 'survival') head = `TenFold Survival: ${correct} right, ${fmt(r.score)} pts`;
    else if (r.mode === 'category') head = `TenFold ${r.catName}: ${correct}/${r.ids.length}, ${fmt(r.score)} pts`;
    else if (r.mode === 'advent') head = `TenFold Advent door ${r.door} 🎄: ${correct}/${r.ids.length}, ${fmt(r.score)} pts`;
    else if (r.mode === 'pub') head = `TenFold Pub Quiz Night 🍺: ${correct}/${r.ids.length}, ${fmt(r.score)} pts`;
    else if (r.mode === 'duel') head = `TenFold Duel ⚔️: ${fmt(r.score)} pts (${correct}/10)`;
    else head = `TenFold Quick Ten: ${fmt(r.score)} pts (${correct}/10)`;
    const extra = [r.mode === 'daily' && state.stats.cur > 1 ? `🔥${state.stats.cur}` : '', r.bestCombo >= 3 ? `combo ${r.bestCombo}` : '',
      r.wagerFrac ? `💼${Math.round(r.wagerFrac * 100)}%` : ''].filter(Boolean).join(' · ');
    return `${head}\n${grid}${extra ? '\n' + extra : ''}${url ? '\n' + url : ''}`;
  }
  async function shareLink(url, text) {
    missionEvent('share');
    try {
      if (navigator.share) { await navigator.share({ title: 'TenFold', text, url }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(`${text} ${url}`); toast('Link copied! Paste it to your friends.', 2400); }
    catch { window.prompt('Copy this link and send it to your friends:', url); }
  }
  async function shareResult(r, challenge) {
    const name = myName();
    const url = r.mode === 'daily' && name ? linkTo(`beat=${encodeURIComponent(name)}`)
      : r.mode === 'duel' && r.duel ? linkTo(`duel=${r.duel}`) : SITE;
    if (challenge) return shareLink(url, `🎯 I scored ${fmt(r.score)} on today's TenFold. Same ten questions for everyone. Can you beat me?`);
    missionEvent('share');
    const text = shareText(r, '');
    let blob = null;
    try { blob = await makeCard(r); } catch { /* fall back to text */ }
    const file = blob && typeof File === 'function' ? new File([blob], 'tenfold-score.png', { type: 'image/png' }) : null;
    try {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: `${text}\n${url}` }); return; }
      if (!file && navigator.share) { await navigator.share({ text, url }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    // Computers: show the card with download and copy buttons.
    const full = `${text}\n${url}`;
    $('share-img').hidden = !blob;
    if (blob) { const u = URL.createObjectURL(blob); $('share-img').src = u; $('share-dl').href = u; }
    $('share-dl').hidden = !blob;
    $('share-copy').onclick = async () => {
      try { await navigator.clipboard.writeText(full); toast('Copied! Paste it to your friends.'); } catch { window.prompt('Copy this:', full); }
    };
    hideModals();
    $('modal-share').hidden = false;
  }

  // A story-sized picture of the result (1080 x 1920) for WhatsApp, Instagram and TikTok.
  async function makeCard(r) {
    const W = 1080, H = 1920, c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    try {
      await Promise.race([Promise.all([document.fonts.load('800 120px "Bricolage Grotesque"'), document.fonts.load('700 40px Inter')]),
        new Promise((res) => setTimeout(res, 1500))]);
    } catch { /* system fonts are fine */ }
    const F = (w, px, fam = '"Bricolage Grotesque"') => `${w} ${px}px ${fam}, Inter, system-ui, sans-serif`;
    const correct = r.answers.filter((a) => a.ok).length;
    const xmas = r.mode === 'advent' || isXmas();
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, xmas ? '#2a0a12' : '#0b0f1e'); bg.addColorStop(0.55, xmas ? '#12081a' : '#160b2b'); bg.addColorStop(1, xmas ? '#06200f' : '#0a1a24');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const glow = (x, y, rad, col) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
    glow(W / 2, 820, 720, 'rgba(255,176,32,0.32)');
    glow(120, 160, 520, xmas ? 'rgba(255,60,80,0.22)' : 'rgba(168,107,255,0.25)');
    glow(W - 80, H - 200, 620, xmas ? 'rgba(46,211,154,0.18)' : 'rgba(46,211,154,0.16)');
    // Light beams.
    g.save(); g.globalAlpha = 0.07; g.fillStyle = '#fff';
    for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(W / 2 + (k - 2) * 60, 0); g.lineTo(W / 2 + (k - 2) * 420 - 120, H * 0.62); g.lineTo(W / 2 + (k - 2) * 420 + 120, H * 0.62); g.fill(); }
    g.restore();
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = F(800, 128); g.fillStyle = '#fff';
    const tw = g.measureText('TenFold').width;
    g.fillText('TenFold', W / 2 - 18, 250);
    g.fillStyle = '#ffb020'; g.textAlign = 'left'; g.fillText('.', W / 2 + tw / 2 - 18, 250); g.textAlign = 'center';
    const label = r.mode === 'daily' ? `DAILY TEN  ·  #${today + 1}` : (MODE_LABEL[r.mode] || '').replace(/^[^A-Za-z]+/, '').toUpperCase() + (r.door ? `  ·  DOOR ${r.door}` : '');
    g.font = F(700, 40, 'Inter'); g.fillStyle = 'rgba(255,255,255,0.7)';
    if (g.letterSpacing !== undefined) g.letterSpacing = '6px';
    g.fillText(label, W / 2, 330);
    if (g.letterSpacing !== undefined) g.letterSpacing = '0px';
    // The score.
    const sg = g.createLinearGradient(0, 520, 0, 860); sg.addColorStop(0, '#ffe08a'); sg.addColorStop(1, '#ff9d00');
    g.font = F(800, r.score >= 10000 ? 250 : 290); g.fillStyle = sg;
    g.shadowColor = 'rgba(255,170,0,0.55)'; g.shadowBlur = 60;
    g.fillText(fmt(r.score), W / 2, 820);
    g.shadowBlur = 0;
    g.font = F(700, 46, 'Inter'); g.fillStyle = 'rgba(255,255,255,0.75)';
    g.fillText('POINTS', W / 2, 900);
    // The answers, one tile each.
    const list = r.answers.slice(0, 20), per = 10, size = 76, gap = 16;
    list.forEach((a, k) => {
      const row = Math.floor(k / per), col = k % per, n = Math.min(per, list.length - row * per);
      const x = W / 2 - (n * size + (n - 1) * gap) / 2 + col * (size + gap), y = 990 + row * (size + gap);
      g.fillStyle = a.ok ? (a.left >= TIME / 2 ? '#ffb020' : '#2ed39a') : a.k === -1 ? '#3a3f55' : '#ff4d5e';
      g.beginPath(); if (g.roundRect) g.roundRect(x, y, size, size, 18); else g.rect(x, y, size, size); g.fill();
      if (a.ok && a.left >= TIME / 2) { g.font = F(800, 44, 'Inter'); g.fillStyle = '#3a2400'; g.fillText('⚡', x + size / 2, y + size / 2 + 16); }
    });
    let y = 1000 + Math.ceil(list.length / per) * (size + gap) + 90;
    const lines = [];
    lines.push(`${r.mode === 'survival' ? correct : `${correct}/${r.ids.length}`} right${r.bestCombo >= 3 ? `  ·  🔥 combo ${r.bestCombo}` : ''}`);
    if (r.wagerFrac) lines.push(`💼 Picked the ${Math.round(r.wagerFrac * 100)}% case`);
    if (r.rankInfo && r.rankInfo.total > 1) lines.push(`🏆 #${fmt(r.rankInfo.rank)} of ${fmt(r.rankInfo.total)} today  ·  Top ${Math.max(1, Math.round((r.rankInfo.rank / r.rankInfo.total) * 100))}%`);
    if (r.mode === 'daily' && state.stats.cur > 1) lines.push(`🔥 ${state.stats.cur}-day streak`);
    g.font = F(700, 50, 'Inter'); g.fillStyle = '#fff';
    for (const l of lines) { g.fillText(l, W / 2, y); y += 84; }
    // Call to action.
    g.font = F(800, 92); g.fillStyle = '#fff';
    g.fillText(r.mode === 'duel' ? 'Your move.' : 'Can you beat me?', W / 2, H - 330);
    const url = SITE.replace(/^https?:\/\//, '');
    g.font = F(700, 48, 'Inter');
    const uw = g.measureText(url).width + 100;
    g.fillStyle = '#ffb020';
    g.beginPath(); if (g.roundRect) g.roundRect(W / 2 - uw / 2, H - 260, uw, 104, 52); else g.rect(W / 2 - uw / 2, H - 260, uw, 104); g.fill();
    g.fillStyle = '#1a1100'; g.fillText(url, W / 2, H - 192);
    return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('no image'))), 'image/png'));
  }

  // ---- "Beat my score" links: tenfoldonline.com/?beat=Name
  const beatToday = () => {
    const b = state.beat;
    return b && b.day === today && b.name && b.name.toLowerCase() !== myName().toLowerCase() ? b : null;
  };
  async function refreshBeat() {
    const b = beatToday();
    if (!b || !ONLINE) return;
    try {
      await initOnline();
      const c = await call('challenge_score', { p_name: b.name, p_day: today });
      if (!c) { state.beat = null; save(); return; }
      Object.assign(b, c); save();
      const el = $('beat-banner');
      if (el) el.innerHTML = beatBannerHTML(b);
    } catch { /* the banner is optional */ }
  }
  const beatBannerHTML = (b) => (b.finished
    ? `🎯 <b>${esc(b.name)}</b> scored <b>${fmt(b.score)}</b> today (${b.correct}/10). Can you beat that?`
    : `🎯 <b>${esc(b.name)}</b> challenged you to today's ten. Get your score in first!`);
  function vsHTML(a, b, verdict) {
    const side = (x) => `<div class="vs-side ${x.win ? 'win' : ''}"><span>${esc(x.name)}${x.win ? ' 👑' : ''}</span><b>${x.score == null ? '—' : fmt(x.score)}</b><small>${x.sub || ''}</small></div>`;
    return `<div class="vs">${side(a)}<div class="vs-mid">VS</div>${side(b)}</div>${verdict ? `<p class="vs-verdict">${verdict}</p>` : ''}`;
  }
  async function beatCard(r, fresh) {
    const b = beatToday();
    if (!b) return;
    await refreshBeat();
    const el = $('special-card');
    if (!el) return;
    const mine = { name: myName() || 'You', score: r.score, sub: `${r.answers.filter((a) => a.ok).length}/10` };
    if (!b.finished) {
      el.innerHTML = `${vsHTML(mine, { name: b.name, score: null, sub: 'not played yet' }, `${esc(b.name)} hasn't finished today's ten yet.`)}
        <button class="ghost" id="btn-beat-tell">Send ${esc(b.name)} your score</button>`;
    } else {
      const diff = r.score - b.score;
      mine.win = diff > 0;
      el.innerHTML = vsHTML(mine, { name: b.name, score: b.score, sub: `${b.correct}/10`, win: diff < 0 },
        diff > 0 ? `You beat ${esc(b.name)} by <b>${fmt(diff)}</b> points! 🎉` : diff < 0 ? `${esc(b.name)} wins by <b>${fmt(-diff)}</b>. Rematch tomorrow?` : 'A dead heat!')
        + `<button class="ghost" id="btn-beat-tell">${diff > 0 ? `Tell ${esc(b.name)} you won` : `Send ${esc(b.name)} your score`}</button>`;
      if (fresh && diff > 0) { hostSay('beatWin'); confetti(); }
    }
    $('btn-beat-tell').addEventListener('click', () => shareResult(r, true));
  }

  // ---- Missions: three a day, for XP and a streak shield.
  const MISSIONS = {
    right15: ['✅', 'Answer 15 questions right', 15],
    right8: ['✅', 'Get 8 or more right in the daily ten', 8],
    fast3: ['⚡', 'Answer 3 right in under 5 seconds', 3],
    combo5: ['🔥', 'Hit a 5-answer combo', 1],
    rounds2: ['🔁', 'Finish 2 rounds of any kind', 2],
    duel: ['⚔️', 'Play a duel', 1],
    score6k: ['💰', 'Score 6,000+ in one round', 1],
    nolife: ['🧘', 'Finish a round without lifelines', 1],
    share: ['📣', 'Share a result or challenge a friend', 1],
    league: ['👥', 'Check a league table', 1],
  };
  const MISSION_ICON = { right15: 'check', right8: 'check', fast3: 'bolt', combo5: 'flame', rounds2: 'infinity', duel: 'swords', score6k: 'trophy', nolife: 'shield', share: 'share', league: 'users' };
  const FREE_MISSIONS = ['fast3', 'combo5', 'nolife', 'share', 'right8', 'score6k'];
  function missionsToday() {
    const premium = isPremium();
    if (!state.missions || state.missions.day !== today || state.missions.premium !== premium) {
      const pool = premium ? Object.keys(MISSIONS).filter((id) => id !== 'right8') : FREE_MISSIONS;
      const keep = state.missions && state.missions.day === today ? state.missions.prog : {};
      state.missions = { day: today, premium, ids: shuffled(pool, today * 977 + 3).slice(0, 3), prog: keep, claimed: false };
    }
    return state.missions;
  }
  function missionEvent(id, n = 1) {
    if (id === 'share') track('share', { mode: run && run.mode });
    const m = missionsToday();
    if (!m.ids.includes(id)) return;
    const goal = MISSIONS[id][2], before = m.prog[id] || 0;
    if (before >= goal) return;
    m.prog[id] = Math.min(goal, before + n);
    if (m.prog[id] >= goal) {
      state.stats.xp += 50;
      setTimeout(() => { toast(`${MISSIONS[id][0]} Mission complete! +50 XP`, 2200); sfx('badge'); }, 700);
      if (!m.claimed && m.ids.every((x) => (m.prog[x] || 0) >= MISSIONS[x][2])) {
        m.claimed = true;
        if (state.stats.shields < 2) { state.stats.shields++; setTimeout(() => toast('🎯 All three missions done! You earned a streak shield 🛡️', 3200), 3000); }
        else { state.stats.xp += 150; setTimeout(() => toast('🎯 All three missions done! +150 bonus XP', 3200), 3000); }
        if (!state.badges.missions) state.badges.missions = Date.now();
      }
      renderHeader();
    }
    save();
  }
  function missionsHTML() {
    const m = missionsToday(), done = m.ids.filter((x) => (m.prog[x] || 0) >= MISSIONS[x][2]).length;
    return `<div class="missions"><div class="m-head"><b>Today's missions</b><span>${done}/3 · finish all 3 for a 🛡️ streak shield</span></div>
      ${m.ids.map((id) => {
        const [ico, text, goal] = MISSIONS[id], p = Math.min(goal, m.prog[id] || 0);
        return `<div class="m-row ${p >= goal ? 'done' : ''}"><i>${p >= goal ? icon('check') : icon(MISSION_ICON[id] || 'target')}</i><span>${text}</span><em>${goal > 1 ? `${p}/${goal}` : p >= goal ? 'Done' : ''}</em><u style="width:${(p / goal) * 100}%"></u></div>`;
      }).join('')}</div>`;
  }

  // ---- Reminders: a calendar event with an alert, so phones remind you without an app.
  function downloadIcs(kind) {
    const now = new Date(), start = new Date();
    start.setHours(kind === 'pub' ? 20 : 19, 0, 0, 0);
    if (kind === 'pub') start.setDate(start.getDate() + ((5 - start.getDay() + 7) % 7));
    else if (start < now) start.setDate(start.getDate() + 1);
    const dt = (d) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}T${pad2(d.getHours())}${pad2(d.getMinutes())}00`;
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const title = kind === 'pub' ? '🍺 TenFold Pub Quiz Night' : '🔥 TenFold: keep your streak alive';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TenFold//Reminders//EN', 'BEGIN:VEVENT',
      `UID:tenfold-${kind}-${Date.now()}@tenfoldonline.com`, `DTSTAMP:${stamp}`, `DTSTART:${dt(start)}`, 'DURATION:PT15M',
      `RRULE:FREQ=${kind === 'pub' ? 'WEEKLY' : 'DAILY'}`, `SUMMARY:${title}`, `URL:${SITE}/`,
      `DESCRIPTION:${kind === 'pub' ? 'Live quiz with everyone from 8pm to 10pm UK time.' : 'Ten questions. One shot. Play your daily ten.'} ${SITE}/`,
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${title}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = kind === 'pub' ? 'tenfold-pub-quiz.ics' : 'tenfold-daily-reminder.ics';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    toast('Open the file to add the reminder to your calendar 📅', 2800);
  }

  // ---- 1v1 duels
  let duelView = null;
  function idsFromHashes(qs) {
    const want = new Set(qs), found = new Map();
    for (let i = 0; i < ROWS.length && found.size < want.size; i++) { const h = qHash(i); if (want.has(h) && !found.has(h)) found.set(h, i); }
    const ids = qs.map((h) => found.get(h));
    return ids.some((x) => x == null) ? null : ids;
  }
  function duelOutcome(d) {
    const me = d.you === 2 ? d.p2 : d.you === 1 ? d.p1 : null, them = d.you === 2 ? d.p1 : d.you === 1 ? d.p2 : d.p1;
    if (!me || !me.done) return { state: 'play', me, them };
    if (!them || !them.done) return { state: 'wait', me, them };
    return { state: me.score > them.score ? 'won' : me.score < them.score ? 'lost' : 'draw', me, them };
  }
  function countDuel(d) {
    const o = duelOutcome(d);
    state.duelsCounted = state.duelsCounted || {};
    if (o.state !== 'won' || state.duelsCounted[d.code]) return;
    state.duelsCounted[d.code] = 1;
    state.stats.duelsWon = (state.stats.duelsWon || 0) + 1;
    if (state.stats.duelsWon >= 5 && !state.badges.duelist) { state.badges.duelist = Date.now(); toast('⚔️ New badge: Duelist', 2600); }
    save();
  }
  function duelResultHTML(d, fresh) {
    const o = duelOutcome(d);
    if (o.state === 'wait') {
      return `<div class="vs-head">⚔️ Duel ${esc(d.code)}</div>
        ${vsHTML({ name: o.me.name, score: o.me.score, sub: `${o.me.correct}/10` }, { name: o.them ? o.them.name : 'Your friend', score: null, sub: o.them ? 'playing now…' : 'waiting' })}
        <p class="fine">${o.them ? `${esc(o.them.name)} took your duel. Their score appears here when they finish.` : 'Send the link. The first friend to open it plays the same ten questions.'}</p>
        <button class="go" data-duel-share="${esc(d.code)}" data-score="${o.me.score}">⚔️ Send the duel link</button>`;
    }
    const win = o.state === 'won', lost = o.state === 'lost';
    return `<div class="vs-head">⚔️ Duel ${esc(d.code)}</div>
      ${vsHTML({ name: o.me.name, score: o.me.score, sub: `${o.me.correct}/10`, win }, { name: o.them.name, score: o.them.score, sub: `${o.them.correct}/10`, win: lost },
        win ? `You win by <b>${fmt(o.me.score - o.them.score)}</b>! 🎉` : lost ? `${esc(o.them.name)} wins by <b>${fmt(o.them.score - o.me.score)}</b>.` : "It's a draw!")}
      <button class="go" data-rematch="1">⚔️ ${lost ? 'Rematch' : 'New duel'}</button>`;
  }
  function bindDuelButtons(root) {
    root.addEventListener('click', (e) => {
      const s = e.target.closest('[data-duel-share]');
      if (s) shareLink(linkTo(`duel=${s.dataset.duelShare}`), `⚔️ I scored ${fmt(+s.dataset.score)} on TenFold. Same ten questions, can you beat me?`);
      if (e.target.closest('[data-rematch]')) newDuel();
      const p = e.target.closest('[data-play-duel]');
      if (p && duelView) playDuel(duelView);
    });
  }
  async function newDuel() {
    if (!needPremium('Duels')) return;
    if (!ONLINE) return toast('Duels need an internet connection');
    try {
      if (!(await ensureName())) return;
      await loadBank();
      const ids = quickIds(), seed = (Math.random() * 1e9) | 0;
      const d = await call('duel_create', { p_qs: ids.map(qHash), p_seed: seed });
      startRun('duel', ids, { seed, duel: d.code, duelYou: 1 });
    } catch (e) { toast(errText(e), 2800); }
  }
  async function playDuel(d) {
    if (!needPremium('Duels')) return;
    try {
      if (!(await ensureName())) return;
      await loadBank();
      if (d.you !== 1) d = await call('duel_accept', { p_code: d.code });
    } catch (e) { return toast(errText(e), 2800); }
    const ids = idsFromHashes(d.qs);
    if (!ids) return toast('This duel needs the newest TenFold. Reload the page and try again.', 3200);
    const opp = d.you === 1 ? null : d.p1;
    startRun('duel', ids, { seed: d.seed, duel: d.code, duelYou: d.you === 1 ? 1 : 2, opp: opp && opp.name, oppScore: opp && opp.done ? opp.score : null });
  }
  async function openDuel(code) {
    duelView = { loading: true, code };
    go('duel');
    try {
      await initOnline();
      const d = await call('duel_get', { p_code: code });
      duelView = d || { missing: true, code };
    } catch (e) { duelView = { error: errText(e), code }; }
    if (view === 'duel') render();
  }
  function renderDuel() {
    lobby();
    const d = duelView || { missing: true };
    let body;
    if (d.loading) body = '<p class="fine">Loading the duel…</p>';
    else if (d.missing || d.error) body = `<p class="lede">${d.error ? esc(d.error) : "We couldn't find that duel. Check the link, or start your own."}</p><button class="go" data-rematch="1">⚔️ Start a duel</button>`;
    else {
      const o = duelOutcome(d);
      if (o.state === 'play') {
        const host = d.p1;
        body = d.you === 1
          ? `<h2 class="hub-title">Your duel is ready.</h2><p class="lede">Play your ten questions, then send the link to a friend.</p><button class="go" data-play-duel="1">⚔️ Play my duel</button>`
          : `<h2 class="hub-title">${esc(host.name)} challenged you!</h2>
            <p class="lede">Same ten questions. Higher score wins.${isPremium() ? '' : ' Duels are part of TenFold Unlimited.'}</p>
            ${host.done ? vsHTML({ name: host.name, score: host.score, sub: `${host.correct}/10` }, { name: myName() || 'You', score: null, sub: 'your turn' }) : ''}
            <button class="go" data-play-duel="1">⚔️ Accept the duel</button>`;
      } else {
        countDuel(d);
        body = duelResultHTML(d);
      }
    }
    screen.innerHTML = `<section class="hub social"><div class="eyebrow">1v1 duel</div>${body}
      <button class="ghost" id="btn-duels">All my duels</button><button class="ghost" id="btn-back">Home</button></section>`;
    bindDuelButtons(screen.querySelector('.social'));
    $('btn-duels').addEventListener('click', () => go('duels'));
    bindBack();
  }
  async function duelCard(r, fresh) {
    const el = () => $('special-card');
    const correct = r.answers.filter((a) => a.ok).length;
    if (r.submit !== 'done') {
      el().innerHTML = '<p class="fine">Sending your score…</p>';
      try {
        await initOnline();
        r.duelResult = await call('duel_submit', { p_code: r.duel, p_score: r.score, p_correct: correct, p_answers: r.answers.map((a) => a.ok) });
        r.submit = 'done';
        save();
      } catch (e) {
        if (el()) { el().innerHTML = `<p class="fine">${esc(errText(e))}</p><button class="ghost" id="btn-retry-special">Try again</button>`; $('btn-retry-special').addEventListener('click', () => duelCard(r, fresh)); }
        return;
      }
    }
    if (!el()) return;
    const d = r.duelResult, o = duelOutcome(d);
    countDuel(d);
    el().innerHTML = duelResultHTML(d, fresh);
    bindDuelButtons(el());
    if (fresh) {
      hostSay(o.state === 'won' ? 'duelWin' : o.state === 'lost' ? 'duelLose' : 'duelSent');
      if (o.state === 'won') confetti();
    }
  }
  async function renderDuels() {
    lobby();
    screen.innerHTML = `<section class="hub social"><div class="eyebrow">1v1 duels · Unlimited</div>
      <h2 class="hub-title">Duel a friend.</h2>
      <p class="lede">Play ten questions, then send the link. Your friend plays the same ten. Higher score wins.</p>
      <button class="go" id="btn-new-duel">⚔️ Start a new duel</button>
      <div class="duel-list" id="duel-list">${ONLINE ? '<p class="fine">Loading your duels…</p>' : '<p class="fine">Duels need the online version.</p>'}</div>
      <button class="ghost" id="btn-back">Back</button></section>`;
    $('btn-new-duel').addEventListener('click', newDuel);
    bindBack();
    if (!ONLINE) return;
    let list = [];
    try { await initOnline(); list = await call('my_duels'); } catch (e) { if ($('duel-list')) $('duel-list').innerHTML = `<p class="fine">${esc(errText(e))}</p>`; return; }
    const box = $('duel-list');
    if (!box) return;
    if (!list.length) { box.innerHTML = '<p class="fine">No duels yet. Start one and send it to your group chat!</p>'; return; }
    list.forEach(countDuel);
    box.innerHTML = list.map((d) => {
      const o = duelOutcome(d), label = { won: 'Won', lost: 'Lost', draw: 'Draw', wait: 'Waiting', play: 'Your turn' }[o.state];
      const opp = o.them && o.them.name ? o.them.name : 'Waiting for a friend';
      return `<button class="duel-row" data-code="${esc(d.code)}"><span class="dr-vs">vs ${esc(opp)}</span>
        <span class="dr-score">${o.me && o.me.done ? fmt(o.me.score) : '—'} : ${o.them && o.them.done ? fmt(o.them.score) : '—'}</span>
        <span class="dr-state ${o.state}">${label}</span></button>`;
    }).join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-code]');
      if (b) { duelView = list.find((x) => x.code === b.dataset.code); go('duel'); }
    });
  }

  // ---- Friend leagues
  let leagueCode = null, leagueJoinInfo = null;
  async function renderLeagues() {
    lobby();
    screen.innerHTML = `<section class="hub social"><div class="eyebrow">Friend leagues</div>
      <h2 class="hub-title">Play with your crew.</h2>
      <p class="lede">Make a league, drop the code in your group chat, and battle on the daily ten. The table resets every Monday, and last week's winner wears the 👑.</p>
      <div class="lg-list" id="lg-list">${ONLINE ? '<p class="fine">Loading your leagues…</p>' : '<p class="fine">Leagues need the online version.</p>'}</div>
      <form class="inline-form" id="lg-create"><input id="lg-name" maxlength="24" placeholder="New league name" aria-label="League name" /><button class="go small" type="submit">Create</button></form>
      <form class="inline-form" id="lg-join"><input id="lg-code" maxlength="6" placeholder="Join with a code" autocapitalize="characters" autocomplete="off" aria-label="League code" /><button class="ghost small" type="submit">Join</button></form>
      <p class="form-error" id="lg-error"></p>
      <button class="ghost" id="btn-back">Back</button></section>`;
    bindBack();
    const fail = (e) => { if ($('lg-error')) $('lg-error').textContent = errText(e); };
    $('lg-create').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!needPremium('Leagues')) return;
      try {
        if (!(await ensureName())) return;
        const l = await call('league_create', { p_name: $('lg-name').value });
        toast(`League created! Code ${l.code}`, 2600);
        leagueCode = l.code; go('league');
      } catch (err) { fail(err); }
    });
    $('lg-join').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!needPremium('Leagues')) return;
      try {
        if (!(await ensureName())) return;
        const l = await call('league_join', { p_code: $('lg-code').value });
        toast(`You joined ${l.name}!`, 2200);
        leagueCode = l.code; go('league');
      } catch (err) { fail(err); }
    });
    if (!ONLINE) return;
    try {
      await initOnline();
      const list = await call('my_leagues', { p_day: today });
      const box = $('lg-list');
      if (!box) return;
      box.innerHTML = list.length ? list.map((l) => `<button class="lg-row" data-league="${esc(l.code)}"><b>${esc(l.name)}</b><span>${l.members} ${l.members === 1 ? 'player' : 'players'} · ${esc(l.code)}</span><i>›</i></button>`).join('')
        : '<p class="fine">You\'re not in a league yet. Create one below and invite your friends.</p>';
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-league]'); if (b) { leagueCode = b.dataset.league; go('league'); } });
    } catch (e) { if ($('lg-list')) $('lg-list').innerHTML = `<p class="fine">${esc(errText(e))}</p>`; }
  }
  async function renderLeague() {
    lobby();
    screen.innerHTML = `<section class="hub social"><div class="eyebrow">League · ${esc(leagueCode || '')}</div>
      <h2 class="hub-title" id="lg-title">Loading…</h2><p class="fine" id="lg-sub"></p>
      <div class="board-body" id="lg-table"></div>
      <button class="go" id="btn-invite">📣 Invite friends</button>
      <div class="two"><button class="ghost" id="btn-leagues">My leagues</button><button class="ghost" id="btn-leave">Leave league</button></div>
      <button class="ghost" id="btn-back">Home</button></section>`;
    bindBack();
    $('btn-leagues').addEventListener('click', () => go('leagues'));
    let d;
    try { await initOnline(); d = await call('league_table', { p_code: leagueCode, p_day: today }); }
    catch (e) { if ($('lg-title')) $('lg-title').textContent = errText(e); return; }
    if (!$('lg-table')) return;
    missionEvent('league');
    $('lg-title').textContent = d.name;
    $('lg-sub').innerHTML = `This week's table · ${d.days_left === 0 ? 'ends tonight' : `${d.days_left + 1} days left`}${d.champion ? ` · 👑 Last week: <b>${esc(d.champion.name)}</b>` : ''}`;
    $('lg-table').innerHTML = `<ol class="board-list">${d.rows.map((x) => `
      <li class="${x.me ? 'me' : ''} ${x.rank <= 3 ? 'top' : ''}"><span class="br">${MEDAL[x.rank - 1] || x.rank}</span>
        <span class="bn"><b>${esc(x.name)}${x.champ ? ' 👑' : ''}${x.me ? ' (you)' : ''}</b><small>${x.today != null ? `Today ${fmt(x.today)}` : 'Not played today'} · ${x.games} ${x.games === 1 ? 'day' : 'days'}</small></span>
        <span class="bv">${fmt(x.value)}</span></li>`).join('')}</ol>
      ${d.rows.length < 2 ? '<p class="fine">Invite your friends: a league needs rivals!</p>' : ''}`;
    if (d.champion && d.champion.name === myName() && !state.badges.crown) { state.badges.crown = Date.now(); save(); toast('👑 New badge: League champion!', 3000); }
    $('btn-invite').addEventListener('click', () => shareLink(linkTo(`league=${d.code}`), `Join my TenFold league "${d.name}"! Daily trivia, weekly table, and the winner gets the crown 👑 Code: ${d.code}`));
    $('btn-leave').addEventListener('click', async () => {
      if (!window.confirm(`Leave ${d.name}?`)) return;
      try { await call('league_leave', { p_code: d.code }); toast('You left the league'); go('leagues'); } catch (e) { toast(errText(e)); }
    });
  }
  function renderLeagueJoin() {
    lobby();
    const l = leagueJoinInfo;
    screen.innerHTML = `<section class="hub social"><div class="eyebrow">League invite</div>
      ${!l ? '<p class="fine">Loading the invite…</p>' : l.missing ? '<h2 class="hub-title">League not found.</h2><p class="lede">Check the link, or make your own league.</p>'
        : `<h2 class="hub-title">Join ${esc(l.name)}?</h2><p class="lede">${l.members} ${l.members === 1 ? 'player' : 'players'} so far. Your daily ten scores count towards the weekly table. The winner gets the 👑.</p>
           <button class="go" id="btn-join-league">👥 Join the league</button>`}
      <button class="ghost" id="btn-back">Home</button></section>`;
    bindBack();
    if ($('btn-join-league')) $('btn-join-league').addEventListener('click', async () => {
      if (!needPremium('Leagues')) return;
      try {
        if (!(await ensureName())) return;
        await call('league_join', { p_code: l.code });
        toast(`You joined ${l.name}!`, 2200);
        leagueCode = l.code; go('league');
      } catch (e) { toast(errText(e), 2800); }
    });
  }
  async function openLeagueLink(code) {
    leagueJoinInfo = null;
    go('leaguejoin');
    try {
      await initOnline();
      const l = await call('league_info', { p_code: code });
      if (l && l.member) { leagueCode = l.code; return go('league'); }
      leagueJoinInfo = l || { missing: true };
    } catch { leagueJoinInfo = { missing: true }; }
    if (view === 'leaguejoin') render();
  }

  // ---- Event leaderboards (advent and pub quiz)
  async function eventBoardHTML(event, limit = 10) {
    const d = await call('event_board', { p_event: event, p_limit: limit });
    if (!d.rows.length) return '<p class="fine">No scores yet. Be the first!</p>';
    return `<p class="fine">${fmt(d.total)} ${d.total === 1 ? 'player' : 'players'}</p><ol class="board-list">${d.rows.map((x) => `
      <li class="${x.me ? 'me' : ''} ${x.rank <= 3 ? 'top' : ''}"><span class="br">${MEDAL[x.rank - 1] || x.rank}</span>
      <span class="bn"><b>${esc(x.name)}${x.me ? ' (you)' : ''}</b><small>${x.correct} right${x.games > 1 ? ` · ${x.games} doors` : ''}</small></span>
      <span class="bv">${fmt(x.value)}</span></li>`).join('')}</ol>
      ${d.me && !d.rows.some((x) => x.me) ? `<div class="board-me"><span class="br">${fmt(d.me.rank)}</span><span class="bn"><b>${esc(d.me.name)} (you)</b></span><span class="bv">${fmt(d.me.value)}</span></div>` : ''}`;
  }
  async function fillBoard(elId, event, live) {
    const paint = async () => {
      const el = $(elId);
      if (!el) { clearInterval(liveTimer); return; }
      try { await initOnline(); const html = await eventBoardHTML(event); if ($(elId)) $(elId).innerHTML = html; }
      catch { if ($(elId) && !$(elId).innerHTML) $(elId).innerHTML = '<p class="fine">Couldn\'t load the leaderboard.</p>'; }
    };
    await paint();
    if (live) { clearInterval(liveTimer); liveTimer = setInterval(paint, 15000); }
  }
  async function eventCard(r) {
    const el = () => $('special-card');
    const correct = r.answers.filter((a) => a.ok).length;
    if (r.preview) {
      el().innerHTML = `<p class="fine">${r.mode === 'pub' ? 'Practice round, not counted. Pub Quiz Night is live on Fridays, 8pm to 10pm UK time.' : `Owner preview, not counted. Door ${r.door} opens for everyone on ${r.door} December.`}</p>`;
      return;
    }
    if (r.submit !== 'done') {
      el().innerHTML = '<p class="fine">Sending your score…</p>';
      try {
        if (!(await ensureName())) { el().innerHTML = '<p class="fine">Pick a leaderboard name to get on the board.</p>'; return; }
        await call('event_submit', { p_event: r.event, p_score: r.score, p_correct: correct });
        r.submit = 'done';
        save();
      } catch (e) {
        if (!el()) return;
        el().innerHTML = `<p class="fine">${esc(errText(e))}</p>${/closed/i.test(e.message) ? '' : '<button class="ghost" id="btn-retry-special">Try again</button>'}`;
        if ($('btn-retry-special')) $('btn-retry-special').addEventListener('click', () => eventCard(r));
        return;
      }
    }
    if (!el()) return;
    el().innerHTML = `<div class="vs-head">${r.mode === 'pub' ? '🍺 Tonight\'s live leaderboard' : '🎄 Advent leaderboard (all doors)'}</div><div id="event-board"></div>`;
    fillBoard('event-board', r.mode === 'pub' ? r.event : `advent-${ADVENT_YEAR}-*`, r.mode === 'pub');
  }
  function renderSpecialCard(r, fresh) {
    if (r.mode === 'daily') return beatCard(r, fresh);
    if (r.mode === 'duel') return duelCard(r, fresh);
    return eventCard(r);
  }
  function afterSpecial(r) {
    if (r.mode === 'pub' && !r.preview) state.pubPlayed = Object.assign({}, state.pubPlayed, { [r.event]: r.score });
    if (r.mode === 'advent' && !r.preview) state.advent = Object.assign({}, state.advent, { [r.door]: r.score });
    if (r.mode === 'duel') missionEvent('duel');
    r.submit = 'pending';
  }

  // ---- Friday Pub Quiz Night: 15 questions, the same for everyone, live from 8pm to 10pm UK time.
  function pubInfo() {
    const u = ukNow(), secs = u.h * 3600 + u.min * 60 + u.s;
    const live = u.dow === 5 && u.h >= 20 && u.h < 22;
    let until = ((5 - u.dow + 7) % 7) * 86400 + 20 * 3600 - secs;
    if (until <= 0 && !live) until += 7 * 86400;
    return { live, event: `pub-${u.y}-${pad2(u.m)}-${pad2(u.d)}`, until, endsIn: live ? 22 * 3600 - secs : 0 };
  }
  function pubIds(event) {
    const r = rng(parseInt(textHash(event), 36) | 0), used = new Set(), ids = [];
    for (const [tier, n] of [[0, 5], [1, 6], [2, 4]]) {
      const pool = [];
      for (let i = 0; i < ROWS.length; i++) if (ROWS[i][1] === tier && ROWS[i][2]) pool.push(i);
      for (let k = 0; k < n && pool.length > n; k++) {
        let id;
        do { id = pool[Math.floor(r() * pool.length)]; } while (used.has(id));
        used.add(id); ids.push(id);
      }
    }
    return ids;
  }
  async function startPub(preview) {
    if (!needPremium('Pub Quiz Night')) return;
    const p = pubInfo();
    if (!BANK) { toast('Loading questions…', 1200); try { await loadBank(); } catch { return toast("Couldn't load the questions. Check your connection."); } }
    if (!preview) {
      if (state.pubPlayed && state.pubPlayed[p.event] != null) return toast("You've played tonight. Watch the live leaderboard!");
      try { if (!(await ensureName())) return; } catch (e) { return toast(errText(e)); }
    }
    const event = preview ? `practice-${Date.now()}` : p.event;
    startRun('pub', preview ? quickIds().concat(quickIds()).slice(0, 15) : pubIds(event), { event, preview: !!preview, seed: parseInt(textHash(event), 36) | 0 });
  }
  function renderPub() {
    lobby();
    stage('mood', 'final');
    const p = pubInfo(), played = state.pubPlayed && state.pubPlayed[p.event] != null;
    screen.innerHTML = `<section class="hub social pub"><div class="eyebrow">Every Friday · 8pm to 10pm UK time</div>
      <h2 class="hub-title">🍺 Pub Quiz Night</h2>
      ${p.live ? `<div class="live-pill"><i></i>LIVE NOW · ends in ${inWords(p.endsIn)}</div>`
        : `<div class="countdown-big"><span>Doors open in</span><b>${inWords(p.until)}</b></div>`}
      <p class="lede">Fifteen questions, the same for everyone, with a live leaderboard. One go each. Part of Unlimited.</p>
      ${p.live ? (played ? `<p class="fine">You've played tonight: <b>${fmt(state.pubPlayed[p.event])}</b> points.</p>` : '<button class="go" id="btn-pub-play">🍺 Play tonight\'s quiz</button>')
        : `<button class="go" id="btn-pub-cal">📅 Remind me on Fridays</button>${isPremium() ? '<button class="ghost" id="btn-pub-practice">Practice round (not counted)</button>' : ''}`}
      ${p.live ? '<div class="vs-head">Live leaderboard</div><div id="pub-board"><p class="fine">Loading…</p></div>' : ''}
      <button class="ghost" id="btn-back">Back</button></section>`;
    bindBack();
    if ($('btn-pub-play')) $('btn-pub-play').addEventListener('click', () => startPub(false));
    if ($('btn-pub-cal')) $('btn-pub-cal').addEventListener('click', () => downloadIcs('pub'));
    if ($('btn-pub-practice')) $('btn-pub-practice').addEventListener('click', () => startPub(true));
    if (p.live && ONLINE) fillBoard('pub-board', p.event, true);
  }

  // ---- The Christmas advent quiz: a door a day, 1 to 24 December, five Christmas questions behind each.
  const ADVENT_YEAR = 2026;
  function adventInfo() {
    const u = ukNow(), owner = state.premium && state.premium.role === 'owner';
    const inDec = u.y === ADVENT_YEAR && u.m === 12;
    const openTo = inDec ? Math.min(24, u.d) : 0;
    const before = u.y < ADVENT_YEAR || (u.y === ADVENT_YEAR && u.m < 12);
    const start = Date.UTC(ADVENT_YEAR, 11, 1, 0, 0, 0); // midnight UK (GMT in winter)
    return { openTo, before, over: !inDec && !before, owner, untilStart: Math.max(0, Math.floor((start - Date.now()) / 1000)) };
  }
  async function startAdvent(door) {
    if (!needPremium('The advent quiz')) return;
    const a = adventInfo(), preview = door > a.openTo;
    if (preview && !a.owner) return toast(`Door ${door} opens on ${door} December`);
    if (!preview && state.advent && state.advent[door] != null) return toast(`You've opened door ${door}. Come back for the next one!`);
    try { if (!window.ADVENT) await loadScript('advent.js'); } catch { return toast("Couldn't load the questions. Check your connection."); }
    if (!preview && ONLINE) { try { if (!(await ensureName())) return; } catch (e) { return toast(errText(e)); } }
    const rows = window.ADVENT[door - 1].map(([tier, q, c, w1, w2, w3]) => ['Christmas', tier, 1, q, c, w1, w2, w3]);
    startRun('advent', rows.map((_, k) => k), { qs: rows, door, event: `advent-${ADVENT_YEAR}-${door}`, preview, seed: door * 7717 + 11 });
  }
  function renderAdvent() {
    lobby();
    const a = adventInfo(), done = state.advent || {};
    const doors = Array.from({ length: 24 }, (_, k) => {
      const n = k + 1, played = done[n] != null, open = n <= a.openTo;
      const cls = played ? 'played' : open ? 'open' : 'locked';
      return `<button class="door ${cls}" data-door="${n}" ${!open && !played && !a.owner ? 'aria-disabled="true"' : ''}>
        <b>${n}</b><span>${played ? fmt(done[n]) : open ? 'Open me' : '🔒'}</span></button>`;
    }).join('');
    screen.innerHTML = `<section class="hub social advent"><div class="eyebrow">1 to 24 December · Unlimited</div>
      <h2 class="hub-title">🎄 The TenFold Advent Quiz</h2>
      ${a.before ? `<div class="countdown-big"><span>The first door opens in</span><b>${inWords(a.untilStart)}</b></div>` : ''}
      <p class="lede">A new door every day with five Christmas questions. Missed one? Late doors stay open all December. Open all 24 for the 🎄 badge.</p>
      ${a.owner && a.before ? '<p class="fine">Owner preview: you can try every door now. Preview scores are not counted.</p>' : ''}
      <div class="doors">${doors}</div>
      <div class="vs-head">Advent leaderboard</div><div id="advent-board">${ONLINE ? '<p class="fine">Loading…</p>' : ''}</div>
      <button class="ghost" id="btn-back">Back</button></section>`;
    bindBack();
    screen.querySelector('.doors').addEventListener('click', (e) => { const b = e.target.closest('[data-door]'); if (b) startAdvent(+b.dataset.door); });
    if (ONLINE) fillBoard('advent-board', `advent-${ADVENT_YEAR}-*`, false);
  }

  // ---- The home screen's extras
  function featuresHTML() {
    const p = pubInfo(), a = adventInfo(), lk = isPremium() ? '' : ` ${icon('lock', 'dim')}`;
    const adventSub = a.before ? `Starts 1 Dec · ${inWords(a.untilStart)}` : a.over ? 'See you next Christmas' : `Door ${a.openTo} is open!`;
    return `<div class="features">
      <button class="feat" data-feat="duels"><i>${icon('swords')}</i><b>Duel a friend${lk}</b><span>Same ten questions, head to head</span></button>
      <button class="feat" data-feat="leagues"><i>${icon('users')}</i><b>Leagues${lk}</b><span>Weekly table with friends</span></button>
      <button class="feat xmas" data-feat="advent"><i>${icon('gift')}</i><b>Advent quiz${lk}</b><span>${adventSub}</span></button>
      <button class="feat pubf ${p.live ? 'is-live' : ''}" data-feat="pub"><i>${icon('glass')}</i><b>Pub Quiz Night${lk}</b><span>${p.live ? '● LIVE NOW' : `Fri 8pm · in ${inWords(p.until)}`}</span></button>
    </div>`;
  }
  function bindFeatures() {
    const f = screen.querySelector('.features');
    if (f) f.addEventListener('click', (e) => { const b = e.target.closest('[data-feat]'); if (b) go(b.dataset.feat); });
    const rem = $('btn-remind');
    if (rem) rem.addEventListener('click', () => (pushSupported() ? toggleReminders() : downloadIcs('daily')));
  }
  function streakRiskHTML() {
    const st = state.stats;
    if (!(st.cur >= 2 && st.lastPlayedDay === today - 1 && run.status === 'intro')) return '';
    const now = new Date(), left = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 1000);
    if (left > 8 * 3600) return '';
    return `<div class="risk">🔥 Your <b>${st.cur}-day streak</b> ends at midnight. ${inWords(left)} left!</div>`;
  }

  // ---- Links people share: ?beat=Name, ?league=CODE, ?duel=CODE
  function handleLinks() {
    let q;
    try { q = new URLSearchParams(location.search); } catch { return; }
    const beat = q.get('beat'), league = q.get('league'), duel = q.get('duel');
    if (!beat && !league && !duel) return;
    try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* ignore */ }
    if (beat && /^[A-Za-z0-9 _.-]{2,16}$/.test(beat)) {
      state.beat = { name: beat, day: today };
      save();
      if (view === 'run' && run.status === 'intro') render();
      refreshBeat();
    }
    if (!ONLINE) return;
    if (league) openLeagueLink(league);
    else if (duel) openDuel(duel);
  }
  const SOCIAL_VIEWS = { leagues: renderLeagues, league: renderLeague, leaguejoin: renderLeagueJoin, duels: renderDuels, duel: renderDuel, advent: renderAdvent, pub: renderPub };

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
  const progressSnapshot = () => ({ stats: state.stats, badges: state.badges, premium: state.premium, backs: state.backs });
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
    if (p.backs && Array.isArray(p.backs.owned)) { // card designs you've won follow you to every device
      const mine = myBacks();
      p.backs.owned.forEach((id) => { if (typeof id === 'string' && !mine.owned.includes(id)) mine.owned.push(id); });
    }
    if (p.premium && (!state.premium || (p.premium.role === 'owner' && state.premium.role !== 'owner'))) state.premium = p.premium;
    save();
    renderPremium();
    renderHeader();
  }

  let acctMode = 'signup', acctNote = '', wantCheckout = false, recovering = /type=recovery/.test(location.hash);
  function openAccount(mode, note) {
    acctMode = mode;
    acctNote = note || '';
    if (!note) wantCheckout = false;
    hideModals();
    $('acct-error').textContent = '';
    renderAcctMode();
    $('modal-account').hidden = false;
  }
  function renderAcctMode() {
    const up = acctMode === 'signup', reset = acctMode === 'reset';
    document.querySelectorAll('[data-acct]').forEach((b) => {
      b.classList.toggle('on', b.dataset.acct === acctMode);
      b.setAttribute('aria-selected', b.dataset.acct === acctMode);
    });
    document.querySelector('.acct-tabs').hidden = reset;
    $('acct-email').hidden = reset;
    $('acct-email').required = !reset;
    $('acct-forgot').hidden = acctMode !== 'signin';
    $('acct-submit').textContent = up ? 'Create account' : reset ? 'Save new password' : 'Sign in';
    $('acct-pass').setAttribute('autocomplete', up || reset ? 'new-password' : 'current-password');
    $('acct-pass').placeholder = reset ? 'New password (at least 6 characters)' : 'Password (at least 6 characters)';
    $('acct-help').textContent = acctNote || (up
      ? 'Keep your name, streak, badges and scores on any device. Everything you have now comes with you.'
      : reset ? 'Pick a new password for your account.'
      : 'Sign in to bring your name, progress and Unlimited to this device.');
  }
  // Forgotten password: Supabase emails a link back to the game, which opens the "new password" form.
  async function forgotPassword() {
    const email = $('acct-email').value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('acct-error').textContent = 'Type your email above first.'; return; }
    $('acct-forgot').disabled = true;
    try {
      await initOnline();
      const { error } = await online.sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
      if (error) throw error;
      $('acct-error').textContent = '';
      $('acct-help').textContent = `If ${email} has an account, a reset link is on its way. Open it on this device.`;
    } catch (err) {
      $('acct-error').textContent = authMessage(err);
    } finally {
      $('acct-forgot').disabled = false;
    }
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
      if (acctMode === 'reset') {
        const { error } = await auth.updateUser({ password });
        if (error) throw error;
        await refreshAccount();
        toast('Password changed. You are signed in.', 2600);
      } else if (acctMode === 'signup') {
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
        online.me = applyMe(await call('get_me'));
        await refreshAccount();
        if (online.me && online.me.progress) mergeProgress(online.me.progress);
        if (online.me) call('save_progress', { p_progress: progressSnapshot() }).catch(() => {});
        renderNameSetting();
        toast(online.me ? `Welcome back, ${online.me.name}!` : 'Signed in', 2600);
      }
      $('modal-account').hidden = true;
      $('acct-pass').value = '';
      track(acctMode === 'signup' ? 'signup' : acctMode === 'reset' ? 'password_reset' : 'signin');
      if (wantCheckout) { wantCheckout = false; if (isPremium()) toast('You already have Unlimited on this account 🎉', 3000); else startCheckout(); }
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
    $('set-cinema').checked = state.settings.cinema;
    $('set-stats').checked = state.settings.stats;
  }

  // ---------- Unlimited: paywall and unlock codes ----------
  function openPaywall(what) {
    track('paywall', { what: what || null });
    hideModals();
    $('btn-subscribe').hidden = false;
    $('paypal-area').hidden = true;
    $('pay-reason').textContent = what ? `${what} is part of TenFold Unlimited.` : 'Your daily ten stays free. Everything else is Unlimited.';
    $('pay-price').textContent = PRICE;
    $('pay-count').textContent = fmt(IDX.n);
    $('modal-pay').hidden = false;
  }
  // Buying Unlimited (one payment): you need an account first (so it follows you to every device), then it's
  // Stripe's checkout. Stripe tells our server (the stripe-webhook function) and get_me() unlocks it.
  async function startCheckout() {
    if ((!PAYMENT_LINK && !PAYPAL_ID) || !ONLINE) { toast("Unlimited isn't on sale yet. Check back soon!", 2600); return; }
    const btn = $('btn-subscribe');
    btn.disabled = true;
    try {
      await initOnline();
      if (!account) {
        wantCheckout = true;
        openAccount('signup', 'First, a free account, so Unlimited is yours on every phone and computer you sign in on. Already have one? Tap "Sign in".');
        return;
      }
      if (PAYPAL_ID) return showPayPal();
      const { data } = await online.sb.auth.getUser();
      const u = new URL(PAYMENT_LINK);
      u.searchParams.set('client_reference_id', data.user.id);
      u.searchParams.set('prefilled_email', account.email);
      track('checkout');
      try { localStorage.setItem('tf:paying', String(Date.now())); } catch { /* ignore */ }
      // Give the stats a moment to send before the page leaves for Stripe.
      for (let k = 0; k < 15 && trackQ.length; k++) { flushTrack(); await new Promise((res) => setTimeout(res, 100)); }
      location.href = u.toString();
    } catch {
      toast("Couldn't connect. Check your connection and try again.", 2800);
    } finally {
      btn.disabled = false;
    }
  }
  function subscribe(e) {
    e.preventDefault();
    startCheckout();
  }
  // After any successful payment: close the paywall and switch Unlimited on.
  async function paid() {
    hideModals();
    await checkPaid(true);
  }
  // Google Pay and Apple Pay, through PayPal. Each button only appears where it works (Google Pay on
  // Android and Chrome, Apple Pay on iPhone, iPad and Safari on a Mac) and once enabled in PayPal.
  const PAY_LIVE = CFG.paypalEnv === 'live';
  async function setupGooglePay() {
    if (!window.paypal || !window.paypal.Googlepay) return;
    await loadScript('https://pay.google.com/gp/p/js/pay.js');
    const gp = window.paypal.Googlepay();
    const cfg = await gp.config();
    if (!cfg || cfg.isEligible === false) return;
    const client = new window.google.payments.api.PaymentsClient({ environment: PAY_LIVE ? 'PRODUCTION' : 'TEST' });
    const base = { apiVersion: 2, apiVersionMinor: 0, allowedPaymentMethods: cfg.allowedPaymentMethods };
    const ready = await client.isReadyToPay(base);
    if (!ready || !ready.result) return;
    const button = client.createButton({
      buttonColor: 'black', buttonType: 'pay', buttonSizeMode: 'fill', buttonRadius: 24,
      onClick: async () => {
        try {
          track('checkout', { via: 'googlepay' });
          const data = await client.loadPaymentData({ ...base, merchantInfo: cfg.merchantInfo,
            transactionInfo: { countryCode: 'GB', currencyCode: 'GBP', totalPriceStatus: 'FINAL', totalPrice: '3.99', totalPriceLabel: 'TenFold Unlimited' } });
          $('paypal-note').textContent = 'Confirming your payment…';
          const { id } = await payFn({ action: 'create' });
          const r = await gp.confirmOrder({ orderId: id, paymentMethodData: data.paymentMethodData });
          if (r && r.status === 'PAYER_ACTION_REQUIRED') await gp.initiatePayerAction({ orderId: id });
          await payFn({ action: 'capture', orderID: id });
          await paid();
        } catch (err) {
          if (err && err.statusCode === 'CANCELED') { $('paypal-note').textContent = "No problem, you haven't been charged."; return; }
          $('paypal-note').textContent = err instanceof AppError ? err.message : "Google Pay didn't go through. You haven't been charged.";
        }
      },
    });
    const wrap = document.createElement('div'); wrap.className = 'wallet-btn gpay';
    wrap.appendChild(button);
    $('pay-wallets').appendChild(wrap);
  }
  async function setupApplePay() {
    const APS = window.ApplePaySession;
    if (!window.paypal || !window.paypal.Applepay || !APS || !APS.canMakePayments()) return;
    const ap = window.paypal.Applepay();
    const cfg = await ap.config();
    if (!cfg || cfg.isEligible === false) return;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'wallet-btn applepay'; b.setAttribute('aria-label', 'Pay with Apple Pay');
    b.addEventListener('click', () => {
      track('checkout', { via: 'applepay' });
      // Apple needs the payment sheet opened straight from the tap.
      const session = new APS(4, { countryCode: 'GB', currencyCode: 'GBP', merchantCapabilities: cfg.merchantCapabilities,
        supportedNetworks: cfg.supportedNetworks, requiredBillingContactFields: ['postalAddress'],
        total: { label: 'TenFold Unlimited', amount: '3.99', type: 'final' } });
      session.onvalidatemerchant = (e) => {
        ap.validateMerchant({ validationUrl: e.validationURL }).then((v) => session.completeMerchantValidation(v.merchantSession)).catch(() => session.abort());
      };
      session.onpaymentauthorized = async (e) => {
        try {
          const { id } = await payFn({ action: 'create' });
          await ap.confirmOrder({ orderId: id, token: e.payment.token, billingContact: e.payment.billingContact });
          await payFn({ action: 'capture', orderID: id });
          session.completePayment(APS.STATUS_SUCCESS);
          await paid();
        } catch (err) {
          session.completePayment(APS.STATUS_FAILURE);
          $('paypal-note').textContent = err instanceof AppError ? err.message : "Apple Pay didn't go through. You haven't been charged.";
        }
      };
      session.oncancel = () => { $('paypal-note').textContent = "No problem, you haven't been charged."; };
      session.begin();
    });
    $('pay-wallets').prepend(b);
  }
  // PayPal: its buttons appear in the paywall (PayPal account, or a debit or credit card without one).
  // Our paypal Edge Function makes the order and takes the payment, then switches Unlimited on.
  const PAYPAL_ID = CFG.paypalClientId || '';
  { const by = document.getElementById('pay-by'); if (by && PAYPAL_ID) by.textContent = 'PayPal'; }
  let paypalReady = null;
  async function payFn(body) {
    const { data, error } = await online.sb.functions.invoke('paypal', { body });
    if (error) {
      let msg = "PayPal couldn't connect. Please try again.";
      try { const j = await error.context.json(); if (j && j.error) msg = j.error; } catch { /* keep the default */ }
      throw new AppError(msg);
    }
    return data;
  }
  async function showPayPal() {
    if (isPremium()) { toast('You already have Unlimited 🎉', 2600); return; }
    if ($('modal-pay').hidden) openPaywall();
    $('btn-subscribe').hidden = true;
    $('paypal-area').hidden = false;
    $('paypal-note').textContent = 'Loading secure checkout…';
    try {
      paypalReady = paypalReady || loadScript(`https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(PAYPAL_ID)}&currency=GBP&intent=capture&components=buttons,googlepay,applepay&disable-funding=paylater,credit`);
      await paypalReady;
    } catch {
      paypalReady = null;
      $('paypal-note').textContent = "PayPal didn't load. Check your connection and try again.";
      $('btn-subscribe').hidden = false;
      return;
    }
    const box = $('paypal-buttons');
    box.innerHTML = '';
    $('pay-wallets').innerHTML = '';
    $('paypal-note').textContent = 'Pay with PayPal, or with a debit or credit card. No PayPal account needed.';
    setupApplePay().catch(() => {});
    setupGooglePay().catch(() => {});
    window.paypal.Buttons({
      style: { layout: 'vertical', color: 'gold', shape: 'pill', label: 'pay', height: 48 },
      createOrder: async () => {
        track('checkout');
        const d = await payFn({ action: 'create' });
        if (d.already) { checkPaid(true); throw new AppError('You already have Unlimited'); }
        return d.id;
      },
      onApprove: async (data) => {
        $('paypal-note').textContent = 'Confirming your payment…';
        try {
          await payFn({ action: 'capture', orderID: data.orderID });
          await paid();
        } catch (err) {
          $('paypal-note').textContent = err.message || "The payment didn't go through. You haven't been charged.";
        }
      },
      onCancel: () => { $('paypal-note').textContent = "No problem, you haven't been charged."; },
      onError: (err) => { $('paypal-note').textContent = err instanceof AppError ? err.message : 'PayPal hit a snag. Please try again.'; },
    }).render(box).then(() => $('paypal-area').scrollIntoView({ block: 'center', behavior: 'smooth' }))
      .catch(() => { $('paypal-note').textContent = "PayPal didn't load. Please try again."; });
  }
  // Read the player's paid Unlimited and owner flag from get_me(). Returns the player (or null
  // when they have no leaderboard name yet).
  function applyMe(me) {
    if (!me) { if (state.paid) { state.paid = null; save(); renderPremium(); } return null; }
    const was = paidUp(), u = me.unlimited;
    state.paid = u ? { until: u.until || null, cancelling: !!u.cancelling, status: u.status } : null;
    state.isOwner = !!me.owner;
    save();
    renderPremium();
    $('owner-row').hidden = !state.isOwner;
    if (!was && paidUp()) welcomeUnlimited();
    return me.name ? me : null;
  }
  function welcomeUnlimited() {
    try { localStorage.removeItem('tf:paying'); } catch { /* ignore */ }
    track('subscribed');
    hideModals();
    toast('∞ Welcome to Unlimited! Every game is open.', 3600);
    sfx('badge');
    confetti();
    stage('celebrate');
    if (view !== 'run' || run.status !== 'playing') render();
    setTimeout(() => revealUnlocks(), 2500); // the Unlimited card designs
  }
  // Back from Stripe (?paid=1), or back in the app after paying in a browser tab: ask the server.
  async function checkPaid(fromLink) {
    for (let k = 0; k < (fromLink ? 12 : 3); k++) {
      try {
        await initOnline();
        applyMe(await call('get_me'));
        if (paidUp()) return;
      } catch { /* try again */ }
      await new Promise((res) => setTimeout(res, 2500));
    }
    if (fromLink) toast('Payment received. If Unlimited hasn\'t switched on in a minute, sign in with the email you paid with (Settings, Account).', 7000);
  }
  function paidReturn() {
    let q;
    try { q = new URLSearchParams(location.search); } catch { return; }
    if (!q.has('paid')) return;
    try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* ignore */ }
    if (!ONLINE) return;
    toast('Payment received! Switching on Unlimited…', 3000);
    checkPaid(true);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || paidUp()) return;
    let t = 0;
    try { t = +localStorage.getItem('tf:paying') || 0; } catch { /* ignore */ }
    if (t && Date.now() - t < 2 * 3600e3) checkPaid(false);
  });
  function manageSubscription() {
    if (!CFG.portalLink) { toast('To change or cancel, email us from the address you paid with.', 4000); return; }
    const u = new URL(CFG.portalLink);
    if (account) u.searchParams.set('prefilled_email', account.email);
    window.open(u.toString(), '_blank', 'noopener');
  }

  // ---------- Deleting your data ----------
  function openDelete() {
    hideModals();
    $('del-input').value = '';
    $('del-error').textContent = '';
    $('modal-delete').hidden = false;
  }
  async function deleteEverything(e) {
    e.preventDefault();
    if ($('del-input').value.trim().toUpperCase() !== 'DELETE') { $('del-error').textContent = 'Type DELETE to confirm.'; return; }
    const btn = $('del-submit');
    btn.disabled = true;
    try {
      if (ONLINE) {
        await initOnline();
        await call('delete_my_account');
        try { await online.sb.auth.signOut(); } catch { /* the account is gone anyway */ }
      }
      try { localStorage.clear(); sessionStorage.clear(); } catch { /* ignore */ }
      $('modal-delete').hidden = true;
      toast('Your TenFold account and data are deleted.', 3000);
      setTimeout(() => location.replace(location.pathname), 1400);
    } catch (err) {
      $('del-error').textContent = err instanceof AppError ? err.message : "Couldn't connect. Check your connection and try again.";
    } finally {
      btn.disabled = false;
    }
  }

  // ---------- Usage stats ----------
  // First-party only (our own Supabase): what was played and where new players came from, never
  // names, emails or answers. Settings, "Usage stats" turns it off.
  const SRC = (() => {
    let s = null;
    try {
      const q = new URLSearchParams(location.search);
      s = q.get('utm_source') || q.get('ref') || q.get('src')
        || (q.get('beat') ? 'challenge' : q.get('duel') ? 'duel' : q.get('league') ? 'league' : null);
      if (!s && document.referrer) {
        const h = new URL(document.referrer).hostname.replace(/^www\./, '');
        if (h && h !== location.hostname) s = h;
      }
      if (s) sessionStorage.setItem('tf:src', s); else s = sessionStorage.getItem('tf:src');
    } catch { /* ignore */ }
    return s ? String(s).toLowerCase().slice(0, 40) : null;
  })();
  const trackQ = [];
  let trackBusy = false;
  function track(name, props) {
    if (!ONLINE || !state.settings.stats) return;
    trackQ.push([name, props || null]);
    if (trackQ.length > 40) trackQ.shift();
    if (online.sb) flushTrack();
  }
  async function flushTrack() {
    if (trackBusy || !trackQ.length || !online.sb) return;
    trackBusy = true;
    try {
      while (trackQ.length) {
        const [n, p] = trackQ[0];
        const { error } = await withTimeout(online.sb.rpc('track', { p_name: n, p_props: p, p_src: SRC }), 8000);
        if (error && !/^[0-9A-Z]{5}$|^PGRST/.test(error.code || '')) break; // network: keep it for later
        trackQ.shift();
      }
    } catch { /* offline: try again later */ } finally { trackBusy = false; }
  }
  (() => {
    let seen = null;
    try { seen = localStorage.getItem('tf:visit'); localStorage.setItem('tf:visit', String(today)); } catch { /* ignore */ }
    if (seen !== String(today)) {
      track('visit', { app: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
        big: innerWidth >= 900, back: seen != null });
    }
    let errs = 0;
    const report = (m, f, l) => { if (errs++ < 3) track('error', { m: String(m || '').slice(0, 160), f: String(f || '').split('/').pop().slice(0, 40), l: l || 0 }); };
    window.addEventListener('error', (e) => report(e.message, e.filename, e.lineno));
    window.addEventListener('unhandledrejection', (e) => report(e.reason && (e.reason.message || e.reason), 'promise', 0));
    window.addEventListener('appinstalled', () => track('install'));
  })();

  // A taste of tomorrow's show, so there's something to come back for.
  function tomorrowHTML() {
    const names = [...new Set((dailyTwists(today + 1) || []).filter(Boolean).map((r) => r[0]))];
    const bits = names.concat(TW.goldenSlot(today + 1) >= 0 ? ['★ Golden ×3'] : [])
      .concat(state.stats.lastPlayedDay === today ? [`🎁 Box +${Math.min(14, state.stats.cur) * 5}%`] : []);
    const streak = state.stats.lastPlayedDay === today && state.stats.cur > 0 ? `🔥 Day ${state.stats.cur + 1} of your streak` : '';
    if (!bits.length && !streak) return '';
    return `<div class="tomorrow"><span class="tomorrow-label">Tomorrow</span>${streak ? `<span class="chip hot">${streak}</span>` : ''}${bits.map((b) => `<span class="chip">${esc(b)}</span>`).join('')}</div>`;
  }

  // ---------- The collection: card-back designs (backs.js) ----------
  // Won by levelling up, long streaks and the daily prize box; two are Unlimited's. The chosen one is
  // on the back of every card dealt at the table.
  const BACKS = (window.TF_BACKS && window.TF_BACKS.list) || [];
  function myBacks() {
    if (!state.backs || !Array.isArray(state.backs.owned)) state.backs = { owned: ['classic'], on: 'classic', seen: ['classic'] };
    if (!Array.isArray(state.backs.seen)) state.backs.seen = state.backs.owned.slice();
    return state.backs;
  }
  function backUnlocked(b) {
    const [how, n] = b.how.split(':');
    if (myBacks().owned.includes(b.id) || how === 'start') return true;
    if (how === 'level') return levelInfo(state.stats.xp).lvl >= +n;
    if (how === 'streak') return Math.max(state.stats.max || 0, state.stats.cur || 0) >= +n;
    if (how === 'unlimited') return isPremium();
    if (how === 'december') return ukNow().m === 12;
    return false;
  }
  const backHow = (b) => {
    const [how, n] = b.how.split(':');
    return how === 'level' ? `Reach level ${n}` : how === 'streak' ? `Play ${n} days in a row` : how === 'box' ? 'Only from the prize box'
      : how === 'unlimited' ? 'TenFold Unlimited' : how === 'december' ? 'Free all December' : 'Yours';
  };
  function applyBack() {
    const m = myBacks(), b = BACKS.find((x) => x.id === m.on);
    if (!b || !backUnlocked(b)) m.on = 'classic';
    stage('cardBack', m.on);
  }
  const thumbs = {};
  function backThumb(id) {
    if (!thumbs[id] && window.TF_BACKS) {
      const c = document.createElement('canvas'); c.width = 180; c.height = 250;
      window.TF_BACKS.draw(c.getContext('2d'), id, 180, 250);
      thumbs[id] = c.toDataURL('image/png');
    }
    return thumbs[id] || '';
  }
  // Designs that have just become yours (level, streak, December, Unlimited) and haven't been shown yet.
  function newUnlocks() {
    const m = myBacks();
    return BACKS.filter((b) => !m.seen.includes(b.id) && backUnlocked(b));
  }
  function renderBacks() {
    lobby();
    const m = myBacks(), got = BACKS.filter(backUnlocked).length;
    screen.innerHTML = `<section class="hub backs-view"><div class="eyebrow">Your collection</div>
      <h2 class="hub-title">Card designs <span class="backs-count">${got} / ${BACKS.length}</span></h2>
      <p class="lede">Your chosen design is on the back of every card the host deals you. Win more from the daily prize box, by levelling up and by keeping your streak.</p>
      <div class="backs-grid">${BACKS.map((b) => {
        const own = backUnlocked(b), on = m.on === b.id;
        return `<button class="back-tile ${own ? '' : 'locked'} ${on ? 'on' : ''}" data-back="${b.id}" aria-label="${esc(b.name)}${own ? '' : ', locked'}">
          <span class="back-img"><img src="${backThumb(b.id)}" alt="" width="90" height="125" loading="lazy" />${own ? '' : `<i>${icon('lock')}</i>`}</span>
          <b>${esc(b.name)}</b><small>${on ? 'In use' : own ? 'Tap to use' : esc(backHow(b))}</small></button>`;
      }).join('')}</div>
      <button class="ghost" id="btn-backs-home">Home</button></section>`;
    screen.querySelector('.backs-grid').addEventListener('click', (e) => {
      const t = e.target.closest('[data-back]');
      if (!t) return;
      const b = BACKS.find((x) => x.id === t.dataset.back);
      if (!backUnlocked(b)) {
        if (b.how === 'unlimited') return openPaywall(`The ${b.name} card design`);
        return toast(`🔒 ${backHow(b)}`, 2200);
      }
      m.on = b.id; save(); syncProgress(); applyBack(); sfx('tick'); buzz(8);
      renderBacks();
    });
    $('btn-backs-home').addEventListener('click', () => go('run', state.run));
  }

  // ---------- The daily prize box ----------
  // Finish the daily ten and a prize box appears: tap to open it for a surprise. Unlimited players get a
  // second, gold box with better odds; free players see it, locked.
  function boxState() {
    if (!state.box || state.box.day !== today) state.box = { day: today, free: null, gold: null };
    return state.box;
  }
  // Your streak powers the box: every day in a row (up to 14) makes rare prizes likelier and XP bigger.
  const streakBoost = () => Math.min(14, Math.max(0, (state.stats.cur || 0) - 1));
  const boostPct = () => streakBoost() * 5;
  function rollPrize(gold) {
    const m = myBacks(), r = Math.random(), k = streakBoost();
    const boxOnly = BACKS.filter((b) => b.how === 'box' && !m.owned.includes(b.id));
    const base = gold ? { jackpot: 0.08, back: 0.25, shield: 0.15, big: 0.3 } : { jackpot: 0.03, back: 0.12, shield: 0.1, big: 0.2 };
    const odds = { jackpot: base.jackpot * (1 + k * 0.1), back: base.back * (1 + k * 0.06), shield: base.shield + k * 0.004, big: base.big * (1 + k * 0.05) };
    const more = (xp) => Math.round(xp * (1 + k * 0.05) / 10) * 10;
    let edge = odds.jackpot;
    if (r < edge) return { kind: 'xp', xp: 1000, jackpot: true };
    if (r < (edge += odds.back)) return boxOnly.length ? { kind: 'back', id: boxOnly[Math.floor(Math.random() * boxOnly.length)].id } : { kind: 'xp', xp: 300 };
    if (r < (edge += odds.shield)) return state.stats.shields < 2 ? { kind: 'shield' } : { kind: 'xp', xp: 200 };
    if (r < (edge += odds.big)) return { kind: 'xp', xp: more(gold ? 400 : 250) };
    return { kind: 'xp', xp: more(gold ? 150 + Math.round(Math.random() * 15) * 10 : 50 + Math.round(Math.random() * 10) * 10) };
  }
  function prizeText(p) {
    if (p.kind === 'back') { const b = BACKS.find((x) => x.id === p.id); return { big: 'New card design!', small: b ? b.name : '', icon: '🃏' }; }
    if (p.kind === 'shield') return { big: 'Streak shield', small: 'Miss a day and your streak survives', icon: '🛡️' };
    return { big: `+${fmt(p.xp)} XP`, small: p.jackpot ? 'JACKPOT!' : p.xp >= 250 ? 'A big one!' : 'Towards your next level', icon: p.jackpot ? '💰' : '⚡' };
  }
  function boxHTML() {
    if (run.status !== 'done' || run.mode !== 'daily') return '';
    const b = boxState(), prem = isPremium();
    const one = (gold) => {
      const p = gold ? b.gold : b.free, locked = gold && !prem;
      if (p) { const t = prizeText(p); return `<div class="box-slot opened ${gold ? 'gold' : ''}"><span class="box-ico">${t.icon}</span><div><b>${esc(t.big)}</b><small>${esc(t.small)}</small></div></div>`; }
      return `<button class="box-slot ${gold ? 'gold' : ''} ${locked ? 'locked' : 'ready'}" data-box="${gold ? 'gold' : 'free'}">
        <span class="box-ico"><span class="mini-box ${gold ? 'gold' : ''}"></span></span>
        <div><b>${gold ? 'Gold box' : 'Prize box'}</b><small>${locked ? 'Unlimited players open this one too' : 'Tap to open'}</small></div>
        ${locked ? `<em>${icon('lock')}</em>` : '<em class="open-tag">Open</em>'}</button>`;
    };
    const bonus = boostPct();
    return `<div class="box-card" id="box-card"><div class="box-head"><span>Today's prizes</span><button class="link-btn" id="btn-collection">Collection ${BACKS.filter(backUnlocked).length}/${BACKS.length}</button></div>
      <div class="box-bonus ${bonus ? 'on' : ''}">${bonus ? `🔥 Day ${state.stats.cur} streak bonus: <b>+${bonus}% better prizes</b>` : 'Play again tomorrow to start a streak bonus: better prizes every day in a row'}</div>
      ${one(false)}${one(true)}</div>`;
  }
  function bindBox() {
    const card = $('box-card');
    if (!card) return;
    $('btn-collection').addEventListener('click', () => go('backs'));
    card.addEventListener('click', (e) => {
      const t = e.target.closest('[data-box]');
      if (!t) return;
      const gold = t.dataset.box === 'gold';
      if (gold && !isPremium()) { track('gold_box_locked'); return openPaywall('The Gold prize box'); }
      openBox(gold);
    });
  }
  function openBox(gold) {
    const b = boxState();
    if (gold ? b.gold : b.free) return;
    const p = rollPrize(gold);
    if (gold) b.gold = p; else b.free = p;
    // Apply the prize straight away (the animation is only the show).
    let unlockedBack = null;
    if (p.kind === 'back') { const m = myBacks(); if (!m.owned.includes(p.id)) m.owned.push(p.id); if (!m.seen.includes(p.id)) m.seen.push(p.id); unlockedBack = p.id; }
    else if (p.kind === 'shield') state.stats.shields = Math.min(2, (state.stats.shields || 0) + 1);
    save();
    track('box_open', { gold, kind: p.kind, xp: p.xp || 0 });
    hostSay('boxOpen');
    showReveal({ box: gold ? 'gold' : 'plain', prize: p, back: unlockedBack, onDone: () => {
      if (p.kind === 'xp') addXP(p.xp); else { syncProgress(); renderHeader(); }
      if ($('box-card')) { $('box-card').outerHTML = boxHTML(); bindBox(); }
    } });
  }

  // ---------- The big reveal: prize boxes, level-ups and new designs ----------
  // A full-screen moment: light rays, the box shakes and bursts open, and the prize flips in.
  const revealQueue = [];
  let revealing = false;
  function showReveal(o) { revealQueue.push(o); if (!revealing) nextReveal(); }
  function nextReveal() {
    const o = revealQueue.shift();
    if (!o) { revealing = false; return; }
    revealing = true;
    const el = document.createElement('div');
    el.className = `reveal ${o.box ? 'is-box' : 'is-card'} ${o.box === 'gold' || (o.prize && o.prize.jackpot) ? 'golden' : ''}`;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.title || 'Prize');
    const t = o.prize ? prizeText(o.prize) : { big: o.title, small: o.sub, icon: o.icon };
    const art = o.back ? `<img class="reveal-back" src="${backThumb(o.back)}" alt="" />` : o.level ? `<div class="reveal-level"><small>Level</small><b>${o.level}</b></div>` : `<div class="reveal-icon">${t.icon}</div>`;
    el.innerHTML = `<div class="reveal-rays"></div><div class="reveal-glow"></div>
      ${o.box ? `<div class="reveal-box ${o.box}"><i class="lid"></i><i class="body"></i><i class="ribbon"></i></div>` : ''}
      <div class="reveal-sparks">${Array.from({ length: 18 }, (_, i) => `<i style="--a:${i * 20}deg;--d:${120 + (i % 4) * 40}px;--t:${(i % 5) * 60}ms"></i>`).join('')}</div>
      <div class="reveal-prize">${art}<h2>${esc(t.big || '')}</h2><p>${esc(t.small || '')}</p>
        <button class="go" type="button">${o.cta || 'Collect'}</button>${o.back ? '<button class="link-btn reveal-use" type="button">Use this design</button>' : ''}</div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    const burst = () => {
      el.classList.add('open');
      Studio.sting(o.prize && (o.prize.jackpot || o.prize.kind === 'back') || o.level ? 'fanfare' : 'golden');
      if (o.prize && o.prize.jackpot) Studio.cheer(2.5); else Studio.applause(1.6, 0.8);
      confetti(); buzz([20, 40, 80]);
    };
    if (o.box) { Studio.drumroll(1100); sfx('tick'); setTimeout(burst, 1150); } else setTimeout(burst, 250);
    const close = (use) => {
      if (!el.isConnected) return;
      if (use && o.back) { myBacks().on = o.back; save(); applyBack(); toast('Your cards have a new back 🃏', 2200); }
      el.classList.add('out');
      setTimeout(() => { el.remove(); if (o.onDone) o.onDone(); nextReveal(); }, 380);
    };
    el.querySelector('.reveal-prize .go').addEventListener('click', () => close(false));
    // Once the prize is showing, a tap anywhere outside it (or Esc) also collects it.
    el.addEventListener('click', (e) => { if (el.classList.contains('open') && !e.target.closest('.reveal-prize')) close(false); });
    const onKey = (e) => { if (e.key === 'Escape' && el.classList.contains('open')) { document.removeEventListener('keydown', onKey); close(false); } };
    document.addEventListener('keydown', onKey);
    if (o.back) el.querySelector('.reveal-use').addEventListener('click', () => close(true));
  }
  function celebrateLevel() {
    const { lvl, name } = levelInfo(state.stats.xp);
    showReveal({ level: lvl, title: name, sub: `You're now level ${lvl}. Keep going for new card designs.`, cta: 'Nice!' });
    hostSay('levelUp');
    stage('celebrate');
    revealUnlocks();
  }
  // Show any designs that have just become yours.
  function revealUnlocks() {
    const m = myBacks();
    for (const b of newUnlocks()) {
      m.seen.push(b.id);
      if (!m.owned.includes(b.id) && b.how !== 'unlimited' && b.how !== 'december') m.owned.push(b.id);
      showReveal({ back: b.id, title: 'New card design!', sub: `${b.name} · ${backHow(b)}`, cta: 'Keep it' });
    }
    save();
  }

  // ---------- Weekly League (public, free) ----------
  // Every week (Monday to Sunday) you're grouped with up to 30 players in your division; your daily ten
  // scores are your points. The top 5 move up a division and the bottom 5 move down.
  const DIVISIONS = [
    ['Bronze', '#c77b3f'], ['Silver', '#b9c2cf'], ['Gold', '#f2c14e'], ['Platinum', '#7fd7d0'],
    ['Emerald', '#3ccf8e'], ['Diamond', '#7cb8ff'], ['Champion', '#c58bff'], ['Legend', '#ff6b6b'],
  ];
  const divName = (d) => (DIVISIONS[d] || DIVISIONS[0])[0];
  const divBadge = (d, big) => `<span class="div-badge ${big ? 'big' : ''}" style="--dc:${(DIVISIONS[d] || DIVISIONS[0])[1]}">${icon('trophy')}</span>`;
  let weeklyCache = null;
  async function fetchWeekly() {
    await initOnline();
    const d = await call('public_league');
    weeklyCache = d;
    if (d && d.result) showLeagueResult(d.result);
    return d;
  }
  function showLeagueResult(r) {
    const up = r.division_to > r.division_from, down = r.division_to < r.division_from;
    showReveal({
      icon: up ? '🏆' : down ? '📉' : '🛡️',
      title: up ? `Promoted to ${divName(r.division_to)}!` : down ? `Down to ${divName(r.division_to)}` : `You stay in ${divName(r.division_to)}`,
      sub: `Last week you finished #${r.rank} with ${fmt(r.points)} points. ${up ? 'A tougher league awaits!' : down ? 'Fight your way back up this week.' : 'Finish in the top 5 to move up.'}`,
      cta: up ? 'Let\'s go!' : 'Okay',
    });
    track('league_result', { from: r.division_from, to: r.division_to, rank: r.rank });
  }
  const leftText = (ends) => {
    const ms = new Date(ends) - Date.now();
    if (ms <= 0) return 'Ending now';
    const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
    return d ? `${d}d ${h}h left` : h ? `${h}h ${m}m left` : `${m}m left`;
  };
  async function renderWeekly() {
    lobby();
    screen.innerHTML = `<section class="hub weekly"><div class="eyebrow">Weekly League</div><h2 class="hub-title">Loading…</h2></section>`;
    if (!ONLINE) { screen.querySelector('.hub-title').textContent = 'Leagues need a connection.'; return; }
    let d;
    try {
      if (!(await ensureName())) { go('run', state.run); return; }
      d = await fetchWeekly();
    } catch (err) { screen.querySelector('.hub-title').textContent = errText(err); return; }
    if (view !== 'weekly') return;
    const m = d.members || [], n = m.length, me = m.findIndex((x) => x.me);
    const next = d.division < 7 ? divName(d.division + 1) : null, prev = d.division > 0 ? divName(d.division - 1) : null;
    const zone = (i) => (i < d.promote && next ? 'up' : d.demote && i >= n - d.demote ? 'down' : '');
    screen.innerHTML = `<section class="hub weekly">
      <div class="weekly-top">${divBadge(d.division, true)}<div><div class="eyebrow">Weekly League</div>
        <h2 class="hub-title">${divName(d.division)} League</h2><p class="fine">${leftText(d.ends_at)} · ${n} player${n === 1 ? '' : 's'}</p></div></div>
      <p class="lede">${next ? `Top 5 move up to <b>${next}</b>.` : 'The top league. Stay on top!'} ${d.demote && prev ? `Bottom 5 drop to ${prev}.` : ''} Your daily ten scores are your points.</p>
      ${d.joined ? '' : `<div class="weekly-join"><b>You're not in this week's league yet.</b><span>Play today's ten to join a group of up to 30 players.</span>
        <button class="go" id="btn-weekly-play">Play today's ten</button></div>`}
      ${n ? `<ol class="weekly-list">${m.map((x, i) => `<li class="${zone(i)} ${x.me ? 'me' : ''}"><span class="wk-rank">${i + 1}</span><b>${esc(x.name)}${x.me ? ' (you)' : ''}</b><em>${fmt(x.points)}</em>
        ${i === d.promote - 1 && next && n > d.promote ? '<i class="wk-line up">Promotion zone</i>' : ''}${d.demote && i === n - d.demote - 1 ? '<i class="wk-line down">Demotion zone</i>' : ''}</li>`).join('')}</ol>` : ''}
      ${me >= 0 ? `<p class="fine center">${me < d.promote && next ? '🔥 You\'re in the promotion zone. Keep playing to stay there!' : next ? `${fmt(Math.max(0, (m[Math.min(d.promote, n) - 1] || m[0]).points - m[me].points + 1))} points to the promotion zone.` : ''}</p>` : ''}
      <button class="ghost" id="btn-weekly-home">Home</button></section>`;
    if ($('btn-weekly-play')) $('btn-weekly-play').addEventListener('click', () => go('run', state.run));
    $('btn-weekly-home').addEventListener('click', () => go('run', state.run));
    track('league_view', { division: d.division, joined: d.joined });
  }
  // On the results screen: where today's score puts you this week.
  async function loadLeagueCard() {
    const el = $('league-card');
    if (!el) return;
    try {
      const d = await fetchWeekly();
      if (!d || d.need_name || !d.joined || !$('league-card')) return;
      const m = d.members || [], i = m.findIndex((x) => x.me), next = d.division < 7 ? divName(d.division + 1) : null;
      const gap = i >= d.promote && next ? (m[d.promote - 1].points - m[i].points + 1) : 0;
      el.innerHTML = `${divBadge(d.division)}<div><b>#${i + 1} in ${divName(d.division)} League</b>
        <span>${i < d.promote && next ? '🔥 Promotion zone! Keep it up.' : gap ? `${fmt(gap)} points to the promotion zone · ${leftText(d.ends_at)}` : leftText(d.ends_at)}</span></div>
        <button class="small-btn" id="btn-league-open">View</button>`;
      el.hidden = false;
      $('btn-league-open').addEventListener('click', () => go('weekly'));
    } catch { /* the league can wait */ }
  }

  // ---------- Streak reminders (phone notifications) ----------
  // A notification at about 7pm UK time if you played yesterday but not yet today. On iPhone it needs
  // TenFold on the home screen (Share, Add to Home Screen), which is when Safari allows notifications.
  const pushSupported = () => ONLINE && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const remindersOn = () => { try { return localStorage.getItem('tf:remind') === '1'; } catch { return false; } };
  const b64url = (s) => { const pad = '='.repeat((4 - (s.length % 4)) % 4); const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(raw, (c) => c.charCodeAt(0)); };
  async function enableReminders() {
    if (!pushSupported()) {
      if (isIOS() && !isStandalone()) toast('On iPhone: tap Share, then Add to Home Screen. Open TenFold from there to turn reminders on.', 5200);
      else downloadIcs('daily');
      return false;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') { toast('Notifications are blocked. You can allow them in your browser settings.', 4200); return false; }
      await initOnline();
      const key = await call('push_public_key');
      if (!key) { toast('Reminders are switching on soon. Try again later!', 3000); return false; }
      const reg = await navigator.serviceWorker.ready;
      let sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64url(key) });
      const j = sub.toJSON();
      await call('push_subscribe', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
      try { localStorage.setItem('tf:remind', '1'); } catch { /* ignore */ }
      track('reminders_on');
      toast('🔔 Reminders on. We\'ll nudge you at 7pm if your streak is at risk.', 3400);
      return true;
    } catch (err) {
      toast(err instanceof AppError ? err.message : "Couldn't turn reminders on. Try again in a moment.", 3200);
      return false;
    } finally { refreshRemindUI(); }
  }
  async function disableReminders() {
    try {
      const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
      if (sub) { await initOnline(); await call('push_unsubscribe', { p_endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
    } catch { /* already off */ }
    try { localStorage.removeItem('tf:remind'); } catch { /* ignore */ }
    toast('Reminders off', 1800);
    refreshRemindUI();
  }
  const toggleReminders = () => (remindersOn() ? disableReminders() : enableReminders());
  function refreshRemindUI() {
    const on = remindersOn();
    if ($('set-remind')) $('set-remind').checked = on;
    const b = $('btn-remind');
    if (b) b.innerHTML = `${icon('calendar')} ${on ? 'Reminders on' : 'Streak reminders'}`;
  }
  // After a daily ten, once: offer the reminder (the moment you most want to keep your streak).
  function offerReminders() {
    let asked = false;
    try { asked = !!localStorage.getItem('tf:remind-asked'); } catch { /* ignore */ }
    if (asked || remindersOn() || view !== 'run' || run.status !== 'done' || !ONLINE) return;
    if (pushSupported() && Notification.permission === 'denied') return;
    try { localStorage.setItem('tf:remind-asked', '1'); } catch { /* ignore */ }
    const el = document.createElement('div');
    el.className = 'remind-sheet';
    el.innerHTML = `<div class="remind-card"><b>🔔 Never lose your streak</b><span>Get one reminder at 7pm, only on days you haven't played yet.</span>
      <div class="two"><button class="go" type="button" data-r="on">Remind me</button><button class="ghost" type="button" data-r="no">Not now</button></div></div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('in'));
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      el.classList.remove('in'); setTimeout(() => el.remove(), 300);
      track('remind_prompt', { yes: b.dataset.r === 'on' });
      if (b.dataset.r === 'on') enableReminders();
    });
  }

  // ---------- "Add to your home screen" ----------
  // Shown under the daily ten's results to people playing in a browser tab. Chrome, Edge and Android
  // can install straight away; on iPhone it shows how (Share, then Add to Home Screen).
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; });
  const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function installHTML() {
    let later = 0;
    try { later = +localStorage.getItem('tf:install-later') || 0; } catch { /* ignore */ }
    if (isStandalone() || Date.now() < later || (!installEvt && !isIOS())) return '';
    return `<div class="install-card" id="install-card"><div class="install-ico"><img src="icon-192.png" alt="" width="44" height="44" /></div>
      <div class="install-txt"><b>Never miss a day</b><span>${installEvt ? 'Put TenFold on your home screen: one tap to tomorrow\'s ten.'
        : 'Tap <em>Share</em> ' + icon('share') + ' then <em>Add to Home Screen</em> for one-tap access to tomorrow\'s ten.'}</span></div>
      <div class="install-btns">${installEvt ? '<button class="small-btn" id="btn-install" type="button">Add</button>' : ''}
        <button class="link-btn" id="btn-install-later" type="button" aria-label="Not now">Not now</button></div></div>`;
  }
  function bindInstall() {
    if (!$('install-card')) return;
    track('install_shown', { ios: isIOS() });
    if ($('btn-install')) $('btn-install').addEventListener('click', async () => {
      const e = installEvt; installEvt = null;
      if (!e) return;
      e.prompt();
      try { const c = await e.userChoice; track('install_choice', { ok: c.outcome === 'accepted' }); } catch { /* ignore */ }
      $('install-card') && $('install-card').remove();
    });
    $('btn-install-later').addEventListener('click', () => {
      try { localStorage.setItem('tf:install-later', String(Date.now() + 10 * 864e5)); } catch { /* ignore */ }
      $('install-card').remove();
    });
  }

  // ---------- The owner's stats screen ----------
  async function renderOwner() {
    screen.innerHTML = `<section class="hub owner"><div class="eyebrow">Owner</div><h2 class="hub-title">How TenFold is doing</h2>
      <div id="owner-body"><p class="lede">Loading…</p></div></section>`;
    let d;
    try { await initOnline(); d = await call('owner_stats'); } catch (err) {
      $('owner-body').innerHTML = `<p class="lede">${esc(errText(err))}</p>`;
      return;
    }
    if (view !== 'owner' || !$('owner-body')) return;
    const n = (x) => fmt(x || 0);
    const days = d.days || [], t = (k) => days.reduce((a, x) => a + (x[k] || 0), 0);
    const ret = d.retention || {};
    $('owner-body').innerHTML = `
      <div class="owner-kpis">
        <div><b>${n(d.players_total)}</b><span>Players with a name</span></div>
        <div><b>${n(d.subscribers)}</b><span>Bought Unlimited</span></div>
        <div><b>${ret.cohort ? ret.d1 + '%' : '–'}</b><span>Come back next day</span></div>
        <div><b>${ret.cohort ? ret.d7 + '%' : '–'}</b><span>Back a week later</span></div>
      </div>
      <p class="fine">Last 14 days: ${n(t('new'))} new players, ${n(t('shares'))} shares, ${n(t('checkout'))} checkouts started, ${n(t('subs'))} sales.
        Retention is for players who arrived 8 to 37 days ago (${n(ret.cohort)}).</p>
      <div class="owner-scroll"><table class="owner-table">
        <thead><tr><th>Day</th><th>Players</th><th>New</th><th>Daily ten</th><th>Other games</th><th>Shares</th><th>Paywall</th><th>Checkout</th><th>Subs</th></tr></thead>
        <tbody>${days.map((x) => `<tr><td>${esc(x.day)}</td><td>${n(x.players)}</td><td>${n(x.new)}</td><td>${n(x.daily)}</td><td>${n(x.extra)}</td><td>${n(x.shares)}</td><td>${n(x.paywall)}</td><td>${n(x.checkout)}</td><td>${n(x.subs)}</td></tr>`).join('')}</tbody>
      </table></div>
      <h3 class="owner-h">Where new players came from (30 days)</h3>
      ${(d.sources || []).length ? `<div class="owner-scroll"><table class="owner-table"><thead><tr><th>Source</th><th>New players</th><th>Back next day</th></tr></thead>
        <tbody>${d.sources.map((x) => `<tr><td>${esc(x.src)}</td><td>${n(x.n)}</td><td>${x.back_next_day == null ? '–' : x.back_next_day + '%'}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="fine">No visits yet.</p>'}
      <p class="fine">Tag your links so you know which posts and ads work: <code>${esc(SITE)}/?utm_source=tiktok</code>, <code>?utm_source=insta-ad1</code> and so on.</p>`;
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
    const p = state.premium, paid = paidUp();
    const on = isPremium();
    const hrs = p && p.until ? Math.max(1, Math.round((p.until - Date.now()) / 3600000)) : 0;
    const date = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
    $('premium-status').textContent = !on ? `Free plan · Unlimited is ${PRICE}`
      : paid ? (state.paid.status === 'lifetime' ? '∞ Unlimited is yours for good. Thank you!'
        : state.paid.cancelling && state.paid.until ? `∞ Unlimited until ${date(state.paid.until)} (cancelled, won't renew)`
        : state.paid.status === 'past_due' ? '∞ Unlimited is on, but your last payment failed. Check your card in Manage subscription.'
        : '∞ Unlimited is on. Thanks for subscribing!')
      : p.role === 'owner' ? '👑 Owner: Unlimited is on'
      : p.until ? `🎉 Free day of Unlimited: ${hrs} hour${hrs === 1 ? '' : 's'} left` : '∞ Unlimited is on';
    $('code-row').hidden = on && (paid || !p.until);
    $('btn-manage').hidden = !paid || state.paid.status === 'lifetime'; // only old monthly subscriptions have anything to manage
    $('btn-restore').hidden = on || !ONLINE || !!account;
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
  $('set-cinema').addEventListener('change', (e) => { state.settings.cinema = e.target.checked; save(); stage('quality', e.target.checked ? 'high' : 'low'); });
  ['sound', 'haptics', 'light'].forEach((k) => $('set-' + k).addEventListener('change', (e) => {
    state.settings[k] = e.target.checked; save(); applySettings();
  }));
  $('btn-copy-reports').addEventListener('click', copyReports);
  $('btn-subscribe').addEventListener('click', subscribe);
  $('btn-manage').addEventListener('click', manageSubscription);
  $('btn-restore').addEventListener('click', () => openAccount('signin', 'Sign in with the email you bought Unlimited with and it comes back on this device.'));
  $('acct-forgot').addEventListener('click', forgotPassword);
  $('btn-delete').addEventListener('click', openDelete);
  $('del-form').addEventListener('submit', deleteEverything);
  $('btn-owner').addEventListener('click', () => { hideModals(); go('owner'); });
  $('btn-backs').addEventListener('click', () => { hideModals(); go('backs'); });
  $('set-remind').addEventListener('change', (e) => { if (e.target.checked !== remindersOn()) toggleReminders(); });
  refreshRemindUI();
  $('set-stats').addEventListener('change', (e) => { state.settings.stats = e.target.checked; save(); if (!e.target.checked) trackQ.length = 0; });
  $('btn-have-code').addEventListener('click', () => { hideModals(); $('modal-settings').hidden = false; $('code-input').focus(); });
  $('code-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (await redeem($('code-input').value)) $('code-input').value = '';
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return hideModals();
    if (document.querySelector('.modal:not([hidden])') || e.ctrlKey || e.metaKey || view !== 'run') return;
    if (e.target && e.target.closest && e.target.closest('input, textarea')) return;
    if (run.phase === 'q' && run.cur) {
      const k = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
      if (k >= 0 && !run.cur.removed.includes(k)) answer(k);
    }
  });

  // ---------- For the extra modes in modes.js ----------
  function addXP(n) {
    const before = levelInfo(state.stats.xp).lvl;
    state.stats.xp += Math.max(0, Math.round(n));
    if (levelInfo(state.stats.xp).lvl > before) setTimeout(() => celebrateLevel(), 900);
    renderHeader();
    save();
    syncProgress();
  }
  window.TF = {
    state, save, go, render, toast, sfx, buzz, confetti, needPremium, stage, hostSay, today, fmt, esc, icon, initOnline, call,
    ONLINE, errText, ensureName, missionEvent, renderHeader, shuffled, rng, lobby, back, addXP, Music, sameAnswer, norm,
    shareLink, linkTo, SITE, views: SOCIAL_VIEWS, labels: VIEW_LABEL, screen, get view() { return view; }, isPremium,
  };

  // ---------- Boot ----------
  // Opening titles, once per visit: the logo builds itself, then the camera swoops into the studio.
  let cineShown = false;
  (function openingTitles() {
    let seen = false;
    try { seen = !!sessionStorage.getItem('tf:cine'); sessionStorage.setItem('tf:cine', '1'); } catch { /* ignore */ }
    if (seen || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    cineShown = true;
    const el = document.createElement('div');
    el.className = 'cine';
    // Two beats: the TenFold title builds itself, then the TenFold card is dealt in face down and turned over,
    // and the studio opens up.
    el.innerHTML = `<div class="cine-glow"></div>
      <div class="cine-words"><div class="cine-logo">${'TenFold'.split('').map((ch, i) => `<span style="animation-delay:${120 + i * 70}ms">${ch}</span>`).join('')}<span class="dot" style="animation-delay:700ms">.</span></div>
      <div class="cine-line"></div><div class="cine-tag">The daily game show</div></div>
      <div class="cine-card" role="img" aria-label="TenFold, the daily game show">
      <div class="flip"><img src="logo-card.svg" alt="" width="360" height="480" /><div class="back"></div></div><i class="glint"></i></div>`;
    document.body.appendChild(el);
    const close = () => { if (!el.isConnected) return; el.classList.add('out'); setTimeout(() => el.remove(), 600); };
    el.addEventListener('click', close);
    setTimeout(close, 4300);
  })();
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
  paidReturn();
  $('owner-row').hidden = !state.isOwner;
  renderNameSetting();
  renderAccount();
  // Pick an unfinished Unlimited round back up after a reload.
  const ex = state.extra;
  if (ex && ex.status === 'playing' && ex.day === today && isPremium() && state.run.status !== 'playing') run = ex;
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
  handleLinks();
  Music.festive = isXmas();
  pendingToasts.forEach((m, i) => setTimeout(() => toast(m, 3000), 400 + i * 3200));
  let firstVisit = false;
  try { firstVisit = !localStorage.getItem('tenfold:seen'); localStorage.setItem('tenfold:seen', '1'); } catch { /* ignore */ }
  if (firstVisit && state.stats.played === 0 && run.status === 'intro') $('modal-help').hidden = false;

  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
