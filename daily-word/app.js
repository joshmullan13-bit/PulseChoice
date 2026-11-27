(() => {
  'use strict';

  const WORD_LEN = 5;
  const MAX_GUESSES = 6;
  const STORE_KEY = 'glint:v1';
  const EPOCH = Date.UTC(2026, 10, 27); // puzzle #1
  const XP_BY_GUESS = [100, 80, 60, 45, 30, 20];
  const LEVEL_NAMES = ['Spark', 'Ember', 'Flicker', 'Glow', 'Shine', 'Blaze', 'Radiant', 'Luminary', 'Starlight', 'Supernova'];

  // ---------- Date helpers (local calendar day) ----------
  function dayIndex(d = new Date()) {
    return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - EPOCH) / 864e5);
  }
  const today = dayIndex();
  const answer = ANSWERS[((today % ANSWERS.length) + ANSWERS.length) % ANSWERS.length];

  // ---------- Persistence ----------
  const defaults = () => ({
    settings: { hard: false, contrast: false, light: false, haptics: true },
    stats: { played: 0, wins: 0, cur: 0, max: 0, dist: [0, 0, 0, 0, 0, 0], xp: 0, shields: 0, lastWonDay: null, checkedDay: null },
    game: null,
  });
  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaults();
      const d = defaults();
      const s = JSON.parse(raw);
      return { settings: { ...d.settings, ...s.settings }, stats: { ...d.stats, ...s.stats }, game: s.game || null };
    } catch { return defaults(); }
  }
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* private mode */ } }

  const state = load();
  if (!state.game || state.game.day !== today) {
    state.game = { day: today, guesses: [], status: 'playing', hintPos: null, xpGained: 0 };
  }

  // ---------- Streak check (shields) ----------
  const pendingToasts = [];
  (function checkStreak() {
    const st = state.stats;
    if (st.checkedDay === today) return;
    st.checkedDay = today;
    if (st.lastWonDay == null || st.cur === 0) return;
    const missed = today - st.lastWonDay - 1;
    if (missed <= 0) return;
    if (st.shields >= missed) {
      st.shields -= missed;
      st.lastWonDay = today - 1;
      pendingToasts.push(`🛡️ Shield used — your ${st.cur}-day streak survives!`);
    } else {
      if (st.cur >= 3) pendingToasts.push(`💔 Your ${st.cur}-day streak ended. Start a new one today!`);
      st.cur = 0;
    }
  })();
  save();

  // ---------- DOM ----------
  const $ = (id) => document.getElementById(id);
  const boardEl = $('board');
  const kbEl = $('keyboard');
  const root = document.documentElement;
  let current = '';
  let busy = false;

  function applySettings() {
    root.classList.toggle('light', state.settings.light);
    root.classList.toggle('contrast', state.settings.contrast);
    $('set-hard').checked = state.settings.hard;
    $('set-contrast').checked = state.settings.contrast;
    $('set-light').checked = state.settings.light;
    $('set-haptics').checked = state.settings.haptics;
  }

  // Board
  const rows = [];
  for (let r = 0; r < MAX_GUESSES; r++) {
    const row = document.createElement('div');
    row.className = 'row';
    const tiles = [];
    for (let c = 0; c < WORD_LEN; c++) {
      const t = document.createElement('div');
      t.className = 'tile';
      row.appendChild(t);
      tiles.push(t);
    }
    boardEl.appendChild(row);
    rows.push({ el: row, tiles });
  }

  // Keyboard
  const KB = ['qwertyuiop', 'asdfghjkl', '↵zxcvbnm⌫'];
  const keyEls = {};
  KB.forEach((line) => {
    const row = document.createElement('div');
    row.className = 'kb-row';
    for (const ch of line) {
      const b = document.createElement('button');
      b.className = 'key';
      if (ch === '↵') { b.textContent = 'Enter'; b.classList.add('wide'); b.dataset.key = 'Enter'; }
      else if (ch === '⌫') { b.textContent = '⌫'; b.classList.add('wide'); b.dataset.key = 'Backspace'; b.setAttribute('aria-label', 'Delete'); }
      else { b.textContent = ch; b.dataset.key = ch; keyEls[ch] = b; }
      row.appendChild(b);
    }
    kbEl.appendChild(row);
  });

  // ---------- Game logic ----------
  function evaluate(guess, target) {
    const res = Array(WORD_LEN).fill('absent');
    const counts = {};
    for (let i = 0; i < WORD_LEN; i++) {
      if (guess[i] === target[i]) res[i] = 'correct';
      else counts[target[i]] = (counts[target[i]] || 0) + 1;
    }
    for (let i = 0; i < WORD_LEN; i++) {
      if (res[i] === 'correct') continue;
      if (counts[guess[i]] > 0) { res[i] = 'present'; counts[guess[i]]--; }
    }
    return res;
  }

  function hardModeError(guess) {
    for (const prev of state.game.guesses) {
      const ev = evaluate(prev, answer);
      for (let i = 0; i < WORD_LEN; i++) {
        if (ev[i] === 'correct' && guess[i] !== prev[i]) return `Letter ${i + 1} must be ${prev[i].toUpperCase()}`;
      }
      const need = {};
      for (let i = 0; i < WORD_LEN; i++) if (ev[i] !== 'absent') need[prev[i]] = (need[prev[i]] || 0) + 1;
      for (const [ch, n] of Object.entries(need)) {
        if (guess.split(ch).length - 1 < n) return `Guess must contain ${ch.toUpperCase()}`;
      }
    }
    return null;
  }

  const RANK = { absent: 1, present: 2, correct: 3 };
  function keyStates() {
    const ks = {};
    for (const g of state.game.guesses) {
      const ev = evaluate(g, answer);
      for (let i = 0; i < WORD_LEN; i++) {
        if (!ks[g[i]] || RANK[ev[i]] > RANK[ks[g[i]]]) ks[g[i]] = ev[i];
      }
    }
    return ks;
  }

  function renderKeyboard() {
    const ks = keyStates();
    for (const [ch, el] of Object.entries(keyEls)) {
      el.classList.remove('correct', 'present', 'absent');
      if (ks[ch]) el.classList.add(ks[ch]);
    }
  }

  function renderBoard() {
    const g = state.game;
    rows.forEach((row, r) => {
      const word = g.guesses[r];
      const ev = word ? evaluate(word, answer) : null;
      row.tiles.forEach((t, c) => {
        t.className = 'tile';
        t.style.opacity = '';
        if (word) {
          t.textContent = word[c];
          t.classList.add(ev[c]);
        } else if (r === g.guesses.length && g.status === 'playing') {
          if (current[c]) { t.textContent = current[c]; t.classList.add('filled'); }
          else if (g.hintPos === c) { t.textContent = answer[c]; t.classList.add('hinted'); t.style.opacity = '.45'; }
          else t.textContent = '';
        } else t.textContent = '';
      });
    });
    renderHintBtn();
  }

  function renderCurrentRow() {
    const r = state.game.guesses.length;
    if (r >= MAX_GUESSES) return;
    rows[r].tiles.forEach((t, c) => {
      const had = t.classList.contains('filled');
      t.className = 'tile';
      t.style.opacity = '';
      if (current[c]) {
        t.textContent = current[c];
        t.classList.add('filled');
        if (had) t.style.animation = 'none';
        else t.style.animation = '';
      } else if (state.game.hintPos === c) {
        t.textContent = answer[c]; t.classList.add('hinted'); t.style.opacity = '.45';
      } else t.textContent = '';
    });
  }

  function renderHintBtn() {
    const g = state.game;
    const btn = $('btn-hint');
    btn.disabled = g.status !== 'playing' || g.hintPos != null || g.guesses.length === 0;
    btn.innerHTML = g.hintPos != null ? '💡 Hint used' :
      g.guesses.length === 0 ? '💡 Hint unlocks after 1 guess' : '💡 Hint <small>(−25% XP)</small>';
  }

  function levelInfo(xp) {
    let lvl = 1, need = 100, rem = xp;
    while (rem >= need) { rem -= need; lvl++; need = 100 + (lvl - 1) * 50; }
    const name = LEVEL_NAMES[Math.min(lvl - 1, LEVEL_NAMES.length - 1)];
    return { lvl, rem, need, name };
  }
  function renderLevel() {
    const { lvl, rem, need, name } = levelInfo(state.stats.xp);
    $('lvl-name').textContent = `Lv ${lvl} · ${name}`;
    $('xp-text').textContent = `${rem} / ${need} XP`;
    $('xp-fill').style.width = `${(rem / need) * 100}%`;
  }

  function renderHeader() {
    $('puzzle-no').textContent = `#${today + 1}`;
    $('streak-count').textContent = state.stats.cur;
    $('btn-stats').classList.toggle('hot', state.stats.cur >= 3);
  }

  // ---------- Input ----------
  function onKey(k) {
    if (busy || state.game.status !== 'playing') return;
    if (k === 'Enter') return submit();
    if (k === 'Backspace') { current = current.slice(0, -1); renderCurrentRow(); return; }
    if (/^[a-z]$/i.test(k) && current.length < WORD_LEN) {
      current += k.toLowerCase();
      buzz(8);
      renderCurrentRow();
    }
  }

  function submit() {
    const row = rows[state.game.guesses.length];
    if (current.length < WORD_LEN) return reject(row, 'Not enough letters');
    if (!VALID.has(current)) return reject(row, 'Not in word list');
    if (state.settings.hard) {
      const err = hardModeError(current);
      if (err) return reject(row, err);
    }
    const guess = current;
    current = '';
    state.game.guesses.push(guess);
    const won = guess === answer;
    const lost = !won && state.game.guesses.length === MAX_GUESSES;
    if (won || lost) finish(won);
    save();
    revealRow(row, guess, () => {
      renderKeyboard();
      renderHintBtn();
      if (won) celebrate(row);
      else if (lost) { toast(answer.toUpperCase(), 3000); setTimeout(() => openStats(true), 1600); }
      else renderCurrentRow();
    });
  }

  function reject(row, msg) {
    toast(msg);
    buzz([30, 40, 30]);
    row.el.classList.remove('shake');
    void row.el.offsetWidth;
    row.el.classList.add('shake');
  }

  function revealRow(row, guess, done) {
    busy = true;
    const ev = evaluate(guess, answer);
    row.tiles.forEach((t, i) => {
      t.style.opacity = '';
      t.textContent = guess[i];
      setTimeout(() => {
        t.classList.add('flip');
        setTimeout(() => { t.classList.remove('filled', 'hinted'); t.classList.add(ev[i]); }, 250);
        setTimeout(() => t.classList.remove('flip'), 500);
      }, i * 280);
    });
    setTimeout(() => { busy = false; done(); }, WORD_LEN * 280 + 300);
  }

  function finish(won) {
    const g = state.game, st = state.stats;
    g.status = won ? 'won' : 'lost';
    st.played++;
    if (won) {
      st.wins++;
      st.cur = st.lastWonDay === today - 1 ? st.cur + 1 : 1;
      st.lastWonDay = today;
      st.max = Math.max(st.max, st.cur);
      st.dist[g.guesses.length - 1]++;
      let xp = XP_BY_GUESS[g.guesses.length - 1] * (1 + Math.min(st.cur, 10) * 0.1);
      if (g.hintPos != null) xp *= 0.75;
      g.xpGained = Math.round(xp);
      if (st.cur % 7 === 0 && st.shields < 2) { st.shields++; g.earnedShield = true; }
    } else {
      st.cur = 0;
      g.xpGained = 10;
    }
    const before = levelInfo(st.xp).lvl;
    st.xp += g.xpGained;
    g.leveledUp = levelInfo(st.xp).lvl > before;
  }

  const PRAISE = ['Genius!', 'Brilliant!', 'Superb!', 'Great!', 'Nice!', 'Phew!'];
  function celebrate(row) {
    toast(PRAISE[state.game.guesses.length - 1], 1800);
    buzz([40, 60, 40, 60, 120]);
    row.tiles.forEach((t, i) => setTimeout(() => t.classList.add('win'), i * 90));
    confetti();
    renderHeader();
    renderLevel();
    if (state.game.leveledUp) setTimeout(() => toast(`⬆️ Level up! ${$('lvl-name').textContent}`, 2600), 900);
    if (state.game.earnedShield) setTimeout(() => toast('🛡️ 7-day streak! You earned a streak shield', 2600), 1500);
    setTimeout(() => openStats(true), 2200);
  }

  // ---------- Hint ----------
  function useHint() {
    const g = state.game;
    if (g.status !== 'playing' || g.hintPos != null || busy || g.guesses.length === 0) return;
    const known = new Set();
    for (const w of g.guesses) evaluate(w, answer).forEach((e, i) => e === 'correct' && known.add(i));
    const options = [...Array(WORD_LEN).keys()].filter((i) => !known.has(i));
    if (!options.length) return toast('You already know every letter!');
    g.hintPos = options[(today * 7) % options.length];
    save();
    toast(`Letter ${g.hintPos + 1} is ${answer[g.hintPos].toUpperCase()}`, 2200);
    renderCurrentRow();
    renderHintBtn();
  }

  // ---------- Stats modal ----------
  function openStats(withResult) {
    const st = state.stats, g = state.game;
    $('s-played').textContent = st.played;
    $('s-win').textContent = st.played ? Math.round((st.wins / st.played) * 100) : 0;
    $('s-cur').textContent = st.cur;
    $('s-max').textContent = st.max;
    $('shield-row').textContent = st.shields
      ? `Streak shields: ${'🛡️'.repeat(st.shields)}`
      : `Win ${7 - (st.cur % 7)} more day${7 - (st.cur % 7) === 1 ? '' : 's'} in a row to earn a 🛡️ streak shield`;

    const maxD = Math.max(1, ...st.dist);
    $('dist').innerHTML = st.dist.map((n, i) => {
      const today_ = g.status === 'won' && g.guesses.length === i + 1;
      return `<div class="dist-row"><span>${i + 1}</span><div class="dist-bar${today_ ? ' today' : ''}" style="width:${Math.max(8, (n / maxD) * 100)}%">${n}</div></div>`;
    }).join('');

    const banner = $('result-banner');
    const done = g.status !== 'playing';
    $('next-row').hidden = !done;
    if (done && withResult !== false) {
      banner.hidden = false;
      banner.innerHTML = g.status === 'won'
        ? `<div class="big">${PRAISE[g.guesses.length - 1]} Solved in ${g.guesses.length}/6</div><div class="xp-gain">+${g.xpGained} XP${st.cur > 1 ? ` · 🔥 ${st.cur}-day streak` : ''}</div><div class="sub">Come back tomorrow to keep the fire going</div>`
        : `<div class="sub">Today's word was</div><div class="word">${answer.toUpperCase()}</div><div class="xp-gain">+${g.xpGained} XP for playing</div><div class="sub">New word at midnight — start a fresh streak</div>`;
    } else banner.hidden = true;
    showModal('modal-stats');
  }

  function tickCountdown() {
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const s = Math.max(0, Math.floor((next - now) / 1000));
    if (dayIndex() !== today) { location.reload(); return; }
    const p = (n) => String(n).padStart(2, '0');
    $('countdown').textContent = `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  }

  function shareText() {
    const g = state.game;
    const map = state.settings.contrast
      ? { correct: '🟧', present: '🟦', absent: '⬛' }
      : { correct: '🟩', present: '🟨', absent: '⬛' };
    const score = g.status === 'won' ? g.guesses.length : 'X';
    const extras = [state.stats.cur > 0 ? `🔥${state.stats.cur}` : '', g.hintPos != null ? '💡' : '', state.settings.hard ? '💪' : ''].filter(Boolean).join(' ');
    const grid = g.guesses.map((w) => evaluate(w, answer).map((e) => map[e]).join('')).join('\n');
    return `Glint #${today + 1} ${score}/6 ${extras}\n\n${grid}`;
  }

  async function share() {
    const text = shareText();
    try {
      if (navigator.share && /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ text });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied — paste it to your friends!');
    } catch {
      toast('Could not copy. Long-press to select.');
    }
  }

  // ---------- UI helpers ----------
  function toast(msg, ms = 1400) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    $('toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, ms);
  }
  function buzz(p) {
    if (state.settings.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch { /* ignore */ }
  }
  function showModal(id) { $(id).hidden = false; }
  function hideModals() { document.querySelectorAll('.modal').forEach((m) => (m.hidden = true)); }

  function confetti() {
    const cv = $('confetti');
    const ctx = cv.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    ctx.scale(dpr, dpr);
    const colors = ['#8b7bff', '#ff7bd5', '#3fbf74', '#e0b23a', '#5ad1ff', '#ffffff'];
    const parts = Array.from({ length: 160 }, () => ({
      x: innerWidth / 2 + (Math.random() - 0.5) * 80, y: innerHeight * 0.4,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 15 - 4,
      r: Math.random() * 6 + 4, c: colors[(Math.random() * colors.length) | 0],
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    }));
    const start = performance.now();
    (function frame(t) {
      const el = t - start;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of parts) {
        p.vy += 0.35; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - el / 3000);
        ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        ctx.restore();
      }
      if (el < 3000) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })(start);
  }

  // ---------- Events ----------
  kbEl.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-key]');
    if (b) { onKey(b.dataset.key); b.blur(); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!document.querySelector('.modal:not([hidden])')) onKey(e.key);
    else if (e.key === 'Escape') hideModals();
  });
  document.querySelectorAll('.modal').forEach((m) => m.addEventListener('click', (e) => {
    if (e.target === m || e.target.closest('[data-close]')) hideModals();
  }));
  $('btn-stats').addEventListener('click', () => openStats(true));
  $('btn-help').addEventListener('click', () => showModal('modal-help'));
  $('btn-settings').addEventListener('click', () => showModal('modal-settings'));
  $('btn-share').addEventListener('click', share);
  $('btn-hint').addEventListener('click', useHint);

  $('set-hard').addEventListener('change', (e) => {
    if (e.target.checked && state.game.guesses.length > 0 && state.game.status === 'playing') {
      e.target.checked = false;
      return toast('Hard mode can only be turned on at the start of a round');
    }
    state.settings.hard = e.target.checked; save();
  });
  $('set-contrast').addEventListener('change', (e) => { state.settings.contrast = e.target.checked; save(); applySettings(); });
  $('set-light').addEventListener('change', (e) => { state.settings.light = e.target.checked; save(); applySettings(); });
  $('set-haptics').addEventListener('change', (e) => { state.settings.haptics = e.target.checked; save(); });

  // ---------- Boot ----------
  applySettings();
  renderHeader();
  renderLevel();
  renderBoard();
  renderKeyboard();
  tickCountdown();
  setInterval(tickCountdown, 1000);
  pendingToasts.forEach((m, i) => setTimeout(() => toast(m, 3000), 400 + i * 3200));

  let firstVisit = false;
  try { firstVisit = !localStorage.getItem('glint:seen'); localStorage.setItem('glint:seen', '1'); } catch { /* ignore */ }
  if (firstVisit && state.stats.played === 0) showModal('modal-help');
  else if (state.game.status !== 'playing') setTimeout(() => openStats(true), 500);

  if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
