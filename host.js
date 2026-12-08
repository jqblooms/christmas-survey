import { connect, DEMO, TEAMS, other, $, esc, shuffle, sfx, unlock, isMuted, setMuted, tileHTML, tileState, boardHTML, strikesHTML, lastHTML, snow, timeLeft } from './common.js';
import { BOARDS, SPEED, DEFAULT_PLAN } from './content.js';

const db = await connect();
const qs = new URLSearchParams(location.search);
const app = $('#app');
const now = () => db.now();
let code = qs.get('g'), base, S = null, PL = {}, IN = {}, stepping = false, lastSec = null, timers = false;

/* ---------- helpers ---------- */
function put(p = {}) { S = { ...S, ...p }; db.set(base + '/state', JSON.parse(JSON.stringify(S))); render(); }
const teamList = t => Object.entries(PL).filter(([, p]) => p.team === t && p.name).sort((x, y) => (x[1].t || 0) - (y[1].t || 0)).map(x => x[0]);
const nm = u => esc(PL[u]?.name || '?');
const team = u => PL[u]?.team;
const isSpeed = () => S.phase?.startsWith('speed');
const curQ = () => (isSpeed() ? SPEED[S.si] : BOARDS[S.bid]);
const ansOf = t => (t == null || t < 0 || !S.tiles[t] ? -1 : curQ().a.findIndex(a => a[0] === S.tiles[t].zh));
const allRevealed = () => Object.keys(S.board || {}).length >= S.n;
const multFor = r => { const L = S.plan.length; return r < Math.ceil(L * .4) ? 1 : r < Math.ceil(L * .75) ? 2 : 3; };
function givePts(uids, pts) { uids.forEach(u => { if (!PL[u]) return; const v = (PL[u].pts || 0) + pts; PL[u].pts = v; db.set(`${base}/players/${u}/pts`, v); }); }
function setIn(path, v) { let o = IN; for (const k of path.slice(0, -1)) { o[k] = o[k] || {}; o = o[k]; } o[path.at(-1)] = v; db.set(base + '/in/' + path.join('/'), v); }

/* ---------- start / resume ---------- */
async function init() {
  snow();
  if (code) {
    const g = await db.get(`games/${code}`);
    if (g && g.host === db.uid && g.state) { base = `games/${code}`; S = g.state; listen(); return; }
    code = null;
  }
  app.innerHTML = `<div class="start"><h1>圣诞大调查<span>Christmas Big Survey</span></h1>
    <p>A two-team survey game for Chinese characters. Students join on their phones with a game code.</p>
    <button class="big" id="create">Create a game</button>
    ${DEMO ? '<p class="note">Demo mode: Firebase is not set up yet, so this only works in this browser. Open the student page in other tabs to try it.</p>' : ''}</div>`;
  $('#create').onclick = create;
}
async function create() {
  unlock();
  let c;
  for (let i = 0; i < 8; i++) { c = String(10000 + Math.floor(Math.random() * 90000)); if (!(await db.get(`games/${c}/host`))) break; }
  code = c; base = `games/${c}`;
  S = { phase: 'lobby', scores: { A: 0, B: 0 }, turn: 0, plan: DEFAULT_PLAN.slice(), T: 20, spts: {} };
  await db.set(base, { host: db.uid, created: now(), state: S });
  history.replaceState(null, '', '?g=' + c + (qs.has('demo') ? '&demo' : ''));
  listen();
}
function listen() {
  let n = -1;
  db.on(base + '/players', v => {
    PL = v || {};
    for (const [u, p] of Object.entries(PL)) if (!p.team && p.name) {
      const t = teamList('A').length <= teamList('B').length ? 'A' : 'B'; p.team = t; db.set(`${base}/players/${u}/team`, t);
    }
    const c = Object.keys(PL).length; if (n >= 0 && c > n) sfx.join(); n = c;
    render();
  });
  db.on(base + '/in', v => { IN = v || {}; step(); const st = $('.status'); if (st && ['play', 'steal', 'speed', 'faceoff'].includes(S.phase)) st.innerHTML = status(); else render(); });
  if (!timers) { timers = true; setInterval(step, 250); setInterval(tickUI, 200); }
  document.addEventListener('pointerdown', unlock);
  render();
}

/* ---------- game flow (the host is the referee) ---------- */
function startRound(r) {
  const bid = S.plan[r], bd = BOARDS[bid], mult = multFor(r);
  put({ phase: 'intro', r, bid, si: null, q: { zh: bd.q[0], py: bd.q[1], en: bd.q[2] }, mode: mult === 1 ? 'full' : mult === 2 ? 'py' : 'zh', mult,
    tiles: shuffle([...bd.a, ...bd.d]).map(([zh, py, en]) => ({ zh, py, en })), n: bd.a.length,
    board: {}, revT: {}, wrong: {}, strikes: 0, control: null, bank: 0, fo: null, foTry: 0, last: null, won: null, deadline: null, auto: null,
    started: S.started || now() });
  sfx.start();
}
function startFaceoff() {
  const A = teamList('A'), B = teamList('B');
  if (!A.length || !B.length) { S.control = A.length ? 'A' : 'B'; return startPlay(); }
  const k = S.r + (S.foTry || 0);
  put({ phase: 'faceoff', fo: { A: A[k % A.length], B: B[k % B.length], key: `${S.r}_${S.foTry || 0}`, stage: 'buzz', first: null }, deadline: now() + 15000, at: now(), last: null, auto: null });
  sfx.start();
}
function judge(t, tm, backers) {
  if (t == null || t < 0) { S.last = { kind: 'none', team: tm }; sfx.strike(); return -1; }
  const ai = ansOf(t);
  if (ai >= 0 && !S.board?.[ai]) {
    const [zh, py, en, pts] = curQ().a[ai];
    S.board = { ...(S.board || {}), [ai]: { zh, py, en, pts, by: tm } };
    S.revT = { ...(S.revT || {}), [t]: true };
    S.bank = (S.bank || 0) + pts;
    S.last = { kind: 'hit', t, ai, team: tm, pts };
    givePts(backers, pts); sfx.reveal();
    return ai;
  }
  S.wrong = { ...(S.wrong || {}), [t]: true };
  S.last = { kind: 'miss', t, team: tm }; sfx.strike();
  return -1;
}
function stepFaceoff(t) {
  const fo = { ...S.fo };
  if (fo.stage === 'buzz') {
    const b = IN.b?.[fo.key];
    if (b && (b === fo.A || b === fo.B)) fo.first = b;
    else if (t > S.deadline) fo.first = S.r % 2 ? fo.B : fo.A;
    else return;
    fo.stage = 'pick1'; sfx.buzz();
    return put({ fo, deadline: t + 15000, at: t });
  }
  const second = fo.first === fo.A ? fo.B : fo.A, picker = fo.stage === 'pick1' ? fo.first : second;
  const pick = IN.f?.[fo.key]?.[picker];
  if (pick == null && t <= S.deadline) return;
  const ai = judge(pick ?? -1, team(picker), [picker]);
  if (fo.stage === 'pick1') {
    fo.p1 = ai;
    if (ai === 0) return afterFo(fo, team(picker), t);
    fo.stage = 'pick2';
    return put({ fo, deadline: t + 15000, at: t });
  }
  fo.p2 = ai;
  if (fo.p1 < 0 && ai < 0) {
    if ((S.foTry || 0) < 1) return put({ fo, foTry: (S.foTry || 0) + 1, phase: 'foResult', control: null, deadline: null, auto: { at: t + 3000, go: 'faceoff' } });
    return afterFo(fo, team(fo.first), t);
  }
  afterFo(fo, team(ai >= 0 && (fo.p1 < 0 || ai < fo.p1) ? second : fo.first), t);
}
function afterFo(fo, tm, t) { put({ fo, control: tm, phase: 'foResult', deadline: null, auto: { at: t + 3200, go: 'play' } }); }
function startPlay() {
  if (allRevealed()) return boardWon(S.control);
  put({ phase: 'play', turn: (S.turn || 0) + 1, deadline: now() + S.T * 1000, at: now(), auto: null });
}
function startSteal() { put({ phase: 'steal', turn: S.turn + 1, deadline: now() + (S.T + 5) * 1000, at: now(), auto: null }); sfx.steal(); }
function stepVote(t) {
  const voters = S.phase === 'play' ? S.control : other(S.control), members = teamList(voters);
  const valid = Object.entries(IN.v?.[S.turn] || {}).filter(([u, x]) => PL[u]?.team === voters && S.tiles[x] && !S.revT?.[x] && !S.wrong?.[x]);
  if (valid.length < members.length && t <= S.deadline) return;
  const cnt = {}; valid.forEach(([, x]) => { cnt[x] = (cnt[x] || 0) + 1; });
  let best = -1, bc = 0;
  for (const [x, c] of Object.entries(cnt)) if (c > bc || (c === bc && Math.random() < .5)) { best = +x; bc = c; }
  const ai = judge(best, voters, valid.filter(([, x]) => x === best).map(([u]) => u));
  S.last.votes = bc; S.last.total = valid.length;
  if (S.phase === 'play') {
    if (ai >= 0) { if (allRevealed()) return boardWon(S.control); return put({ phase: 'playResult', deadline: null, auto: { at: t + 2800, go: 'play' } }); }
    S.strikes = (S.strikes || 0) + 1;
    return put({ phase: 'playResult', deadline: null, auto: { at: t + 2800, go: S.strikes >= 3 ? 'steal' : 'play' } });
  }
  award(ai >= 0 ? voters : S.control);
  S.last.kind = ai >= 0 ? 'steal' : 'stealMiss';
  if (ai >= 0) setTimeout(sfx.steal, 600);
  put({ phase: 'stealResult', deadline: null, auto: { at: t + 3800, go: 'revealNext' } });
}
function award(tm) { const pts = (S.bank || 0) * S.mult; S.scores = { ...S.scores, [tm]: (S.scores[tm] || 0) + pts }; S.won = { team: tm, pts }; }
function boardWon(tm) { award(tm); setTimeout(sfx.win, 400); put({ phase: 'boardResult', deadline: null, auto: { at: now() + 4000, go: 'revealNext' } }); }
function revealNext() {
  const q = curQ(), i = q.a.findIndex((_, k) => !S.board?.[k]);
  if (i < 0) return put({ phase: isSpeed() ? S.phase : 'roundEnd', auto: null });
  const [zh, py, en, pts] = q.a[i];
  S.board = { ...(S.board || {}), [i]: { zh, py, en, pts, by: null } };
  const t = S.tiles.findIndex(x => x.zh === zh); if (t >= 0) S.revT = { ...(S.revT || {}), [t]: true };
  sfx.ding();
  put({ phase: 'revealAll', auto: { at: now() + 1300, go: 'revealNext' } });
}
function endBoard() { if (S.control && !S.won) award(S.control); put({ phase: 'revealAll', deadline: null, auto: { at: now() + 400, go: 'revealNext' } }); }
function startSpeed(i) {
  const q = SPEED[i];
  put({ phase: 'speed', si: i, q: { zh: q.q[0], py: q.q[1], en: q.q[2] }, mode: 'py', mult: 1, n: q.a.length,
    tiles: shuffle([...q.a, ...q.d]).map(([zh, py, en]) => ({ zh, py, en })), board: {}, revT: {}, wrong: {}, counts: {},
    deadline: now() + 15000, at: now(), last: null, auto: null });
  sfx.start();
}
function stepSpeed(t) {
  const ans = IN.s?.[S.si] || {}, everyone = Object.keys(PL).filter(u => PL[u].team);
  if (Object.keys(ans).filter(u => PL[u]).length < everyone.length && t <= S.deadline) return;
  const counts = {}, spts = { ...(S.spts || {}) };
  for (const [u, x] of Object.entries(ans)) {
    if (!PL[u]) continue;
    counts[x] = (counts[x] || 0) + 1;
    const ai = ansOf(x); if (ai >= 0) { const p = curQ().a[ai][3]; givePts([u], p); spts[u] = (spts[u] || 0) + p; }
  }
  const board = {}; curQ().a.forEach(([zh, py, en, pts], k) => { board[k] = { zh, py, en, pts, by: null }; });
  const revT = {}; S.tiles.forEach((x, k) => { if (curQ().a.some(a => a[0] === x.zh)) revT[k] = true; });
  sfx.reveal();
  put({ phase: 'speedResult', counts, spts, board, revT, deadline: null });
}
function finish() {
  const bonus = {};
  for (const t of ['A', 'B']) { const m = teamList(t); bonus[t] = m.length ? Math.round(m.reduce((s, u) => s + (S.spts?.[u] || 0), 0) / m.length) : 0; }
  put({ phase: 'final', bonus, scores: { A: S.scores.A + bonus.A, B: S.scores.B + bonus.B }, deadline: null, auto: null });
  sfx.win();
}
const GO = { play: startPlay, steal: startSteal, faceoff: startFaceoff, revealNext };

/* ---------- practice bots (for rehearsing alone) ---------- */
const BOTN = ['Rudolph', 'Holly', 'Frosty', 'Noel', 'Ivy', 'Comet', 'Blitzen', 'Star'];
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; };
function botPick() {
  const avail = S.tiles.map((_, i) => i).filter(i => !S.revT?.[i] && !S.wrong?.[i]), good = avail.filter(i => ansOf(i) >= 0);
  const pool = Math.random() < .6 && good.length ? good : avail; return pool[Math.floor(Math.random() * pool.length)];
}
function botAct(t) {
  const bot = u => u && u.startsWith('bot') && PL[u], ready = (u, k) => t > (S.at || 0) + 1500 + hash(u + k) % 4000;
  if (S.phase === 'faceoff') {
    const fo = S.fo;
    if (fo.stage === 'buzz') { for (const u of [fo.A, fo.B]) if (bot(u) && ready(u, fo.key) && !IN.b?.[fo.key]) setIn(['b', fo.key], u); }
    else { const p = fo.stage === 'pick1' ? fo.first : (fo.first === fo.A ? fo.B : fo.A); if (bot(p) && ready(p, fo.key + fo.stage) && IN.f?.[fo.key]?.[p] == null) setIn(['f', fo.key, p], botPick()); }
  }
  if (S.phase === 'play' || S.phase === 'steal') {
    for (const u of teamList(S.phase === 'play' ? S.control : other(S.control))) if (bot(u) && ready(u, 'v' + S.turn) && IN.v?.[S.turn]?.[u] == null) setIn(['v', S.turn, u], botPick());
  }
  if (S.phase === 'speed') for (const u of Object.keys(PL)) if (bot(u) && ready(u, 's' + S.si) && IN.s?.[S.si]?.[u] == null) setIn(['s', S.si, u], botPick());
}

function step() {
  if (!S || S.paused || stepping) return;
  stepping = true;
  try {
    const t = now();
    botAct(t);
    if (S.auto && t >= S.auto.at) { const go = S.auto.go; S.auto = null; GO[go](); }
    else if (S.phase === 'faceoff') stepFaceoff(t);
    else if (S.phase === 'play' || S.phase === 'steal') stepVote(t);
    else if (S.phase === 'speed') stepSpeed(t);
  } finally { stepping = false; }
}

/* ---------- drawing ---------- */
function tickUI() {
  const el = $('#timer'); if (!el || !S) return;
  if (S.paused) { el.textContent = 'Paused'; el.className = 'timer'; return; }
  const ms = timeLeft(S, now()), s = Math.ceil(ms / 1000);
  el.textContent = S.deadline ? s : ''; el.className = 'timer' + (S.deadline && s <= 5 ? ' low' : '');
  if (S.deadline && s !== lastSec) { if (s <= 5 && s > 0) sfx.tick(); if (s === 0 && lastSec > 0) sfx.timeUp(); }
  lastSec = s;
  const c = $('#clock'); if (c && S.started) { const m = Math.floor((now() - S.started) / 60000); c.textContent = `Lesson clock ${m} min`; }
}
function teamBox(t) {
  const T = TEAMS[t], on = S.control === t && ['play', 'playResult', 'foResult'].includes(S.phase);
  return `<div class="score t${t} ${on ? 'on' : ''}"><span>${T.name} <span class="zh">${T.zh}</span></span><b>${S.scores?.[t] || 0}</b><small>${teamList(t).length} players</small></div>`;
}
function status() {
  const fo = S.fo, l = S.last;
  switch (S.phase) {
    case 'intro': return `Read the question together. Check the words, then start the face-off.`;
    case 'faceoff':
      if (fo.stage === 'buzz') return `Face-off! <b class="cA">${nm(fo.A)}</b> vs <b class="cB">${nm(fo.B)}</b>: buzz on your phone!`;
      return `<b>${nm(fo.stage === 'pick1' ? fo.first : (fo.first === fo.A ? fo.B : fo.A))}</b>, pick an answer on your phone`;
    case 'foResult': return lastHTML(S) + (S.control ? `<p><b class="c${S.control}">${TEAMS[S.control].name}</b> play this board!</p>` : '<p>Nobody found an answer. New face-off!</p>');
    case 'play': { const v = Object.keys(IN.v?.[S.turn] || {}).filter(u => team(u) === S.control).length; return `<b class="c${S.control}">${TEAMS[S.control].name}</b>, vote on your phones (${v} of ${teamList(S.control).length} voted)`; }
    case 'playResult': return lastHTML(S) + (l?.total ? `<p>${l.votes} of ${l.total} votes</p>` : '') + (S.strikes >= 3 ? `<p><b class="c${other(S.control)}">${TEAMS[other(S.control)].name}</b> get a chance to steal!</p>` : '');
    case 'steal': { const o = other(S.control), v = Object.keys(IN.v?.[S.turn] || {}).filter(u => team(u) === o).length; return `<b class="c${o}">${TEAMS[o].name}</b>: steal! One answer to take all ${S.bank * S.mult} points (${v} of ${teamList(o).length} voted)`; }
    case 'stealResult': return lastHTML(S) + `<p>${l.kind === 'steal' ? 'Stolen!' : 'Steal failed!'} <b class="c${S.won.team}">${TEAMS[S.won.team].name}</b> win ${S.won.pts} points</p>`;
    case 'boardResult': return `<div class="res hit">Board cleared!</div><p><b class="c${S.won.team}">${TEAMS[S.won.team].name}</b> win ${S.won.pts} points</p>`;
    case 'revealAll': return 'The rest of the board…';
    case 'roundEnd': return S.won ? `<b class="c${S.won.team}">${TEAMS[S.won.team].name}</b> won ${S.won.pts} points on this board. Read the answers aloud together.` : 'Read the answers aloud together.';
    case 'speed': { const a = Object.keys(IN.s?.[S.si] || {}).length; return `Everyone answers alone: ${a} of ${Object.keys(PL).length} answered`; }
    case 'speedResult': return 'Survey answers, and how many of you chose each one';
    default: return '';
  }
}
function buttons() {
  const last = S.r + 1 >= S.plan.length;
  const b = [];
  if (S.phase === 'intro') b.push(['go', 'Start face-off', () => startFaceoff()]);
  if (['faceoff', 'foResult', 'play', 'playResult', 'steal', 'stealResult', 'speed'].includes(S.phase)) {
    b.push(['', S.paused ? 'Resume' : 'Pause', () => S.paused ? put({ paused: false, deadline: S.remain != null ? now() + S.remain : null, remain: null }) : put({ paused: true, remain: S.deadline ? S.deadline - now() : null, deadline: null })]);
    if (S.phase !== 'speed') b.push(['', 'End this board', endBoard]);
  }
  if (S.phase === 'roundEnd') {
    b.push(['go', last ? 'Speed round' : 'Next board', () => last ? put({ phase: 'speedIntro', auto: null }) : startRound(S.r + 1)]);
    if (!last) b.push(['', 'Skip to speed round', () => put({ phase: 'speedIntro', auto: null })]);
  }
  if (S.phase === 'speedIntro') b.push(['go', 'Start speed round', () => startSpeed(0)]);
  if (S.phase === 'speedResult') b.push(['go', S.si + 1 < SPEED.length ? 'Next question' : 'Final scores', () => S.si + 1 < SPEED.length ? startSpeed(S.si + 1) : finish()]);
  if (S.phase === 'final') b.push(['', 'Finish and delete game', async () => { await db.remove(base); location.href = location.pathname + (qs.has('demo') ? '?demo' : ''); }]);
  b.push(['', isMuted() ? 'Sound off' : 'Sound on', () => { setMuted(!isMuted()); render(); }]);
  return b;
}
function render() {
  if (!S) return;
  if (S.phase === 'lobby') return renderLobby();
  const sp = isSpeed(), T = S.tiles || [];
  let main;
  if (S.phase === 'speedIntro') main = `<div class="center"><h2>Speed round <span class="zh">闪电轮</span></h2><p class="lead">Everyone plays alone now. 5 quick questions, 15 seconds each. Pick the answer you think most people said.</p><p class="lead">Your team gets the <b>average</b> of its players' points, so every answer counts.</p></div>`;
  else if (S.phase === 'final') {
    const w = S.scores.A === S.scores.B ? null : S.scores.A > S.scores.B ? 'A' : 'B';
    const mvp = Object.entries(PL).filter(([, p]) => p.name).sort((x, y) => (y[1].pts || 0) - (x[1].pts || 0)).slice(0, 5);
    main = `<div class="center"><h2>${w ? `<span class="c${w}">${TEAMS[w].name}</span> win!` : "It's a draw!"} <span class="zh">圣诞快乐！</span></h2>
      <p class="lead">Speed round bonus: ${TEAMS.A.name} +${S.bonus.A}, ${TEAMS.B.name} +${S.bonus.B}</p>
      <ol class="mvp">${mvp.map(([u, p]) => `<li><span class="c${p.team}">${esc(p.name)}</span><b>${p.pts || 0}</b></li>`).join('')}</ol><p>Top scorers: points for answers they found</p></div>`;
  } else {
    const counts = S.phase === 'speedResult' ? S.counts || {} : null;
    main = `<div class="hboard">${boardHTML(S)}${!sp ? `<div class="bank">Bank <b>${S.bank || 0}</b>${S.mult > 1 ? ` × ${S.mult}` : ''}</div>` : ''}</div>
      <div class="side"><div class="stat"><div id="timer" class="timer"></div>${!sp ? strikesHTML(S.strikes || 0) : ''}</div>
      <div class="status">${status()}</div>
      <div class="tiles">${T.map((t, i) => tileHTML(t, i, S.mode, tileState(S, i) + ' off', counts ? `<i class="cnt">${counts[i] || 0}</i>` : '')).join('')}</div></div>`;
  }
  const head = sp || S.phase === 'final' ? (S.phase === 'final' ? 'Final scores' : `Speed round ${S.phase === 'speedIntro' ? '' : (S.si + 1) + ' of ' + SPEED.length}`) : `Board ${S.r + 1} of ${S.plan.length}${S.mult > 1 ? ` · <span class="x">×${S.mult} points</span>` : ''}`;
  app.innerHTML = `<div class="host">
    <div class="top">${teamBox('A')}<div class="qbox"><small>${head}</small>${S.q && S.phase !== 'final' && S.phase !== 'speedIntro' ? `<h1 class="zh">${esc(S.q.zh)}</h1><p><span class="py">${esc(S.q.py)}</span> · ${esc(S.q.en)}</p>` : '<h1>圣诞大调查</h1>'}</div>${teamBox('B')}</div>
    <div class="mid ${S.phase === 'final' || S.phase === 'speedIntro' ? 'one' : ''}">${main}</div>
    <div class="foot"><span id="clock" class="clock"></span><span class="code">Code <b>${code}</b></span>${S.paused ? '<b class="paused">Paused</b>' : ''}<div class="btns">${buttons().map(([c, l], i) => `<button class="${c}" data-b="${i}">${l}</button>`).join('')}</div></div></div>`;
  const bs = buttons();
  app.querySelectorAll('[data-b]').forEach(el => { el.onclick = () => { unlock(); sfx.click(); bs[+el.dataset.b][2](); }; });
  tickUI();
}
function joinURL() { const u = new URL('./', location.href); u.search = `?c=${code}` + (qs.has('demo') ? '&demo' : ''); return u.href; }
function renderLobby() {
  const url = joinURL();
  let qr = '';
  try { if (window.qrcode) { const q = window.qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 5, margin: 2, scalable: true }); } } catch { }
  const col = t => `<div class="tcol t${t}"><h2>${TEAMS[t].name} <span class="zh">${TEAMS[t].zh}</span></h2><ul>${teamList(t).map(u => `<li><span>${nm(u)}</span><button data-mv="${u}" title="Move to other team">Move</button><button data-kick="${u}" title="Remove">✕</button></li>`).join('') || '<li class="none">Nobody yet</li>'}</ul></div>`;
  const mins = S.plan.length * 5 + 8;
  app.innerHTML = `<div class="lobby">
    <div class="joinbox"><h1>圣诞大调查<span>Christmas Big Survey</span></h1><p>Join on your phone:</p><div class="url">${esc(url.replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</div><p>Game code</p><div class="gcode">${code}</div><div class="qr">${qr}</div>
      ${DEMO ? `<p class="note">Demo mode. <a href="${esc(url)}" target="_blank">Open a student screen</a> in a new tab.</p>` : ''}</div>
    <div class="teams">${col('A')}${col('B')}
      <div class="setup"><h2>Boards <small>${S.plan.length} boards + speed round ≈ ${mins} minutes</small></h2>
        <div class="blist">${BOARDS.map((b, i) => `<label><input type="checkbox" data-bd="${i}" ${S.plan.includes(i) ? 'checked' : ''}> <span class="zh">${esc(b.q[0])}</span> <small>${esc(b.q[2])}</small></label>`).join('')}</div>
        <div class="row"><label>Answer time <select id="T">${[15, 20, 30, 40].map(s => `<option ${S.T === s ? 'selected' : ''}>${s}</option>`).join('')}</select> seconds</label>
        <button id="bots">Add 4 practice bots</button><button id="snd">${isMuted() ? 'Sound off' : 'Sound on'}</button></div>
        <p class="hint">Points: first boards ×1 with English on the tiles, middle boards ×2 with pinyin only, last boards ×3 with characters only.</p>
        <button class="go big" id="start" ${teamList('A').length + teamList('B').length && S.plan.length ? '' : 'disabled'}>Start game</button></div></div></div>`;
  app.querySelectorAll('[data-mv]').forEach(b => b.onclick = () => db.set(`${base}/players/${b.dataset.mv}/team`, other(team(b.dataset.mv))));
  app.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => db.remove(`${base}/players/${b.dataset.kick}`));
  app.querySelectorAll('[data-bd]').forEach(c => c.onchange = () => put({ plan: BOARDS.map((_, i) => i).filter(i => app.querySelector(`[data-bd="${i}"]`).checked) }));
  $('#T').onchange = e => put({ T: +e.target.value });
  $('#snd').onclick = () => { setMuted(!isMuted()); unlock(); render(); };
  $('#bots').onclick = () => { const n = Object.keys(PL).filter(u => u.startsWith('bot')).length, up = {}; for (let i = 0; i < 4; i++) { up[`bot${n + i + 1}/name`] = 'Bot ' + BOTN[(n + i) % 8]; up[`bot${n + i + 1}/t`] = now() + i; } db.update(base + '/players', up); };
  $('#start').onclick = () => { unlock(); startRound(0); };
}
init();
