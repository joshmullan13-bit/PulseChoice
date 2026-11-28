// TenFold Unlimited extras: Rare Answers, List Rush and Clue Word. Uses the game's helpers from app.js (window.TF).
(() => {
  'use strict';
  const TF = window.TF;
  if (!TF) return;
  const { state, save, toast, sfx, buzz, confetti, fmt, esc, icon, stage, today } = TF;
  const $ = (id) => document.getElementById(id);
  const screen = TF.screen;
  const LISTS = window.TF_LISTS || [], WORDS = window.TF_WORDS || [];
  const byId = Object.fromEntries(LISTS.map((l) => [l.id, l]));
  Object.assign(TF.labels, { rare: 'Rare Answers', rush: 'List Rush', word: 'Clue Word' });

  // Which answer in a list (if any) matches what was typed.
  function matchAnswer(list, input) {
    for (let i = 0; i < list.answers.length; i++) if (list.answers[i].some((name) => TF.sameAnswer(input, name))) return i;
    return -1;
  }
  const keyOf = (list, i) => TF.norm(list.answers[i][0]).replace(/ /g, '');
  function timerBar(id) { return `<div class="timer" id="${id}"><div class="timer-fill" id="${id}-fill"></div><span class="timer-num" id="${id}-num"></span></div>`; }
  function runClock(id, seconds, startedAt, onEnd, isLive) {
    const tick = () => {
      if (!isLive()) return;
      const left = Math.max(0, seconds - (Date.now() - startedAt) / 1000);
      const fill = $(`${id}-fill`), num = $(`${id}-num`), box = $(id);
      if (!fill) return;
      fill.style.transform = `scaleX(${left / seconds})`;
      num.textContent = `${Math.ceil(left)}s`;
      box.classList.toggle('danger', left <= 5);
      if (left <= 0) return onEnd();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // ====================================================================== Rare Answers
  // Five open questions a day ("Name a planet"). Any right answer scores, and the fewer players who gave
  // the same answer, the more it's worth. Before many people have played, the list's order is the guess.
  const RARE_TIME = 25;
  const TIERS = [[0.3, 'Common', 'common'], [0.12, 'Uncommon', 'uncommon'], [0.04, 'Rare', 'rare'], [0.012, 'Epic', 'epic'], [0, 'Legendary', 'legend']];
  const rarePrompts = () => TF.shuffled(LISTS.filter((l) => l.answers.length >= 6), today * 31 + 7).slice(0, 5);
  function priorShare(list, i) {
    const w = list.answers.map((_, k) => 1 / Math.pow(k + 1.5, 0.9)), sum = w.reduce((a, b) => a + b, 0);
    return w[i] / sum;
  }
  function rareScore(share) {
    const pts = Math.round(10 + 90 * Math.pow(1 - Math.min(1, share / 0.4), 1.6));
    const tier = TIERS.find(([cut]) => share >= cut) || TIERS[TIERS.length - 1];
    return { pts, tier: tier[1], cls: tier[2] };
  }
  function rareState() {
    if (!state.rare || state.rare.day !== today) state.rare = { day: today, i: 0, picks: [], startedAt: null, done: false };
    return state.rare;
  }
  function renderRare() {
    TF.lobby();
    const R = rareState(), prompts = rarePrompts();
    if (R.done || R.i >= prompts.length) return renderRareDone(R, prompts);
    const list = prompts[R.i];
    if (!R.startedAt) { R.startedAt = Date.now(); save(); }
    screen.innerHTML = `<section class="hub mode-screen">
      <div class="eyebrow">Rare Answers · ${R.i + 1} of ${prompts.length}</div>
      <h2 class="hub-title">Name ${esc(list.one)}.</h2>
      <p class="fine">Any right answer scores. The rarer it is, the more it's worth. One try.</p>
      ${timerBar('rare-timer')}
      <form class="type-form" id="rare-form" autocomplete="off"><input id="rare-input" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Your answer" aria-label="Your answer" />
        <button class="go small" type="submit">Go</button></form>
      <div id="rare-result"></div>
      <button class="ghost" id="btn-back">Leave (this question counts as no answer)</button></section>`;
    const inp = $('rare-input');
    setTimeout(() => inp.focus(), 50);
    let sent = false;
    const send = () => { if (!sent) { sent = true; submitRare(R, list, inp.value); } };
    $('rare-form').addEventListener('submit', (e) => { e.preventDefault(); if (inp.value.trim()) send(); });
    $('btn-back').addEventListener('click', () => { if (!sent) { sent = true; R.picks.push({ id: list.id, input: '', ok: false, pts: 0 }); R.i++; R.startedAt = null; save(); } TF.back(); });
    runClock('rare-timer', RARE_TIME, R.startedAt, send, () => TF.view === 'rare' && !sent && $('rare-input') === inp);
  }
  async function submitRare(R, list, input) {
    const i = input.trim() ? matchAnswer(list, input) : -1;
    const box = $('rare-result');
    $('rare-input').disabled = true;
    const pick = { id: list.id, input: input.trim(), ok: i >= 0, pts: 0 };
    if (i < 0) {
      sfx('wrong'); buzz([40, 50, 40]);
      stage('react', 'wrong');
      box.innerHTML = `<div class="rare-card no"><b>${input.trim() ? `“${esc(input.trim())}” isn't on the list.` : "Time's up."}</b><span>For example: ${list.answers.slice(0, 3).map((a) => esc(a[0])).join(', ')}.</span></div>`;
    } else {
      const key = keyOf(list, i);
      let share = priorShare(list, i), top = null, total = 0;
      if (TF.ONLINE) {
        try {
          await TF.ensureName();
          const s = await TF.call('rare_submit', { p_day: today, p_prompt: list.id, p_answer: key });
          total = s.total; top = s.top;
          const K = 8; // blend real counts with the starting guess until plenty of people have played
          share = (Math.max(0, s.count - 1) + K * share) / (Math.max(0, s.total - 1) + K);
        } catch { /* offline: use the guess */ }
      }
      const r = rareScore(share);
      Object.assign(pick, { name: list.answers[i][0], pts: r.pts, tier: r.tier, cls: r.cls, share });
      sfx(r.pts >= 60 ? 'badge' : 'right'); buzz(25);
      stage('react', 'right');
      if (r.pts >= 70) confetti();
      box.innerHTML = `<div class="rare-card ${r.cls}"><em>${r.tier}</em><b>${esc(list.answers[i][0])}</b>
        <span>${total > 1 ? `About ${Math.max(1, Math.round(share * 100))}% of players said this.` : 'One of the first answers today.'} <strong>+${r.pts}</strong></span></div>
        ${top && top.length ? `<div class="rare-top"><span>Most said today:</span>${top.map((t) => `<i>${esc(t.answer)} · ${Math.round((t.count / Math.max(1, total)) * 100)}%</i>`).join('')}</div>` : ''}`;
    }
    R.picks.push(pick);
    R.i++;
    R.startedAt = null;
    save();
    const next = document.createElement('button');
    next.className = 'go'; next.textContent = R.i >= 5 ? 'See your score' : 'Next question';
    box.appendChild(next);
    next.addEventListener('click', () => (TF.view === 'rare' ? renderRare() : null));
  }
  function renderRareDone(R, prompts) {
    const total = R.picks.reduce((a, p) => a + p.pts, 0);
    if (!R.done) {
      R.done = true;
      state.stats.rareBest = Math.max(state.stats.rareBest || 0, total);
      TF.addXP(total / 4 + 10);
      TF.missionEvent('rounds2');
      save();
    }
    const best = R.picks.filter((p) => p.ok).sort((a, b) => b.pts - a.pts)[0];
    const emoji = { common: '⬜', uncommon: '🟩', rare: '🟦', epic: '🟪', legend: '🟨' };
    const grid = R.picks.map((p) => (p.ok ? emoji[p.cls] : '⬛')).join('');
    screen.innerHTML = `<section class="hub mode-screen">
      <div class="eyebrow">Rare Answers · Day #${today + 1}</div>
      <div class="final-score">${fmt(total)}</div><div class="pts-label">points · best ever ${fmt(state.stats.rareBest || total)}</div>
      <ol class="rare-list">${R.picks.map((p) => {
        const l = byId[p.id];
        return `<li class="${p.ok ? p.cls : 'no'}"><span>Name ${esc(l ? l.one : p.id)}</span><b>${p.ok ? esc(p.name) : p.input ? `✗ ${esc(p.input)}` : '—'}</b><em>${p.ok ? `${p.tier} +${p.pts}` : '0'}</em></li>`;
      }).join('')}</ol>
      ${best ? `<p class="compare">Best find: <b>${esc(best.name)}</b> (${best.tier}).</p>` : ''}
      <button class="share-btn" id="btn-rare-share">Share</button>
      <p class="fine">Five new questions tomorrow.</p>
      <button class="ghost" id="btn-more">More modes</button></section>`;
    $('btn-rare-share').addEventListener('click', () => TF.shareLink(TF.SITE, `TenFold Rare Answers #${today + 1}: ${total} pts\n${grid}${best ? `\nBest find: ${best.tier}` : ''}`));
    $('btn-more').addEventListener('click', () => TF.go('hub'));
  }

  // ====================================================================== List Rush
  const RUSH_TIME = 60;
  let rush = null;
  function renderRush() {
    TF.lobby();
    if (rush && rush.playing) return renderRushPlay();
    const featured = TF.shuffled(LISTS, today * 13 + 5)[0];
    const bests = state.rush || {};
    screen.innerHTML = `<section class="hub mode-screen">
      <div class="eyebrow">List Rush</div>
      <h2 class="hub-title">Sixty seconds. Name them all.</h2>
      <p class="lede">Type as many as you can before the clock runs out. Small typos are fine.</p>
      <button class="go" data-list="${featured.id}">Today's list: ${esc(featured.many)}</button>
      <div class="cat-grid">${LISTS.map((l) => `<button class="cat-btn" data-list="${l.id}"><b>${esc(l.many[0].toUpperCase() + l.many.slice(1))}</b><span>${bests[l.id] ? `Best ${bests[l.id]} of ${l.answers.length}` : `${l.answers.length} to find`}</span></button>`).join('')}</div>
      <button class="ghost" id="btn-more">More modes</button></section>`;
    screen.querySelector('.mode-screen').addEventListener('click', (e) => { const b = e.target.closest('[data-list]'); if (b) startRush(b.dataset.list); });
    $('btn-more').addEventListener('click', () => TF.go('hub'));
  }
  function startRush(id) {
    rush = { id, list: byId[id], found: [], startedAt: Date.now() + 600, playing: true, wrong: 0 };
    stage('seat', false);
    renderRushPlay();
  }
  function renderRushPlay() {
    const R = rush, l = R.list;
    screen.innerHTML = `<section class="hub mode-screen rush">
      <div class="eyebrow">List Rush · ${esc(l.many)}</div>
      <div class="rush-head"><b id="rush-count">${R.found.length}</b><span>of ${l.answers.length}</span></div>
      ${timerBar('rush-timer')}
      <form class="type-form" id="rush-form" autocomplete="off"><input id="rush-input" type="text" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Type and press Enter" aria-label="Your answer" />
        <button class="go small" type="submit">Add</button></form>
      <div class="rush-chips" id="rush-chips">${R.found.map((i) => `<i>${esc(l.answers[i][0])}</i>`).join('')}</div>
      <button class="ghost" id="btn-stop">I'm done</button></section>`;
    const inp = $('rush-input');
    setTimeout(() => inp.focus(), 50);
    $('rush-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const v = inp.value.trim();
      if (!v) return;
      const i = matchAnswer(l, v);
      if (i < 0) { R.wrong++; inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); sfx('wrong'); return; }
      if (R.found.includes(i)) { toast(`Already got ${l.answers[i][0]}`); inp.value = ''; return; }
      R.found.push(i);
      inp.value = '';
      sfx('right'); buzz(12);
      $('rush-count').textContent = R.found.length;
      $('rush-chips').insertAdjacentHTML('afterbegin', `<i class="new">${esc(l.answers[i][0])}</i>`);
      if (R.found.length === l.answers.length) endRush();
    });
    $('btn-stop').addEventListener('click', endRush);
    runClock('rush-timer', RUSH_TIME, R.startedAt, endRush, () => TF.view === 'rush' && R.playing);
  }
  function endRush() {
    const R = rush;
    if (!R || !R.playing) return;
    R.playing = false;
    const l = R.list, n = R.found.length;
    state.rush = state.rush || {};
    const prev = state.rush[l.id] || 0, record = n > prev;
    state.rush[l.id] = Math.max(prev, n);
    TF.addXP(n * 3 + (n === l.answers.length ? 50 : 0));
    TF.missionEvent('rounds2');
    save();
    sfx('finish');
    if (record && n >= 5) confetti();
    const missed = l.answers.map((a, i) => i).filter((i) => !R.found.includes(i));
    screen.innerHTML = `<section class="hub mode-screen">
      <div class="eyebrow">List Rush · ${esc(l.many)}</div>
      <div class="final-score">${n}<small> / ${l.answers.length}</small></div>
      <div class="pts-label">${record ? '🏆 New best!' : `Your best is ${state.rush[l.id]}`}</div>
      <div class="rush-chips done">${R.found.map((i) => `<i>${esc(l.answers[i][0])}</i>`).join('')}</div>
      ${missed.length ? `<details class="review"><summary>The ${missed.length} you missed</summary><div class="rush-chips missed">${missed.map((i) => `<i>${esc(l.answers[i][0])}</i>`).join('')}</div></details>` : '<p class="compare">You got every single one!</p>'}
      <button class="share-btn" id="btn-rush-share">Share</button>
      <div class="two"><button class="go" id="btn-rush-again">Try again</button><button class="ghost" id="btn-rush-lists">Other lists</button></div></section>`;
    $('btn-rush-share').addEventListener('click', () => TF.shareLink(TF.SITE, `TenFold List Rush: I named ${n} of ${l.answers.length} ${l.many} in 60 seconds. Can you beat that?`));
    $('btn-rush-again').addEventListener('click', () => startRush(l.id));
    $('btn-rush-lists').addEventListener('click', () => { rush = null; renderRush(); });
  }

  // ====================================================================== Clue Word
  // A five-letter answer to a trivia clue, six guesses. Green: right letter, right place. Gold: in the word, wrong place.
  const wordToday = () => WORDS[TF.shuffled(WORDS.map((_, i) => i), 9173)[today % WORDS.length]];
  function wordState() {
    if (!state.word || state.word.day !== today) state.word = { day: today, guesses: [], done: false, won: false };
    return state.word;
  }
  function score(guess, answer) {
    const res = Array(5).fill('absent'), left = {};
    for (let i = 0; i < 5; i++) { if (guess[i] === answer[i]) res[i] = 'hit'; else left[answer[i]] = (left[answer[i]] || 0) + 1; }
    for (let i = 0; i < 5; i++) if (res[i] !== 'hit' && left[guess[i]]) { res[i] = 'near'; left[guess[i]]--; }
    return res;
  }
  let typed = '';
  function renderWord() {
    TF.lobby();
    const W = wordState(), [answer, clue] = wordToday();
    const keyState = {};
    W.guesses.forEach((g) => score(g, answer).forEach((r, i) => {
      const k = g[i], rank = { hit: 3, near: 2, absent: 1 };
      if (!keyState[k] || rank[r] > rank[keyState[k]]) keyState[k] = r;
    }));
    const rows = Array.from({ length: 6 }, (_, r) => {
      const g = W.guesses[r], res = g ? score(g, answer) : null, cur = !g && r === W.guesses.length && !W.done;
      return `<div class="w-row ${cur ? 'cur' : ''}">${Array.from({ length: 5 }, (_, i) => {
        const ch = g ? g[i] : cur ? (typed[i] || '') : '';
        return `<i class="${res ? res[i] : ch ? 'typed' : ''}" style="${res ? `animation-delay:${i * 90}ms` : ''}">${ch}</i>`;
      }).join('')}</div>`;
    }).join('');
    const keys = ['QWERTYUIOP', 'ASDFGHJKL', '>ZXCVBNM<'];
    screen.innerHTML = `<section class="hub mode-screen word">
      <div class="eyebrow">Clue Word · Day #${today + 1}</div>
      <p class="w-clue">${esc(clue)}</p>
      <div class="w-grid" id="w-grid">${rows}</div>
      ${W.done ? `<div class="w-end"><b>${W.won ? ['Genius!', 'Brilliant!', 'Lovely stuff!', 'Grand!', 'Phew!', 'Just in time!'][W.guesses.length - 1] : `The answer was ${answer}`}</b>
          <span>Clue Word streak: ${state.stats.wordStreak || 0}</span>
          <button class="share-btn" id="btn-word-share">Share</button></div>`
        : `<div class="w-keys" id="w-keys">${keys.map((row) => `<div>${row.split('').map((k) => k === '>' ? '<button data-k="Enter" class="wide">Enter</button>'
          : k === '<' ? '<button data-k="Back" class="wide" aria-label="Delete">⌫</button>' : `<button data-k="${k}" class="${keyState[k] || ''}">${k}</button>`).join('')}</div>`).join('')}</div>`}
      <button class="ghost" id="btn-more">More modes</button></section>`;
    $('btn-more').addEventListener('click', () => TF.go('hub'));
    if (W.done) {
      $('btn-word-share').addEventListener('click', () => {
        const grid = W.guesses.map((g) => score(g, answer).map((r) => ({ hit: '🟩', near: '🟨', absent: '⬛' }[r])).join('')).join('\n');
        TF.shareLink(TF.SITE, `TenFold Clue Word #${today + 1} ${W.won ? W.guesses.length : 'X'}/6\n${grid}`);
      });
      return;
    }
    $('w-keys').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); });
  }
  function press(k) {
    const W = wordState();
    if (W.done || TF.view !== 'word') return;
    if (k === 'Back') typed = typed.slice(0, -1);
    else if (k === 'Enter') {
      if (typed.length < 5) { toast('Five letters, please'); return shakeRow(); }
      const [answer] = wordToday();
      W.guesses.push(typed);
      typed = '';
      if (W.guesses[W.guesses.length - 1] === answer || W.guesses.length >= 6) {
        W.done = true;
        W.won = W.guesses[W.guesses.length - 1] === answer;
        const st = state.stats;
        st.wordStreak = W.won ? (st.wordLastDay === today - 1 ? (st.wordStreak || 0) + 1 : 1) : 0;
        st.wordLastDay = today;
        TF.addXP(W.won ? 40 + (6 - W.guesses.length) * 10 : 5);
        TF.missionEvent('rounds2');
        if (W.won) { sfx('finish'); confetti(); stage('react', 'right'); } else { sfx('wrong'); stage('react', 'wrong'); }
      } else sfx('tick');
      save();
    } else if (/^[A-Z]$/.test(k) && typed.length < 5) typed += k;
    renderWord();
  }
  function shakeRow() { const r = document.querySelector('.w-row.cur'); if (r) { r.classList.remove('shake'); void r.offsetWidth; r.classList.add('shake'); } }
  document.addEventListener('keydown', (e) => {
    if (TF.view !== 'word' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.modal:not([hidden])')) return;
    if (e.key === 'Enter') press('Enter');
    else if (e.key === 'Backspace') press('Back');
    else if (/^[a-z]$/i.test(e.key)) press(e.key.toUpperCase());
  });

  // Every Unlimited mode checks for Unlimited first.
  const gate = (fn, what) => () => (TF.isPremium() ? fn() : (TF.go('hub'), TF.needPremium(what)));
  Object.assign(TF.views, { rare: gate(renderRare, 'Rare Answers'), rush: gate(renderRush, 'List Rush'), word: gate(renderWord, 'Clue Word') });
})();
