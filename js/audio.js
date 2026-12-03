// Sound: short chimes, plus narration.
// Narration plays recorded clips from audio/ when they exist (see audio/README.md);
// until then it falls back to the device's built-in voice.

import { CLIPS } from '../audio/clips.js';

// Mute switch, remembered on this device
let muted = false;
try { muted = localStorage.getItem('otiyot-bonot-muted') === '1'; } catch (e) { /* storage blocked */ }
export const isMuted = () => muted;
export function setMuted(on) {
  muted = on;
  try { localStorage.setItem('otiyot-bonot-muted', on ? '1' : '0'); } catch (e) { /* storage blocked */ }
  if (on) {
    try { speechSynthesis.cancel(); } catch (e) { /* no voice */ }
    if (current) current.pause();
  }
}

let ctx;
export function chime(ok) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    (ok ? [523.3, 659.3, 784] : [392, 349.2]).forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      const s = t + i * (ok ? 0.09 : 0.12);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(0.12, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, s + 0.6);
      o.start(s); o.stop(s + 0.65);
    });
  } catch (e) { /* sound is optional */ }
}

function bestVoice(lang) {
  try {
    const vs = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2)));
    const score = v => (/natural|neural|online|enhanced|premium/i.test(v.name) ? 4 : 0) + (/google|microsoft|siri/i.test(v.name) ? 2 : 0);
    return vs.sort((a, b) => score(b) - score(a))[0] || null;
  } catch (e) { return null; }
}

function speak(text, lang) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang; u.rate = 0.8; u.pitch = 1.1;
    const v = bestVoice(lang); if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* no voice on this device */ }
}

// Device voices mispronounce Hebrew letter names, so Hebrew is only ever played from recorded clips.
// English still falls back to the device voice, which reads letter names correctly.
const deviceVoiceOk = lang => lang.startsWith('en');
export const canSay = (key, lang = 'he-IL') => Boolean(CLIPS[key]) || deviceVoiceOk(lang);

let current;
// key: clip name in audio/clips.js; text + lang: what to say if there is no clip
export function say(key, text, lang = 'he-IL') {
  if (muted) return;
  const file = CLIPS[key];
  const fallback = () => { if (deviceVoiceOk(lang)) speak(text, lang); };
  if (file) {
    try {
      if (current) current.pause();
      current = new Audio(`audio/${file}`);
      current.play().catch(fallback);
      return;
    } catch (e) { /* fall through */ }
  }
  fallback();
}
