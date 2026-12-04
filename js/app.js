import { FRUIT_ART, ROT, SUM, MATCH, UP, NUM_SAY, BOARDS, PER, NEED, LAST,
  ANSWER_COLORS, QUESTION_COLOR, PRAISE } from './content.js';
import { chime, say, canSay, isMuted, setMuted } from './audio.js';

const $ = s => document.querySelector(s);
const pick = a => a[Math.floor(Math.random() * a.length)];
const rnd = (a, b) => a + Math.random() * (b - a);
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const mix = (a, b, t) => {
  const p = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

/* ---------- art ---------- */
const fruit = (k, s) => FRUIT_ART[k].replace('<svg', `<svg width="${s}" height="${s}"`);
const STAR = (on, s = 20) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.3l-5.6 2.9 1.1-6.3-4.6-4.4 6.3-.9z" fill="${on ? '#ffc56b' : 'rgba(255,255,255,.16)'}"/></svg>`;
const BACK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>';
const SPK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>';
const LOCK = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#a99fe6" stroke-width="2.4" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2.5" fill="#a99fe6" stroke="none"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

// Flat cube: square front face with a shallow top and side. One silhouette underneath hides corner seams.
// Colours live in CSS variables so a cube can change colour in place.
const colVars = c => ({ '--f': c, '--t': mix(c, '#ffffff', 0.42), '--s': mix(c, '#2a1f6a', 0.3) });
const styleVars = c => Object.entries(colVars(c)).map(([k, v]) => `${k}:${v}`).join(';');
function cube(S, col, inner, cls = '') {
  const d = Math.round(S * 0.16), W = S + d;
  return `<div class="ob ${cls}" style="width:${W}px;height:${W}px;${styleVars(col)}"><svg viewBox="0 0 ${W} ${W}" width="${W}" height="${W}">
    <path d="M0 ${d} L${d} 0 H${W} V${S} L${S} ${W} H0Z" style="fill:var(--s)"/>
    <path d="M0 ${d + 0.5} L${d} 0 H${W} L${S} ${d + 0.5}Z" style="fill:var(--t)"/>
    <rect x="0" y="${d}" width="${S}" height="${S}" style="fill:var(--f)"/></svg>
    <div class="face" style="width:${S}px;height:${S}px">${inner}</div></div>`;
}
const recolor = (el, c) => Object.entries(colVars(c)).forEach(([k, v]) => el.style.setProperty(k, v));

// Counting dots: at most 4 in a row, rows balanced, the longer row first, centred (5 = 3 over 2, 6 = 3 + 3)
function dots(n, sz) {
  if (!n) return '';
  const r = Math.ceil(n / 4), rows = [];
  let left = n;
  for (let i = 0; i < r; i++) { const k = Math.ceil(left / (r - i)); rows.push(k); left -= k; }
  return `<div class="dots">${rows.map(k => `<div>${`<b style="width:${sz}px;height:${sz}px"></b>`.repeat(k)}</div>`).join('')}</div>`;
}
const numFace = (n, S) => `<span class="G" style="font-size:${Math.round(S * 0.42)}px">${n}</span>${dots(n, Math.round(S * 0.075))}`;
const glyph = (b, v, S) => b.svg ? fruit(v, Math.round(S * 0.72))
  : `<span class="G${b.ltr ? ' ltr' : ''}" style="font-size:${Math.round(S * (b.k === 'num' ? 0.62 : 0.66))}px">${v}</span>`;
const icon = (b, S) => b.svg ? fruit(b.ic, Math.round(S * 0.62)) : `<span class="G ltr" style="font-size:${Math.round(S * 0.36)}px">${b.ic}</span>`;

/* ---------- saved progress ---------- */
const KEY = 'otiyot-bonot-v1';
const fresh = () => ({ open: Object.fromEntries(BOARDS.map(b => [b.k, 0])), best: {}, practice: {} });
let P = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.open && s.best) P = { ...fresh(), ...s }; } catch (e) { /* private mode */ }
if (!P.v) { for (const k of Object.keys(P.best)) P.best[k] = P.best[k].map(n => (n >= 4 ? n + 1 : n)); P.v = 2; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { /* storage blocked */ } };
const DEV = new URLSearchParams(location.search).has('dev');   // ?dev opens every stage, for testing
const openOf = k => DEV ? LAST : P.open[k];
const doneCount = k => (P.best[k] || []).filter(n => n >= NEED).length;

/* ---------- smart practice ----------
   A mistake (even one corrected on the next tap) raises that item's weight, so it comes up more often
   in the coming rounds — never guaranteed in the next one. One first-try correct answer clears it.
   Weights fade by one at the end of every round. At most 2 practice items per round. */
const BOOST = 4, MAX_PRACTICE = 2;
const practiceOf = k => (P.practice[k] = P.practice[k] || {});
function weightedPick(cands, b) {
  const pr = practiceOf(b.k), capped = S.practiced >= MAX_PRACTICE;
  const w = c => (!capped && pr[c] > 1 ? pr[c] : 1);
  const total = cands.reduce((s, c) => s + w(c), 0);
  let x = Math.random() * total;
  for (const c of cands) { x -= w(c); if (x <= 0) return c; }
  return cands[cands.length - 1];
}
function fadePractice(k) {
  const pr = practiceOf(k);
  for (const c of Object.keys(pr)) { pr[c] -= 1; if (pr[c] <= 1) delete pr[c]; }
}

/* ---------- state ---------- */
let S = { view: 'home', b: 0, stage: 0, q: 0, marks: [], first: true, cur: null, lock: false, seen: [], practiced: 0 };
const bd = () => BOARDS[S.b];

/* ---------- questions: built fresh each time from the stage's rules ---------- */
function makeQ() {
  const b = bd(), i = S.stage, unseen = list => { const u = list.filter(c => !S.seen.includes(c)); return u.length ? u : list; };
  if (b.type === 'math') {
    const m = SUM[i], all = [];
    for (let a = 1; a < m; a++) for (let c = 1; a + c <= m; c++) all.push(`${a}+${c}`);
    const key = weightedPick(unseen(all), b), [a, c] = key.split('+').map(Number), ans = a + c;
    const near = shuffle([ans - 2, ans - 1, ans + 1, ans + 2].filter(n => n >= 1 && n <= 10)).slice(0, 2);
    return { key, a, c, ans: String(ans), opts: shuffle([ans, ...near].map(String)), rot: 0 };
  }
  if (b.type === 'match') {
    const pool = UP.slice(0, MATCH[i]).map(c => c.toLowerCase());
    const t = weightedPick(unseen(pool), b);
    const others = i > 9 ? (BOARDS[2].twins.find(g => g.includes(t)) || []).filter(c => c !== t) : [];
    const rest = shuffle(pool.filter(c => c !== t && !others.includes(c)));
    return { key: t, show: t.toUpperCase(), ans: t, opts: shuffle([t, ...shuffle(others).concat(rest).slice(0, 2)]), rot: 0 };
  }
  const R = ROT[i], flips = R.m || R.r[1] >= 90;
  const trap = c => (flips ? (b.traps.find(t => t.includes(c)) || []) : []);
  let target, opts;
  if (R.s === 2) {
    const inGroups = [...new Set(b.twins.flat())];
    target = weightedPick(unseen(inGroups), b);
    const g = pick(b.twins.filter(g => g.includes(target)));
    opts = [target, ...shuffle(g.filter(c => c !== target && !trap(target).includes(c))).slice(0, 2)];
  } else {
    target = weightedPick(unseen(b.items), b);
    opts = [target];
  }
  const near = b.twins.find(g => g.includes(target)) || [];
  const pool = shuffle(b.items.filter(c => !opts.includes(c) && !trap(target).includes(c) && (R.s > 0 || !near.includes(c))));
  while (opts.length < 3) opts.push(pool.pop());
  return { key: target, show: target, ans: target, opts: shuffle(opts), rot: Math.round(rnd(R.r[0], R.r[1])) * pick([-1, 1]), m: !!R.m };
}
const tf = (r, m) => `${m ? 'scaleX(-1) ' : ''}rotate(${r}deg)`;

/* ---------- narration ---------- */
const EN_NAMES = { A: 'ay', B: 'bee', C: 'see', D: 'dee', E: 'ee', F: 'eff', G: 'gee', H: 'aitch', I: 'eye', J: 'jay', K: 'kay', L: 'el', M: 'em',
  N: 'en', O: 'oh', P: 'pee', Q: 'cue', R: 'are', S: 'ess', T: 'tee', U: 'you', V: 'vee', W: 'double you', X: 'ex', Y: 'why', Z: 'zee' };
function sayPrompt() { say(`prompt-${bd().k}`, bd().ask); }
function sayAnswer() {
  const b = bd(), q = S.cur;
  if (b.type === 'math') return say(`num-${q.ans}`, NUM_SAY[+q.ans]);
  if (b.say) return say(`${b.k === 'he' ? 'he' : b.k}-${q.ans}`, b.say[b.items.indexOf(q.ans)]);
  // say the letter's name as a word, so the voice never adds "capital" or "small"
  const L = q.ans.toUpperCase();
  say(`en-${L}`, EN_NAMES[L] || L.toLowerCase(), 'en-US');
}

/* ---------- views ---------- */
const V = $('#view');
const back = to => `<button class="ib" data-go="${to}" aria-label="חזרה">${BACK}</button>`;
function go(view) {
  S.view = view; V.innerHTML = '';
  ({ home, boards, journey, q: startQ, end })[view]();
}

function home() {
  const at = (css, html) => `<div style="${css}">${html}</div>`;
  V.innerHTML = `<div class="view home"><h1 class="H title">התאמות בונות</h1><p class="tag">אותיות, מספרים, חשבון וראייה מרחבית</p>
    <div class="cluster" aria-hidden="true">
      ${at('right:100px;top:40px', cube(118, '#ff8fb8', `<span class="rot" style="transform:rotate(-14deg)"><span class="G" style="font-size:78px">א</span></span>`))}
      ${at('right:8px;top:180px', cube(74, '#ffc56b', `<span class="rot" style="transform:rotate(18deg)"><span class="G ltr" style="font-size:50px">A</span></span>`))}
      ${at('left:16px;top:150px', cube(82, '#8fb4ff', `<span class="rot" style="transform:rotate(-24deg)"><span class="G" style="font-size:52px">3</span></span>`))}
      ${at('left:40px;top:14px', cube(58, '#ff9f8f', `<span class="rot" style="transform:rotate(30deg)">${fruit('apple', 40)}</span>`))}
      ${at('right:132px;top:240px', cube(50, '#6fdcb2', `<span class="G ltr" style="font-size:32px">b</span>`))}
    </div>
    <button class="btn" data-go="boards">משחקים</button></div>`;
}

function boards() {
  const card = (b, i) => {
    const n = doneCount(b.k), Sz = b.adv ? 60 : 62;
    return `<button class="bd${b.adv ? ' adv' : ''}" data-b="${i}">${cube(Sz, b.col, icon(b, Sz))}
      <span>${b.n}${b.adv ? '<span class="chip">מתקדם</span>' : ''}${b.adv ? '<small>למי שכבר קורא</small>' : n ? `<small>${n} מתוך 12</small>` : ''}
      ${b.adv ? '' : `<span class="prog"><b style="width:${n / 12 * 100}%"></b></span>`}</span></button>`;
  };
  V.innerHTML = `<div class="view boards"><div class="bar">${back('home')}</div><h1 class="H title">במה נשחק?</h1><p class="sub">בחרו קובייה</p>
    <div class="bgrid">${BOARDS.map(card).join('')}</div></div>`;
}

function journey() {
  const b = bd(), op = openOf(b.k), best = P.best[b.k] || [];
  const pos = i => { const row = Math.floor(i / 3), c = i % 3, col = row % 2 ? c : 2 - c; return [55 + col * 110, 62 + row * 124]; };
  const pts = Array.from({ length: 12 }, (_, i) => pos(i));
  const cur = Math.min(op, LAST);
  const st = i => {
    const [x, y] = pts[i], locked = i > op, n = best[i] || 0, done = n >= NEED, now = i === cur && !done;
    const inner = locked ? LOCK : `<span class="G" style="font-size:26px">${i + 1}</span>`;
    const col = locked ? '#4a4392' : done ? b.col : now ? '#ffc56b' : mix(b.col, '#3a2f86', 0.35);
    return `<button class="st${now ? ' now' : ''}" style="left:${x}px;top:${y - 34}px" data-st="${i}" ${locked ? 'disabled' : ''} aria-label="שלב ${i + 1}">
      ${cube(52, col, inner)}<span class="sc">${n ? '★'.repeat(n >= PER ? 3 : n >= NEED ? 2 : 1) : ''}</span><span class="lbl">${b.names[i]}</span></button>`;
  };
  V.innerHTML = `<div class="view journey"><div class="bar">${back('boards')}<span class="bname">${b.n}</span></div>
    <h1 class="H title">המסע</h1><p class="sub" style="margin-bottom:0">${doneCount(b.k)} מתוך 12 שלבים</p>
    <div class="path"><svg class="line" viewBox="0 0 330 520" aria-hidden="true"><polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/></svg>
    ${pts.map((_, i) => st(i)).join('')}</div></div>`;
}

/* ---------- tablets ----------
   The game is designed for a phone. On a tablet it is drawn larger so cubes and buttons fit the screen. */
let SCALE = 1;
function fit() {
  const w = innerWidth, h = innerHeight, app = $('#app');
  const k = w >= 600 ? Math.min(h / 700, w / 440, 1.7) : 1;
  SCALE = k > 1.02 ? k : 1;
  app.classList.toggle('big', SCALE > 1);
  if (SCALE > 1) {
    app.style.setProperty('--k', SCALE);
    app.style.setProperty('--h', h / SCALE + 'px');
    app.style.setProperty('--w', Math.min(w / SCALE, 520) + 'px');
  }
}
fit();
addEventListener('resize', fit);

/* ---------- success pyramid ----------
   Each correct answer flies down and joins a 3-2-1 pyramid at the foot of the screen.
   A mistake that was corrected lands as a see-through cube. A perfect round turns the whole pyramid gold. */
const PS = 46, PW = PS + Math.round(PS * 0.16);
const SLOTS = [[0, 0], [56, 0], [112, 0], [28, PS], [84, PS], [56, PS * 2]];   // [right, bottom] px, bottom row first
const GOLD = '#ffd34d';
const smallFace = (b, o) => b.type === 'math' ? `<span class="G" style="font-size:24px">${o}</span>`
  : b.svg ? fruit(o, 32) : `<span class="G${b.ltr ? ' ltr' : ''}" style="font-size:27px">${o}</span>`;
const slotHtml = (i, c) => `<div class="slot${c ? (c.solid ? ' on' : ' ghost') : ''}" id="slot${i}" style="right:${SLOTS[i][0]}px;bottom:${SLOTS[i][1]}px">${c ? cube(PS, c.col, c.face) : ''}</div>`;
const pyramid = () => `<div class="pbase" aria-hidden="true"><div class="pplanet"></div><div class="pyr">${SLOTS.map((_, i) => slotHtml(i, S.pyr[i])).join('')}</div></div>`;
function flyToPyramid(btn, i, cell) {
  // screen positions are divided by SCALE: on tablets the whole game is drawn larger
  const app = $('#app').getBoundingClientRect(), src = btn.querySelector('.ob').getBoundingClientRect(), dst = $('#slot' + i).getBoundingClientRect();
  const k = PW * SCALE / src.width, dx = (dst.left - src.left) / SCALE, dy = (dst.top - src.top) / SCALE;
  const f = document.createElement('div'); f.className = 'fly';
  f.style.left = (src.left - app.left) / SCALE + 'px'; f.style.top = (src.top - app.top) / SCALE + 'px';
  f.innerHTML = btn.innerHTML; recolor(f.querySelector('.ob'), cell.col);
  if (!cell.solid) f.style.opacity = '.45';
  $('#app').appendChild(f); btn.classList.add('gone');
  const land = () => { f.remove(); S.pyr[i] = cell; const s = $('#slot' + i); if (s) { s.outerHTML = slotHtml(i, cell); $('#slot' + i).classList.add('land'); } };
  if (!f.animate) return land();
  f.animate([{ transform: 'translate(0,0) scale(1)' }, { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 70}px) scale(${(1 + k) / 2})`, offset: 0.45 },
    { transform: `translate(${dx}px,${dy}px) scale(${k})` }], { duration: 750, easing: 'cubic-bezier(.45,0,.4,1)', fill: 'forwards' }).onfinish = land;
}
function sparks(el, n) {
  const app = $('#app').getBoundingClientRect(), r = el.getBoundingClientRect();
  for (let j = 0; j < n; j++) {
    const p = document.createElement('span'); p.className = 'spark';
    p.style.left = (r.left - app.left + r.width / 2) / SCALE + 'px'; p.style.top = (r.top - app.top + r.height / 2) / SCALE + 'px';
    $('#app').appendChild(p);
    const a = j / n * Math.PI * 2, d = 40 + Math.random() * 20;
    if (!p.animate) { p.remove(); continue; }
    p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = () => p.remove();
  }
}
function goldWave() {
  SLOTS.forEach((_, i) => setTimeout(() => {
    const s = $('#slot' + i); if (!s || !s.firstElementChild) return;
    recolor(s.firstElementChild, GOLD); s.classList.add('gold'); s.classList.remove('land'); void s.offsetWidth; s.classList.add('land'); sparks(s, 6);
  }, 250 + i * 160));
}

function startQ() { S.q = 0; S.marks = []; S.seen = []; S.practiced = 0; S.pyr = []; newQ(); }
function newQ() {
  const q = makeQ(), pr = practiceOf(bd().k);
  if (pr[q.key] > 1) S.practiced++;
  S.seen.push(q.key); S.cur = q; S.first = true; S.lock = false;
  renderQ();
}
function renderQ() {
  const b = bd(), q = S.cur, M = 100, A = 76;
  const mid = b.type === 'math'
    ? `${cube(M, QUESTION_COLOR, numFace(q.a, M), 'main')}<span class="plus">+</span>${cube(M, QUESTION_COLOR, numFace(q.c, M), 'main')}`
    : cube(M, QUESTION_COLOR, `<span class="rot" id="rot" style="transform:${tf(q.rot, q.m)}">${b.type === 'match'
        ? `<span class="G ltr" style="font-size:66px">${q.show}</span>` : glyph(b, q.show, M)}</span>`, 'main');
  const face = o => b.type === 'math' ? numFace(+o, A) : b.type === 'match' ? `<span class="G ltr" style="font-size:50px">${o}</span>` : glyph(b, o, A);
  const ans = q.opts.map((o, i) => `<button class="opt" data-o="${o}" aria-label="${o}">${cube(A, ANSWER_COLORS[i], face(o))}</button>`).join('');
  // next question in the same round: the cubes stay where they are and only their letters and colours change
  if (S.q > 0 && V.querySelector('.view.q')) {
    $('.count').textContent = `${S.q + 1} מתוך ${PER}`;
    $('#hint').textContent = '';
    // swap instantly: a colour fading on the top cube would briefly match the right answer's colour
    const play = $('.play'); play.classList.add('instant');
    requestAnimationFrame(() => requestAnimationFrame(() => play.classList.remove('instant')));
    const tops = [...V.querySelectorAll('.main')];
    const topFaces = b.type === 'math' ? [numFace(q.a, M), numFace(q.c, M)]
      : [`<span class="rot" id="rot" style="transform:${tf(q.rot, q.m)}">${b.type === 'match' ? `<span class="G ltr" style="font-size:66px">${q.show}</span>` : glyph(b, q.show, M)}</span>`];
    tops.forEach((m, i) => { m.querySelector('.face').innerHTML = topFaces[i]; recolor(m, QUESTION_COLOR); });
    [...V.querySelectorAll('.opt')].forEach((btn, i) => {
      const o = q.opts[i];
      btn.className = 'opt'; btn.dataset.o = o; btn.setAttribute('aria-label', o);
      btn.querySelector('.face').innerHTML = face(o); recolor(btn.querySelector('.ob'), ANSWER_COLORS[i]);
    });
    return;
  }
  V.innerHTML = `<div class="view q"><div class="bar">${back('journey')}<span class="bname">${b.n} · שלב ${S.stage + 1}</span><span class="count">${S.q + 1} מתוך ${PER}</span></div>
    <div class="ask">${canSay(`prompt-${b.k}`) ? `<button class="speak" id="speak" aria-label="השמעה">${SPK}</button>` : ''}<h1 class="H">${b.ask}</h1></div>
    <div class="play"><div class="mid">${mid}</div><p class="hint" id="hint" aria-live="polite"></p>
    <div class="ans">${ans}</div></div>
    ${pyramid()}</div>`;
  if ($('#speak')) $('#speak').onclick = sayPrompt;
}

function answer(btn) {
  const q = S.cur, b = bd(), pr = practiceOf(b.k);
  if (S.lock || btn.classList.contains('no')) return;
  if (btn.dataset.o === q.ans) {
    S.lock = true; chime(true); sayAnswer();
    const col = ANSWER_COLORS[[...btn.parentNode.children].indexOf(btn)];
    V.querySelectorAll('.main').forEach(m => recolor(m, col));
    const r = $('#rot'); if (r) r.style.transform = 'none';
    $('#hint').textContent = '';
    if (S.first) delete pr[q.key];
    S.marks[S.q] = S.first ? 'ok' : 'meh';
    flyToPyramid(btn, S.q, { col, face: smallFace(b, q.ans), solid: S.first });
    save();
    setTimeout(() => {
      if (S.view !== 'q') return;
      S.q++;
      if (S.q < PER) return newQ();
      const perfect = S.marks.every(m => m === 'ok');
      $('#hint').textContent = '';
      if (perfect) { goldWave(); setTimeout(() => S.view === 'q' && summary(), 250 + SLOTS.length * 160 + 700); }
      else summary();
    }, 1500);
  } else {
    if (S.first) pr[q.key] = BOOST;
    S.first = false; chime(false); save();
    btn.classList.add('no', 'shake');
    if (q.rot || q.m) {
      // hint: turn it half way back toward upright
      q.rot = Math.round(q.rot / 2); if (q.m && Math.abs(q.rot) < 5) q.m = false;
      const r = $('#rot'); if (r) r.style.transform = tf(q.rot, q.m);
      $('#hint').textContent = 'הנה רמז: הקובייה הסתובבה קצת';
    } else $('#hint').textContent = 'כמעט! נסו שוב';
  }
}

function summary() {
  const b = bd(), n = S.marks.filter(m => m === 'ok').length, pass = n >= NEED, last = S.stage === LAST;
  P.best[b.k] = P.best[b.k] || [];
  P.best[b.k][S.stage] = Math.max(P.best[b.k][S.stage] || 0, n);
  if (pass) P.open[b.k] = Math.max(P.open[b.k], Math.min(S.stage + 1, LAST));
  fadePractice(b.k); save();
  const nx = pass && !last ? S.stage + 1 : S.stage;
  let prev;
  if (b.type === 'rot') {
    const R = ROT[nx], r = (R.r[0] + R.r[1]) / 2;
    prev = cube(52, b.col, `<span class="rot" style="transform:${tf(r, R.m)}">${glyph(b, b.items[1], 52)}</span>`);
  } else prev = cube(52, b.col, `<span class="G ltr" style="font-size:24px">${b.ic}</span>`);
  const praise = last ? 'סיימת את המסע!' : n === PER ? 'פירמידת זהב!' : pick(PRAISE);
  const veil = document.createElement('div'); veil.className = 'veil';
  veil.innerHTML = `<div class="card" role="dialog" aria-modal="true"><h2 class="H">${pass ? praise : 'כמעט!'}</h2>
    <div class="stars5">${Array.from({ length: PER }, (_, i) => STAR(i < n, 36)).join('')}</div>
    <p>${n} מתוך ${PER} בניסיון הראשון${pass ? '' : ` · צריך ${NEED} כדי להמשיך`}</p>
    ${last && pass ? '<div style="height:20px"></div>' : `<div class="next">${prev}<div><span>${pass ? 'השלב הבא' : 'עוד סיבוב באותו שלב'}</span><strong>${b.names[nx]}</strong></div></div>`}
    <button class="btn" id="cont" style="width:100%">${last && pass ? 'לסוף המסע' : pass ? 'ממשיכים' : 'עוד סיבוב'}</button>
    <button class="link" data-go="journey">למסלול</button></div>`;
  V.querySelectorAll('.play').forEach(e => { e.style.visibility = 'hidden'; });
  V.firstElementChild.appendChild(veil);
  $('#cont').onclick = () => { if (last && pass) return go('end'); S.stage = nx; go('q'); };
  if (pass) { confetti(); if (PRAISE.includes(praise)) say(`praise-${PRAISE.indexOf(praise) + 1}`, praise); }
}

function confetti() {
  const cols = ['#ff8fb8', '#ffc56b', '#6fdcb2', '#8fb4ff', '#fff'], host = $('#app');
  for (let i = 0; i < 26; i++) {
    const p = document.createElement('span'); p.className = 'petal';
    p.style.left = rnd(0, 100) + '%'; p.style.background = pick(cols);
    p.style.animationDelay = rnd(0, 0.5) + 's'; p.style.animationDuration = rnd(1.8, 3) + 's';
    host.appendChild(p); setTimeout(() => p.remove(), 3800);
  }
}

function end() {
  const b = bd(), cols = ['#ff8fb8', '#ffc56b', '#6fdcb2', '#8fb4ff', '#ff9f8f', '#b9a2ff'];
  let k = 0;
  const others = BOARDS.filter(x => x.k !== b.k && !x.adv).sort((x, y) => doneCount(x.k) - doneCount(y.k)).slice(0, 2);
  V.innerHTML = `<div class="view end"><div class="bar">${back('journey')}<span class="bname">${b.n}</span></div>
    <h1 class="H title">בנית מגדל!</h1><p class="sub" style="margin-bottom:6px">סיימת את כל 12 השלבים ב${b.n}</p>
    <div class="tower" aria-hidden="true">${[2, 3, 3, 4].map(n => `<div>${Array.from({ length: n }, () => cube(36, cols[k++ % 6], '')).join('')}</div>`).join('')}</div><div class="planet"></div>
    <div class="row12">${Array.from({ length: 12 }, () => STAR(1)).join('')}</div>
    <p class="sub" style="margin:0 0 10px">איזו קובייה עכשיו?</p>
    <div class="sugg">${others.map(o => `<button class="bd" data-b="${BOARDS.indexOf(o)}">${cube(50, o.col, icon(o, 50))}<span>${o.n}</span></button>`).join('')}</div>
    <button class="btn" data-go="journey">לחזור לשלב</button></div>`;
  confetti();
}

/* ---------- events ---------- */
$('#app').addEventListener('click', e => {
  const g = e.target.closest('[data-go]'); if (g) return go(g.dataset.go);
  const bb = e.target.closest('[data-b]'); if (bb) { S.b = +bb.dataset.b; return go('journey'); }
  const st = e.target.closest('[data-st]'); if (st && !st.disabled) { S.stage = +st.dataset.st; return go('q'); }
  const o = e.target.closest('.opt'); if (o) answer(o);
});

{ // sound on/off, in the top corner of every screen
  const ON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>';
  const OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  const btn = document.createElement('button'); btn.className = 'mute'; btn.id = 'mute';
  const show = () => { const m = isMuted(); btn.innerHTML = m ? OFF : ON; btn.setAttribute('aria-pressed', m); btn.setAttribute('aria-label', m ? 'הפעלת קול' : 'השתקה'); btn.classList.toggle('off', m); };
  btn.addEventListener('click', e => { e.stopPropagation(); setMuted(!isMuted()); show(); });
  show(); $('#app').appendChild(btn);
}

{ // starry sky, same every time
  let s = 17, h = '';
  for (let i = 0; i < 55; i++) {
    s = s * 16807 % 2147483647; const x = s % 100; s = s * 16807 % 2147483647; const y = s % 100; s = s * 16807 % 2147483647;
    h += `<i style="left:${x}%;top:${y}%;opacity:${0.2 + (s % 7) / 10}"></i>`;
  }
  $('#sky').innerHTML = h;
}

go('home');

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => r.update()).catch(() => {});
  // when an update takes over, reload once on the home screen so the new version shows straight away
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || S.view !== 'home') return;
    reloaded = true; location.reload();
  });
}
