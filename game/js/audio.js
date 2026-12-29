// Tiny WebAudio rink sounds: stone clack, brush swish, delivery rumble, end chime.
let ctx = null, muted = false;
export const setMuted = m => { muted = m; };
export const isMuted = () => muted;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, gain, type = 'sine', slideTo = null) {
  if (muted) return; const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, gain, filterFreq) {
  if (muted) return; const c = ac(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = filterFreq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start();
}
export const sndClack = strength => { tone(1900 + strength * 900, 0.09, 0.05 + strength * 0.16, 'triangle'); noise(0.05, strength * 0.12, 3200); };
export const sndSweep = () => noise(0.16, 0.05, 1400);
export const sndDeliver = () => { noise(0.5, 0.06, 500); tone(90, 0.4, 0.05, 'sine', 55); };
export const sndScore = good => { tone(good ? 660 : 330, 0.22, 0.09); setTimeout(() => tone(good ? 880 : 262, 0.3, 0.09), 140); };
export const sndClick = () => tone(720, 0.06, 0.05, 'triangle');
