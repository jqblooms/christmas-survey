import { connect, DEMO, TEAMS, other, $, esc, sfx, unlock, isMuted, setMuted, setVolume, tileHTML, tileState, boardHTML, strikesHTML, lastHTML, snow, timeLeft } from './common.js';

const db = await connect();
const uid = db.uid, qs = new URLSearchParams(location.search), app = $('#app');
let code = null, base, S = null, PL = {}, me = null, seenMe = false, mine = {}, msg = '';
setVolume(.6);

async function init() {
  snow(18);
  const c = qs.get('c') || localStorage.getItem('xs-code');
  if (c) { const p = await db.get(`games/${c}/players/${uid}`); if (p && p.name) return enter(c); }
  renderJoin(c || '', '');
}
function renderJoin(c, err) {
  app.innerHTML = `<form class="join" id="jf"><h1>圣诞大调查<span>Christmas Big Survey</span></h1>
    <label>Game code<input id="code" inputmode="numeric" autocomplete="off" maxlength="5" value="${esc(c)}" required></label>
    <label>Your first name<input id="name" maxlength="16" autocomplete="off" required></label>
    <button class="go big">Join</button><p class="err">${esc(err)}</p>
    ${DEMO ? '<p class="note">Demo mode: works only in this browser.</p>' : ''}</form>`;
  $('#jf').onsubmit = async e => {
    e.preventDefault(); unlock(); sfx.click();
    const c2 = $('#code').value.trim(), name = $('#name').value.trim().slice(0, 16);
    if (!/^\d{5}$/.test(c2)) return renderJoin(c2, 'The game code has 5 numbers.');
    if (!name) return renderJoin(c2, 'Type your name.');
    const ph = await db.get(`games/${c2}/state/phase`);
    if (!ph) return renderJoin(c2, 'No game with that code. Check the big screen.');
    await db.update(`games/${c2}/players/${uid}`, { name, t: db.now() });
    enter(c2);
  };
}
function enter(c) {
  code = c; base = `games/${c}`; localStorage.setItem('xs-code', c);
  db.on(base + '/state', v => {
    if (v == null) { localStorage.removeItem('xs-code'); return renderJoin('', 'The game has finished. Thanks for playing!'); }
    const old = S; S = v; feedback(old); render();
  });
  db.on(base + '/players', v => {
    PL = v || {}; me = PL[uid] || null;
    if (me) seenMe = true;
    else if (seenMe) { localStorage.removeItem('xs-code'); return renderJoin(code, 'You were removed from the game. You can join again.'); }
    render();
  });
  document.addEventListener('pointerdown', unlock);
  setInterval(tick, 200);
}
function feedback(old) {
  if (!old || !me) return;
  const my = me.team, l = S.last, ol = old.last;
  if (l && JSON.stringify(l) !== JSON.stringify(ol) && l.team === my) (l.kind === 'hit' ? sfx.ding : sfx.strike)();
  if (S.phase !== old.phase) {
    if ((S.phase === 'play' && S.control === my) || (S.phase === 'steal' && S.control !== my) || S.phase === 'speed') sfx.start();
    if (S.phase === 'final') sfx.win();
    if (['play', 'steal', 'speed', 'faceoff', 'intro'].includes(S.phase)) msg = '';
  }
}
function tick() {
  const b = $('#tb'); if (!b || !S) return;
  const left = timeLeft(S, db.now()), dur = S.deadline && S.at ? S.deadline - S.at : 1;
  b.style.width = (S.paused ? 100 : Math.max(0, Math.min(100, left / dur * 100))) + '%';
  const n = $('#tn'); if (n) n.textContent = S.paused ? 'Paused' : Math.ceil(left / 1000) + 's';
}
const nm = u => esc(PL[u]?.name || '?');
const timer = () => `<div class="tbar"><i id="tb"></i><span id="tn"></span></div>`;
function tiles(kind, key, locked) {
  const chosen = mine[kind + key];
  return `<div class="tiles">${S.tiles.map((t, i) => tileHTML(t, i, S.mode, [tileState(S, i), locked || (kind !== 'v' && chosen != null) ? 'off' : '', chosen === i ? 'mine' : ''].join(' '))).join('')}</div>`;
}
function scores() { return `<div class="mscores"><span class="cA">${TEAMS.A.name} <b>${S.scores?.A || 0}</b></span><span class="cB">${TEAMS.B.name} <b>${S.scores?.B || 0}</b></span></div>`; }
function question() { return S.q ? `<div class="mq"><span class="zh">${esc(S.q.zh)}</span><small>${esc(S.q.py)}</small><small>${esc(S.q.en)}</small></div>` : ''; }
function body() {
  const my = me.team, T = TEAMS[my], fo = S.fo, ctl = S.control;
  switch (S.phase) {
    case 'lobby': {
      const mates = Object.entries(PL).filter(([, p]) => p.team === my && p.name).map(([u]) => nm(u));
      return `<div class="big">You're in!</div><div class="teamcard t${my}">${T.name}<span class="zh">${T.zh}</span></div><p>Watch the big screen. The game starts soon.</p><p class="mates">${mates.join(' · ')}</p>`;
    }
    case 'intro': return `${question()}<p class="hint">Words for this board. Which ones did most people say?</p>${tiles('x', '', true)}`;
    case 'faceoff': {
      const inFo = uid === fo.A || uid === fo.B, second = fo.first === fo.A ? fo.B : fo.A, picker = fo.stage === 'pick1' ? fo.first : second;
      if (fo.stage === 'buzz' && inFo) return `${question()}<p class="hint">Face-off! You vs <b>${nm(uid === fo.A ? fo.B : fo.A)}</b></p><button class="buzz" id="buzz">BUZZ!</button><p class="err">${esc(msg)}</p>`;
      if (fo.stage !== 'buzz' && picker === uid) return `${question()}<p class="you">Your answer! Pick the most popular one.</p>${timer()}${tiles('f', fo.key, false)}`;
      return `${question()}<p class="hint">Face-off: <b class="cA">${nm(fo.A)}</b> vs <b class="cB">${nm(fo.B)}</b></p>${boardHTML(S)}`;
    }
    case 'play':
      if (my === ctl) return `${question()}<p class="you">Your team is playing! Vote for an answer.</p>${timer()}${strikesHTML(S.strikes || 0)}${tiles('v', S.turn, false)}`;
      return `${question()}<p class="hint"><b class="c${ctl}">${TEAMS[ctl].name}</b> are playing. Get ready to steal!</p>${strikesHTML(S.strikes || 0)}${boardHTML(S)}${tiles('x', '', true)}`;
    case 'steal':
      if (my !== ctl) return `${question()}<p class="you steal">STEAL! One answer takes all the points.</p>${timer()}${tiles('v', S.turn, false)}`;
      return `${question()}<p class="hint"><b class="c${other(ctl)}">${TEAMS[other(ctl)].name}</b> are trying to steal…</p>${boardHTML(S)}`;
    case 'foResult': case 'playResult': case 'stealResult': case 'boardResult': {
      let extra = '';
      if (S.phase === 'foResult') extra = ctl ? `<p><b class="c${ctl}">${TEAMS[ctl].name}</b> play this board</p>` : '<p>New face-off!</p>';
      if (S.won && S.phase !== 'playResult') extra = `<p><b class="c${S.won.team}">${TEAMS[S.won.team].name}</b> win ${S.won.pts} points${S.won.team === my ? ' 🎉' : ''}</p>`;
      return `${question()}${S.phase === 'boardResult' ? '<div class="res hit">Board cleared!</div>' : lastHTML(S)}${extra}${S.phase !== 'foResult' ? strikesHTML(S.strikes || 0) : ''}${boardHTML(S)}`;
    }
    case 'revealAll': case 'roundEnd': return `${question()}${boardHTML(S)}${scores()}<p class="hint">Read the answers out loud!</p>`;
    case 'speedIntro': return `<div class="big">Speed round!</div><p class="lead">Now you play alone. 5 questions, 15 seconds each. Pick what you think most people said. Your points help your team.</p>`;
    case 'speed': {
      const c = mine['s' + S.si];
      return `${question()}${timer()}${c != null ? '<p class="you">Locked in!</p>' : '<p class="you">Pick one answer</p>'}${tiles('s', S.si, false)}`;
    }
    case 'speedResult': {
      const c = mine['s' + S.si], t = c != null ? S.tiles[c] : null, a = t && Object.values(S.board || {}).find(x => x.zh === t.zh);
      return `${question()}${t ? (a ? `<div class="res hit">✓ <span class="zh">${esc(t.zh)}</span> +${a.pts} points</div>` : `<div class="res miss">✕ <span class="zh">${esc(t.zh)}</span> was not on the board</div>`) : '<div class="res miss">No answer</div>'}${boardHTML(S)}`;
    }
    case 'final': {
      const w = S.scores.A === S.scores.B ? null : S.scores.A > S.scores.B ? 'A' : 'B';
      return `<div class="big">${w ? (w === my ? 'Your team wins!' : `${TEAMS[w].name} win!`) : "It's a draw!"}</div><div class="big zh">圣诞快乐！</div>${scores()}<p class="lead">You scored <b>${me.pts || 0}</b> points. Merry Christmas!</p>`;
    }
  }
  return '';
}
function render() {
  if (!S || !me) { app.innerHTML = '<p class="big">Joining…</p>'; return; }
  if (!me.team) { app.innerHTML = '<p class="big">Finding you a team…</p>'; return; }
  const T = TEAMS[me.team];
  app.innerHTML = `<div class="phone t${me.team}"><header class="sbar"><div><b>${esc(me.name)}</b><span>${T.name} <span class="zh">${T.zh}</span></span></div>
    <div class="pts">${me.pts || 0}<small>points</small></div><button id="mute" aria-label="Sound">${isMuted() ? 'Sound off' : 'Sound on'}</button></header>
    <main class="pbody">${S.paused ? '<p class="paused">Paused by the teacher</p>' : ''}${body()}</main></div>`;
  $('#mute').onclick = () => { setMuted(!isMuted()); unlock(); render(); };
  const bz = $('#buzz');
  if (bz) bz.onclick = async () => { bz.disabled = true; const ok = await db.claim(`${base}/in/b/${S.fo.key}`, uid); if (ok) sfx.buzz(); else { msg = 'Too slow!'; render(); } };
  app.querySelectorAll('.tile:not([disabled])').forEach(b => b.onclick = () => choose(+b.dataset.t));
  tick();
}
function choose(i) {
  sfx.click();
  if (S.phase === 'play' || S.phase === 'steal') { mine['v' + S.turn] = i; db.set(`${base}/in/v/${S.turn}/${uid}`, i); }
  else if (S.phase === 'faceoff') { if (mine['f' + S.fo.key] != null) return; mine['f' + S.fo.key] = i; db.set(`${base}/in/f/${S.fo.key}/${uid}`, i); }
  else if (S.phase === 'speed') { if (mine['s' + S.si] != null) return; mine['s' + S.si] = i; db.set(`${base}/in/s/${S.si}/${uid}`, i); }
  render();
}
init();
