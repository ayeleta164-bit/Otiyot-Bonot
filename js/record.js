// Recording page: record each Hebrew narration clip, clean it up, keep it in this browser,
// and download everything as one zip whose file names match audio/clips.js.

const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת'.split('');
const LETTER_SAY = 'אָלֶף בֵּית גִּימֶל דָּלֶת הֵא וָו זַיִן חֵית טֵית יוֹד כַּף לָמֶד מֵם נוּן סָמֶךְ עַיִן פֵּא צָדִי קוֹף רֵישׁ שִׁין תָּו'.split(' ');
const LETTER_FILE = 'alef bet gimel dalet he vav zayin het tet yod kaf lamed mem nun samekh ayin pe tsadi qof resh shin tav'.split(' ');
const NUM_SAY = 'אֶפֶס אַחַת שְׁתַּיִם שָׁלוֹשׁ אַרְבַּע חָמֵשׁ שֵׁשׁ שֶׁבַע שְׁמוֹנֶה תֵּשַׁע עֶשֶׂר'.split(' ');
const FRUITS = [['apple', 'תַּפּוּחַ'], ['banana', 'בָּנָנָה'], ['pear', 'אַגָּס'], ['straw', 'תּוּת'], ['orange', 'תַּפּוּז'], ['grapes', 'עֲנָבִים']];
const PROMPTS = [
  ['he', 'איזו אות מסתתרת כאן?'], ['ABC', 'איזו אות באנגלית מסתתרת כאן?'], ['abc', 'איזו אות קטנה מסתתרת כאן?'],
  ['num', 'איזה מספר מסתתר כאן?'], ['fruit', 'איזה פרי מסתתר כאן?'], ['math', 'כמה זה?'], ['match', 'מצאו את האות הקטנה'],
];
const PRAISE = ['כל הכבוד!', 'מעולה!', 'מצוין!'];

// key = name used by the game (audio/clips.js), file = path inside audio/
const ITEMS = [
  ...LETTERS.map((l, i) => ({ key: `he-${l}`, file: `he/letter-${String(i + 1).padStart(2, '0')}-${LETTER_FILE[i]}.wav`, big: l, say: LETTER_SAY[i], group: 'שמות האותיות', tip: 'רק שם האות, בלי "האות"' })),
  ...NUM_SAY.map((s, n) => ({ key: `num-${n}`, file: `he/num-${String(n).padStart(2, '0')}.wav`, big: String(n), say: s, group: 'מספרים', tip: 'בלשון נקבה, כמו בספירה' })),
  ...FRUITS.map(([k, s]) => ({ key: `fruit-${k}`, file: `he/fruit-${k}.wav`, big: s.replace(/[֑-ׇ]/g, ''), say: s, group: 'פירות', tip: '' })),
  ...PROMPTS.map(([k, s]) => ({ key: `prompt-${k}`, file: `he/prompt-${k}.wav`, big: s, say: '', group: 'שאלות', tip: 'בקול שואל וחם', small: 1 })),
  ...PRAISE.map((s, i) => ({ key: `praise-${i + 1}`, file: `he/praise-${i + 1}.wav`, big: s, say: '', group: 'עידוד', tip: 'בהתלהבות', small: 1 })),
];

const $ = s => document.querySelector(s);
let idx = 0, rec = null, chunks = [], stream = null, audioEl = null;
const clips = {};   // key -> WAV Blob

/* ---------- storage (IndexedDB), so nothing is lost on reload ---------- */
const db = new Promise((res, rej) => {
  const r = indexedDB.open('otiyot-bonot-rec', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('clips');
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
});
const tx = async (mode, fn) => { const d = await db; return new Promise((res, rej) => { const t = d.transaction('clips', mode); const r = fn(t.objectStore('clips')); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
const store = (k, v) => tx('readwrite', s => s.put(v, k)).catch(() => {});
const loadAll = async () => {
  try {
    const d = await db;
    await new Promise(res => {
      const c = d.transaction('clips').objectStore('clips').openCursor();
      c.onsuccess = () => { const cur = c.result; if (!cur) return res(); clips[cur.key] = cur.value; cur.continue(); };
      c.onerror = () => res();
    });
  } catch (e) { /* storage unavailable: recordings live only until the page closes */ }
};

/* ---------- audio processing: trim silence, normalise, encode 16-bit mono WAV ---------- */
async function toWav(blob) {
  const AC = window.AudioContext || window.webkitAudioContext;
  const ctx = new AC();
  const buf = await new Promise((res, rej) => blob.arrayBuffer().then(ab => ctx.decodeAudioData(ab, res, rej)));
  const rate = buf.sampleRate, data = new Float32Array(buf.length);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < d.length; i++) data[i] += d[i] / buf.numberOfChannels; }
  const win = Math.round(rate * 0.02);
  let peak = 0; for (const v of data) peak = Math.max(peak, Math.abs(v));
  const thr = Math.max(0.02, peak * 0.08);
  const loud = i => { let s = 0; for (let j = i; j < Math.min(i + win, data.length); j++) s += data[j] * data[j]; return Math.sqrt(s / win) > thr * 0.5; };
  let a = 0, b = data.length;
  while (a < data.length && !loud(a)) a += win;
  while (b > a && !loud(Math.max(0, b - win))) b -= win;
  const pad = Math.round(rate * 0.08);
  a = Math.max(0, a - pad); b = Math.min(data.length, b + pad * 2);
  const out = data.subarray(a, b), gain = peak > 0 ? 0.9 / peak : 1;
  const fade = Math.min(Math.round(rate * 0.01), out.length >> 1);
  const view = new DataView(new ArrayBuffer(44 + out.length * 2));
  const w = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  w(0, 'RIFF'); view.setUint32(4, 36 + out.length * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  w(36, 'data'); view.setUint32(40, out.length * 2, true);
  for (let i = 0; i < out.length; i++) {
    let v = out[i] * gain;
    if (i < fade) v *= i / fade; else if (i > out.length - fade) v *= (out.length - i) / fade;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true);
  }
  ctx.close();
  return { wav: new Blob([view], { type: 'audio/wav' }), seconds: out.length / rate, quiet: peak < 0.02 };
}

/* ---------- recording ---------- */
async function start() {
  try {
    stream = stream || await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) { return status('לא הצלחתי לגשת למיקרופון. צריך לאשר גישה למיקרופון בדפדפן.', true); }
  chunks = [];
  rec = new MediaRecorder(stream);
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = finish;
  rec.start();
  $('#rec').classList.add('on'); $('#recLabel').textContent = 'עצירה'; status('מקליטה…');
}
async function finish() {
  $('#rec').classList.remove('on'); $('#recLabel').textContent = 'הקלטה';
  const it = ITEMS[idx];
  try {
    const { wav, seconds, quiet } = await toWav(new Blob(chunks, { type: rec.mimeType }));
    if (quiet) return status('לא נשמע כלום. בדקי שהמיקרופון פתוח ונסי שוב.', true);
    clips[it.key] = wav; store(it.key, wav);
    status(`נשמר (${seconds.toFixed(1)} שניות). כדאי לשמוע לפני שממשיכים.`);
    render(); play();
  } catch (e) { status('משהו השתבש בעיבוד ההקלטה. נסי שוב.', true); }
}
function play() {
  const b = clips[ITEMS[idx].key]; if (!b) return;
  if (audioEl) audioEl.pause();
  audioEl = new Audio(URL.createObjectURL(b)); audioEl.play().catch(() => {});
}
const status = (t, err) => { const s = $('#status'); s.textContent = t; s.classList.toggle('err', !!err); };

/* ---------- screen ---------- */
function render() {
  const it = ITEMS[idx], done = ITEMS.filter(i => clips[i.key]).length;
  $('#group').textContent = it.group; $('#pos').textContent = `${idx + 1} מתוך ${ITEMS.length}`;
  $('#big').textContent = it.big; $('#big').classList.toggle('small', !!it.small);
  $('#say').textContent = it.say; $('#tip').textContent = it.tip;
  $('#play').disabled = !clips[it.key];
  $('#prev').disabled = idx === 0; $('#next').disabled = idx === ITEMS.length - 1;
  $('#pfill').style.width = `${done / ITEMS.length * 100}%`; $('#pcount').textContent = `${done} מתוך ${ITEMS.length} הוקלטו`;
  $('#dl').disabled = !done;
  $('#dl').textContent = done === ITEMS.length ? 'הורדת כל ההקלטות' : `הורדת ההקלטות (${done} מתוך ${ITEMS.length})`;
  $('#grid').innerHTML = ITEMS.map((x, i) => `<button class="item${clips[x.key] ? ' has' : ''}${i === idx ? ' cur' : ''}" data-i="${i}"><b>${x.small ? x.group : x.big}</b>${x.small ? x.big : x.group}</button>`).join('');
}
const goTo = i => { if (rec && rec.state === 'recording') return; idx = Math.max(0, Math.min(ITEMS.length - 1, i)); status(''); render(); };

$('#rec').onclick = () => (rec && rec.state === 'recording' ? rec.stop() : start());
$('#play').onclick = play;
$('#prev').onclick = () => goTo(idx - 1);
$('#next').onclick = () => goTo(idx + 1);
$('#grid').onclick = e => { const b = e.target.closest('.item'); if (b) goTo(+b.dataset.i); };
$('#dl').onclick = async () => {
  const zip = new JSZip();
  ITEMS.forEach(it => { if (clips[it.key]) zip.file(it.file.replace(/^he\//, ''), clips[it.key]); });
  const blob = await zip.generateAsync({ type: 'blob' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'otiyot-bonot-recordings.zip';
  document.body.appendChild(a); a.click(); a.remove();
};
$('#clear').onclick = async () => {
  if (!window.confirm('למחוק את כל ההקלטות מהדפדפן הזה?')) return;
  Object.keys(clips).forEach(k => delete clips[k]);
  await tx('readwrite', s => s.clear()).catch(() => {});
  render();
};

loadAll().then(() => { const first = ITEMS.findIndex(i => !clips[i.key]); idx = first < 0 ? 0 : first; render(); });
