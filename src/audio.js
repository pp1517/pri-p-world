// Tiny synthesised sound effects (no audio files needed).
let ctx = null, master = null;
let muted = false;
try { muted = localStorage.getItem('pw-muted') === '1'; } catch { /* storage may be unavailable */ }

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
  } catch { ctx = null; }
}
export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('pw-muted', m ? '1' : '0'); } catch { /* ignore */ }
  if (master) master.gain.value = m ? 0 : 0.5;
}

function tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

export const sfx = {
  blip: (pitch = 1) => tone(520 * pitch + Math.random() * 60, 0.05, { type: 'triangle', vol: 0.05 }),
  open: () => { tone(420, 0.12, { slide: 300, vol: 0.12 }); tone(760, 0.1, { delay: 0.06, vol: 0.08 }); },
  close: () => tone(600, 0.1, { slide: -250, vol: 0.08 }),
  click: () => tone(900, 0.04, { type: 'square', vol: 0.04 }),
  discover: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, { delay: i * 0.07, vol: 0.1, type: 'triangle' })),
  boing: () => tone(180, 0.35, { slide: 260, vol: 0.12, type: 'sine' }),
  kick: () => tone(140, 0.08, { type: 'square', vol: 0.06, slide: -60 }),
  howzat: () => [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, { delay: i * 0.06, vol: 0.1, type: 'triangle' })),
  rumble: () => { for (let i = 0; i < 6; i++) tone(70 + Math.random() * 30, 0.25, { delay: i * 0.18, vol: 0.12, type: 'sawtooth' }); },
  alarm: () => [880, 660, 880, 660].forEach((f, i) => tone(f, 0.16, { delay: i * 0.18, vol: 0.08, type: 'square' })),
};
