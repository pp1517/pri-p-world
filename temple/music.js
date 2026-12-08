// Temple walk: a soulful shakuhachi-style flute improvising in the Japanese
// "in" scale (D Eb G A Bb), over koto, a low drone, mountain wind, a soft taiko
// heartbeat and temple bells that mark each gate.
import { midi, along } from '../pro/audio.js';

const SCALE = [57, 58, 62, 63, 67, 69, 70, 74, 75, 79, 81];     // A3 Bb3 D4 Eb4 G4 A4 Bb4 D5 Eb5 G5 A5
const HOME = [2, 5, 7, 10];                                       // D4 A4 D5 A5: where phrases come to rest
const KOTO = [
  [50, 57, 62, 63, 62, 57, 55, 57],
  [50, 57, 58, 62, 58, 57, 55, 50],
  [45, 50, 57, 62, 63, 67, 63, 62],
  [50, 55, 57, 58, 57, 55, 57, 62],
];
// per chapter: 0 first gate · 1 about · 2 Belle II · 3 thesis · 4 lookout · 5 experience · 6 toolkit · 7 shrine · 8 aerial
const MIX = {
  flute: [0.85, 0.75, 0.72, 0.68, 0.85, 0.55, 0.55, 0.8, 0.9],
  koto:  [0, 0.4, 0.6, 0.62, 0.2, 0.55, 0.58, 0.3, 0.15],
  drone: [0.35, 0.4, 0.45, 0.45, 0.5, 0.4, 0.4, 0.55, 0.45],
  wind:  [0.5, 0.4, 0.35, 0.3, 0.5, 0.3, 0.3, 0.4, 0.65],
  taiko: [0, 0, 0, 0.12, 0, 0.45, 0.5, 0, 0],
};
const ENERGY = [0.3, 0.4, 0.55, 0.6, 0.35, 0.5, 0.55, 0.4, 0.3];
const semi = (n) => Math.pow(2, n / 12);

export function templeScore(k) {
  const { ctx } = k;
  const p = {
    flute: k.part({ level: 0.62, reverb: 0.55, delay: 0.12 }),
    koto: k.part({ level: 0.42, reverb: 0.35, delay: 0.08, pan: -0.15 }),
    drone: k.part({ level: 0.22, reverb: 0.3 }),
    wind: k.part({ level: 0.11, reverb: 0.2 }),
    taiko: k.part({ level: 0.55, reverb: 0.3 }),
    bell: k.part({ level: 0.32, reverb: 0.75, delay: 0.1, pan: 0.12 }),
  };
  p.bell.set(1, ctx.currentTime, 0.01);
  let s = 0, chapter = 0, mix = {}, nextFlute = ctx.currentTime + 0.6, cursor = 7, lastBell = -20, lastRandomBell = ctx.currentTime;
  const t0 = ctx.currentTime;

  // ── always-on layers: drone and wind ─────────────────────────────────────
  {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 0.6;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
    const lfoG = ctx.createGain(); lfoG.gain.value = 120; lfo.connect(lfoG); lfoG.connect(lp.frequency);
    const g = ctx.createGain(); g.gain.value = 0.22;
    lp.connect(g); g.connect(p.drone.input);
    for (const [m, type, amp] of [[38, 'sawtooth', 0.5], [45, 'sawtooth', 0.32], [38, 'sine', 0.8], [50, 'triangle', 0.18]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = midi(m); o.detune.value = (Math.random() - 0.5) * 8;
      const a = ctx.createGain(); a.gain.value = amp; o.connect(a); a.connect(lp); o.start(t0);
    }
    lfo.start(t0);
  }
  {
    const src = ctx.createBufferSource(); src.buffer = k.noiseBuf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 650; bp.Q.value = 0.9;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain(); lfoG.gain.value = 380; lfo.connect(lfoG); lfoG.connect(bp.frequency);
    const amp = ctx.createGain(); amp.gain.value = 0.6;
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.045;
    const lfo2G = ctx.createGain(); lfo2G.gain.value = 0.35; lfo2.connect(lfo2G); lfo2G.connect(amp.gain);
    src.connect(bp); bp.connect(amp); amp.connect(p.wind.input);
    src.start(t0); lfo.start(t0); lfo2.start(t0);
  }

  // ── the flute ────────────────────────────────────────────────────────────
  function playFlute(notes) {
    const start = notes[0].t, last = notes[notes.length - 1], end = last.t + last.dur;
    const o1 = ctx.createOscillator(); o1.type = 'sine';
    const o2 = ctx.createOscillator(); o2.type = 'triangle';
    const o2g = ctx.createGain(); o2g.gain.value = 0.32;
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3000; tone.Q.value = 0.4;
    const breath = ctx.createBufferSource(); breath.buffer = k.noiseBuf; breath.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.6;
    const breathG = ctx.createGain(); breathG.gain.value = 0.2;
    const air = ctx.createBiquadFilter(); air.type = 'highpass'; air.frequency.value = 3800;
    const airG = ctx.createGain(); airG.gain.value = 0.035;
    const amp = ctx.createGain(); amp.gain.setValueAtTime(0.0001, start);
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 5.1 + Math.random() * 0.5;
    const vib = ctx.createGain(); vib.gain.setValueAtTime(0, start);
    o1.connect(tone); o2.connect(o2g); o2g.connect(tone); tone.connect(amp);
    breath.connect(bp); bp.connect(breathG); breathG.connect(amp);
    breath.connect(air); air.connect(airG); airG.connect(amp);
    lfo.connect(vib); vib.connect(o1.frequency); vib.connect(o2.frequency); vib.connect(bp.frequency);
    amp.connect(p.flute.input);

    notes.forEach((n, i) => {
      const f = midi(n.m), t = n.t;
      const startF = n.bend ? f * semi(-0.8) : f;
      for (const prm of [o1.frequency, o2.frequency, bp.frequency]) {
        if (i === 0) prm.setValueAtTime(startF, t);
        else prm.setTargetAtTime(startF, t, 0.035);
        if (n.grace && i > 0) { prm.setTargetAtTime(f * semi(2), t, 0.008); prm.setTargetAtTime(f, t + 0.07, 0.02); }
        else if (n.bend) prm.setTargetAtTime(f, t + 0.07, 0.11);
      }
      const peak = 0.4 + Math.random() * 0.08;
      if (i === 0) amp.gain.linearRampToValueAtTime(peak, t + 0.24);
      else { amp.gain.setTargetAtTime(peak * 0.72, t, 0.012); amp.gain.setTargetAtTime(peak, t + 0.05, 0.1); }
      if (n.dur > 1.1) amp.gain.setTargetAtTime(peak * 1.14, t + n.dur * 0.35, n.dur * 0.3);
      vib.gain.setTargetAtTime(0, t, 0.04);
      if (n.dur > 0.8) vib.gain.setTargetAtTime(f * 0.009, t + Math.min(0.55, n.dur * 0.4), 0.3);
      k.noise(t, p.flute.input, { type: 'bandpass', freq: f * 3, q: 1.2, gain: 0.045, attack: 0.01, decay: 0.09 });
    });
    const fl = midi(last.m);
    o1.frequency.setTargetAtTime(fl * 0.975, end - 0.25, 0.16);
    o2.frequency.setTargetAtTime(fl * 0.975, end - 0.25, 0.16);
    amp.gain.setTargetAtTime(0.0001, end - 0.4, 0.17);
    for (const node of [o1, o2, breath, lfo]) { node.start(start); node.stop(end + 0.9); }
  }
  function phrase(t, energy) {
    const r = Math.random;
    const n = 3 + Math.floor(r() * 4);
    const notes = [];
    let i = cursor, tt = t;
    for (let k2 = 0; k2 < n; k2++) {
      const lastNote = k2 === n - 1;
      if (k2 > 0) {
        const moves = [-2, -1, -1, -1, 1, 1, 1, 2, 3, -3];
        i = Math.max(2, Math.min(10, i + moves[Math.floor(r() * moves.length)]));
      }
      if (lastNote) i = HOME.reduce((a, b) => (Math.abs(b - i) < Math.abs(a - i) ? b : a));
      const dur = lastNote ? 2.3 + r() * 1.9 : [0.55, 0.8, 1.05, 1.4, 2.0][Math.floor(r() * 5)] * (1.2 - energy * 0.35);
      const m = SCALE[i], pc = m % 12;
      notes.push({ m, t: tt, dur, bend: (pc === 3 || pc === 10) && r() < 0.6, grace: k2 > 0 && r() < 0.2 });
      tt += dur;
    }
    // now and then the phrase climbs to the high register
    if (r() < 0.25) cursor = Math.min(10, i + 2); else cursor = i;
    playFlute(notes);
    return tt;
  }

  // ── koto, taiko, bells ───────────────────────────────────────────────────
  const real = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  const imag = new Float32Array([0, 1, 0.62, 0.45, 0.33, 0.24, 0.17, 0.11, 0.07, 0.05]);
  const kotoWave = ctx.createPeriodicWave(real, imag);
  function koto(t, m, v) {
    const f = midi(m);
    const o = ctx.createOscillator(); o.setPeriodicWave(kotoWave);
    o.frequency.setValueAtTime(f * 1.007, t); o.frequency.setTargetAtTime(f, t, 0.025);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.1;
    lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(620, t + 0.55);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    o.connect(lp); lp.connect(g); g.connect(p.koto.input); o.start(t); o.stop(t + 2.5);
    k.noise(t, p.koto.input, { type: 'bandpass', freq: Math.min(8000, f * 5), q: 2, gain: 0.05 * v, decay: 0.025 });
  }
  function taiko(t, v) {
    k.boom(t, p.taiko.input, { from: 96, to: 50, gain: 0.75 * v, decay: 0.95 });
    k.noise(t, p.taiko.input, { type: 'lowpass', freq: 520, q: 0.7, gain: 0.32 * v, decay: 0.13 });
  }
  const rin = (t, m = 81) => k.bell(t, midi(m), p.bell.input, { gain: 0.22, beat: 1.1, partials: [[1, 1, 5.5], [2.71, 0.45, 3.2], [5.2, 0.2, 1.7], [8.6, 0.08, 0.9]] });
  const bonsho = (t) => k.bell(t, midi(38), p.bell.input, { gain: 0.5, beat: 0.6, partials: [[1, 1, 9], [2.0, 0.55, 7], [2.92, 0.42, 5.5], [4.1, 0.28, 3.6], [5.4, 0.18, 2.6]] });

  return {
    stepDur: 0.25,                                         // sixteenths at 60 BPM
    update(sNow, t, force = false) {
      s = sNow;
      for (const name of Object.keys(MIX)) { mix[name] = along(MIX[name], s); p[name].set(mix[name], t, force ? 0.05 : 0.9); }
      const ch = Math.round(s);
      if (force) { chapter = ch; return; }
      if (ch !== chapter) {
        chapter = ch;
        if (t - lastBell > 3) { lastBell = t; ch === 7 ? bonsho(t + 0.05) : rin(t + 0.05, ch % 2 ? 81 : 74); }
      }
    },
    tick(step, t) {
      const energy = along(ENERGY, s);
      const eighth = step % 2 === 0, e = Math.floor(step / 2);
      if (t >= nextFlute) {
        const end = phrase(t, energy);
        nextFlute = end + (1.4 + Math.random() * 2.6) * (1.25 - energy * 0.6);
      }
      if (eighth && mix.koto > 0.03) {
        const pat = KOTO[Math.floor(e / 16) % KOTO.length];
        const idx = e % 8;
        const dense = mix.koto > 0.45 || idx % 2 === 0;
        if (dense && Math.random() > 0.08) koto(t + (Math.random() - 0.5) * 0.02, pat[idx], idx === 0 ? 1 : 0.65 + Math.random() * 0.25);
      }
      if (eighth && mix.taiko > 0.03) {
        const idx = e % 8;
        if (idx === 0) taiko(t, 1); else if (idx === 5) taiko(t, 0.45); else if (idx === 6) taiko(t, 0.7);
      }
      if (t - lastRandomBell > 38 && Math.random() < 0.01) { lastRandomBell = t; rin(t, 74); }
    },
  };
}
