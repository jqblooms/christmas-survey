import { firebaseConfig } from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const qs = new URLSearchParams(location.search);
export const DEMO = !firebaseConfig.apiKey || qs.has('demo');
export const TEAMS = {
  A: { name: 'Team Reindeer', zh: '驯鹿队', col: '#e23b4c' },
  B: { name: 'Team Snowman', zh: '雪人队', col: '#2f8fe6' }
};
export const other = t => (t === 'A' ? 'B' : 'A');
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- database: Firebase Realtime Database, or a same-browser demo ---------- */
export async function connect() { return DEMO ? localDb() : fbDb(); }

async function fbDb() {
  const [{ initializeApp }, A, D] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')]);
  const app = initializeApp(firebaseConfig), auth = A.getAuth(app);
  await auth.authStateReady();
  if (!auth.currentUser) await A.signInAnonymously(auth);
  const db = D.getDatabase(app), r = p => D.ref(db, p);
  let off = 0;
  D.onValue(r('.info/serverTimeOffset'), s => { off = s.val() || 0; });
  return {
    demo: false, uid: auth.currentUser.uid, now: () => Date.now() + off,
    get: async p => (await D.get(r(p))).val(),
    set: (p, v) => D.set(r(p), v).catch(e => console.warn('write failed', p, e)),
    update: (p, v) => D.update(r(p), v).catch(e => console.warn('update failed', p, e)),
    remove: p => D.remove(r(p)),
    on: (p, cb) => D.onValue(r(p), s => cb(s.val())),
    claim: (p, v) => D.runTransaction(r(p), cur => (cur === null ? v : undefined)).then(res => res.committed, () => false)
  };
}

function localDb() {
  const KEY = 'xmas-survey-demo';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  let tree = load();
  const bc = new BroadcastChannel(KEY), subs = [];
  let uid = sessionStorage.getItem('demo-uid');
  if (!uid) { uid = 'u' + Math.random().toString(36).slice(2, 9); sessionStorage.setItem('demo-uid', uid); }
  const parts = p => p.split('/').filter(Boolean);
  const getP = p => parts(p).reduce((o, k) => (o == null ? null : (o[k] ?? null)), tree);
  const setP = (p, v) => {
    const ks = parts(p); let o = tree;
    for (let i = 0; i < ks.length - 1; i++) { if (typeof o[ks[i]] !== 'object' || o[ks[i]] === null) o[ks[i]] = {}; o = o[ks[i]]; }
    if (v == null) delete o[ks.at(-1)]; else o[ks.at(-1)] = JSON.parse(JSON.stringify(v));
  };
  const fire = () => subs.slice().forEach(s => { const v = getP(s.p), j = JSON.stringify(v); if (j !== s.last) { s.last = j; s.cb(v == null ? null : JSON.parse(j)); } });
  const commit = () => { localStorage.setItem(KEY, JSON.stringify(tree)); bc.postMessage(1); fire(); };
  bc.onmessage = () => { tree = load(); fire(); };
  const w = fn => { tree = load(); fn(); commit(); return Promise.resolve(); };
  return {
    demo: true, uid, now: () => Date.now(),
    get: async p => { tree = load(); return getP(p); },
    set: (p, v) => w(() => setP(p, v)),
    update: (p, o) => w(() => Object.entries(o).forEach(([k, v]) => setP(p + '/' + k, v))),
    remove: p => w(() => setP(p, null)),
    on: (p, cb) => { const s = { p, cb, last: undefined }; subs.push(s); queueMicrotask(fire); return () => subs.splice(subs.indexOf(s), 1); },
    claim: async (p, v) => { tree = load(); if (getP(p) != null) return false; setP(p, v); commit(); return true; }
  };
}

/* ---------- sound effects, synthesised with Web Audio (no files needed) ---------- */
let ac = null, vol = 1;
let muted = localStorage.getItem('xs-mute') === '1';
export const isMuted = () => muted;
export function setMuted(m) { muted = m; localStorage.setItem('xs-mute', m ? '1' : '0'); }
export function setVolume(v) { vol = v; }
export function unlock() {
  try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch { }
}
function tone(f, t, d, type = 'sine', g = .2, f2) {
  const o = ac.createOscillator(), v = ac.createGain(), t0 = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + d);
  v.gain.setValueAtTime(0, t0); v.gain.linearRampToValueAtTime(g * vol, t0 + .012); v.gain.exponentialRampToValueAtTime(.0008, t0 + d);
  o.connect(v).connect(ac.destination); o.start(t0); o.stop(t0 + d + .05);
}
function bells(t, n = 6, g = .12) {
  for (let i = 0; i < n; i++) { const s = t + i * .07; tone(2637 + (i % 3) * 300, s, .18, 'triangle', g); tone(3520, s + .02, .12, 'sine', g * .6); }
}
const play = fn => { if (!ac || muted) return; try { fn(); } catch { } };
export const sfx = {
  click: () => play(() => tone(760, 0, .07, 'triangle', .15)),
  join: () => play(() => bells(0, 4, .08)),
  start: () => play(() => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .3, 'triangle', .18)); bells(.36, 5); }),
  buzz: () => play(() => { tone(880, 0, .16, 'square', .14); tone(1175, .14, .3, 'square', .14); }),
  reveal: () => play(() => { [784, 988, 1175].forEach((f, i) => tone(f, i * .06, .2, 'triangle', .16)); tone(1568, .2, 1.1, 'sine', .28); tone(2349, .2, .8, 'sine', .1); }),
  ding: () => play(() => { tone(1568, 0, 1, 'sine', .25); tone(2349, 0, .7, 'sine', .08); }),
  strike: () => play(() => { tone(140, 0, .75, 'sawtooth', .22); tone(147, 0, .75, 'square', .12); }),
  steal: () => play(() => { [392, 523, 659, 784, 659, 784].forEach((f, i) => tone(f, i * .1, .22, 'square', .1)); }),
  tick: () => play(() => tone(1400, 0, .05, 'square', .07)),
  timeUp: () => play(() => { tone(330, 0, .25, 'square', .12); tone(262, .25, .4, 'square', .12); }),
  win: () => play(() => {
    // Jingle Bells (traditional): E E E, E E E, E G C D E
    const n = [[659, 1], [659, 1], [659, 2], [659, 1], [659, 1], [659, 2], [659, 1], [784, 1], [523, 1.5], [587, .5], [659, 3]];
    let t = 0; n.forEach(([f, d]) => { tone(f, t, d * .2 + .1, 'triangle', .2); tone(f / 2, t, d * .2, 'sine', .08); t += d * .2; });
    bells(t, 8);
  })
};

/* ---------- shared drawing ---------- */
export function tileHTML(t, i, mode, cls = '', extra = '') {
  return `<button class="tile ${cls}" data-t="${i}" ${/\boff\b|\bgot\b|\bbad\b/.test(cls) ? 'disabled' : ''}>` +
    `<span class="zh">${esc(t.zh)}</span>${mode !== 'zh' ? `<span class="py">${esc(t.py)}</span>` : ''}` +
    `${mode === 'full' ? `<span class="en">${esc(t.en)}</span>` : ''}${extra}</button>`;
}
export const tileState = (S, i) => (S.revT?.[i] ? 'got' : S.wrong?.[i] ? 'bad' : '');
const seen = new Set();
export function boardHTML(S) {
  let h = '';
  for (let i = 0; i < (S.n || 0); i++) {
    const a = S.board?.[i], k = (S.phase?.startsWith('speed') ? 's' + S.si : 'b' + S.r) + ':' + i;
    if (a) {
      const flip = !seen.has(k); seen.add(k);
      h += `<div class="slot on ${a.by ? 't' + a.by : ''} ${flip ? 'flip' : ''}"><b>${i + 1}</b><span class="ans"><span class="zh">${esc(a.zh)}</span><span class="py">${esc(a.py)}</span><span class="en">${esc(a.en)}</span></span><em>${a.pts}</em></div>`;
    } else h += `<div class="slot"><b>${i + 1}</b></div>`;
  }
  return `<div class="board">${h}</div>`;
}
let lastStrk = 0;
export function strikesHTML(n) { const h = `<div class="strikes">${[0, 1, 2].map(i => `<span class="${i < n ? 'on' + (i >= lastStrk ? ' new' : '') : ''}">✕</span>`).join('')}</div>`; lastStrk = n; return h; }
let lastRes = '';
export function lastHTML(S) {
  const l = S.last; if (!l) return '';
  const k = JSON.stringify(l), nw = k !== lastRes ? ' new' : ''; lastRes = k;
  const t = S.tiles?.[l.t];
  if (l.kind === 'hit') return `<div class="res hit${nw}">✓ <span class="zh">${esc(t.zh)}</span> ${esc(t.py)} · ${l.pts} points</div>`;
  if (l.kind === 'miss') return `<div class="res miss${nw}">✕ <span class="zh">${esc(t.zh)}</span> (${esc(t.py)}, ${esc(t.en)}) is not on the board</div>`;
  return `<div class="res miss${nw}">✕ No answer in time</div>`;
}
export function snow(n = 36) {
  const d = document.createElement('div'); d.className = 'snow'; d.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i');
    s.style.cssText = `left:${Math.random() * 100}%;animation-duration:${8 + Math.random() * 10}s;animation-delay:${-Math.random() * 18}s;width:${3 + Math.random() * 5}px`;
    d.appendChild(s);
  }
  document.body.prepend(d);
}
export const timeLeft = (S, now) => (S.deadline ? Math.max(0, S.deadline - now) : 0);
