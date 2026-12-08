// Deep space: a serene score of slow pads, glassy bells and high shimmer in
// E major / Lydian colours. The matter–antimatter chapters add a soft pulse and
// quiet crackles (the annihilations); then it resolves, and a gentle melody
// joins for the galaxy and the planet.
import { midi, along } from '../pro/audio.js';

const REGIONS = {
  nebula: { len: 40, chords: [[40, 52, 56, 59, 63, 66], [37, 49, 52, 56, 59, 63], [45, 57, 61, 64, 68, 71], [47, 59, 63, 66, 73]] },
  plasma: { len: 32, chords: [[37, 49, 52, 56, 61], [45, 57, 60, 64, 69], [42, 54, 57, 61, 64], [44, 56, 59, 63, 66]] },
  resolve: { len: 36, chords: [[40, 52, 56, 59, 64, 68], [45, 57, 61, 64, 69, 73]] },
  galaxy: { len: 40, chords: [[40, 52, 59, 63, 66, 68], [45, 57, 64, 68, 71, 73], [37, 49, 56, 59, 64, 66], [47, 59, 64, 66, 71, 73]] },
  planet: { len: 40, chords: [[45, 57, 61, 64, 68, 71], [44, 56, 59, 64, 68], [42, 54, 57, 61, 64, 68], [40, 52, 56, 59, 64, 66]] },
};
const regionAt = (s) => (s < 1.6 ? 'nebula' : s < 3.6 ? 'plasma' : s < 4.5 ? 'resolve' : s < 6.5 ? 'galaxy' : 'planet');
const PENTA = [64, 66, 68, 71, 73, 76, 78, 80];                 // E major pentatonic for the melody
// per chapter: 0 origin · 1 about · 2 Belle II · 3 asymmetry · 4 why · 5 experience · 6 toolkit · 7 beyond · 8 contact
const MIX = {
  pad:     [0.7, 0.7, 0.5, 0.45, 0.65, 0.75, 0.75, 0.7, 0.75],
  sub:     [0.4, 0.4, 0.45, 0.5, 0.4, 0.45, 0.45, 0.4, 0.35],
  bells:   [0.35, 0.45, 0.3, 0.25, 0.5, 0.6, 0.55, 0.45, 0.35],
  shimmer: [0.4, 0.35, 0.15, 0.1, 0.35, 0.55, 0.5, 0.35, 0.4],
  pulse:   [0, 0.12, 0.55, 0.6, 0.28, 0, 0, 0, 0],
  crackle: [0, 0, 0.45, 0.62, 0.1, 0, 0, 0, 0],
  melody:  [0, 0, 0, 0, 0.35, 0.5, 0.45, 0.55, 0.6],
};
const DENSITY = [0.45, 0.55, 0.4, 0.35, 0.6, 0.7, 0.65, 0.55, 0.45];

export function spaceScore(k) {
  const { ctx } = k;
  const p = {
    pad: k.part({ level: 0.36, reverb: 0.6, delay: 0.08 }),
    sub: k.part({ level: 0.32, reverb: 0.1 }),
    bells: k.part({ level: 0.22, reverb: 0.55, delay: 0.38, pan: 0.1 }),
    shimmer: k.part({ level: 0.14, reverb: 0.8, delay: 0.2, pan: -0.1 }),
    pulse: k.part({ level: 0.16, reverb: 0.35, delay: 0.25 }),
    crackle: k.part({ level: 0.3, reverb: 0.3 }),
    melody: k.part({ level: 0.26, reverb: 0.6, delay: 0.22 }),
    fx: k.part({ level: 0.3, reverb: 0.7 }),
  };
  p.fx.set(1, ctx.currentTime, 0.01);
  let s = 0, chapter = 0, mix = {}, region = null, chordIdx = 0, chordStep = 0, chord = REGIONS.nebula.chords[0];
  let nextBell = 0, nextShimmer = 0, nextMelody = 0, lastFx = -10;

  function padChord(t, notes, hold) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = 1500;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07 + Math.random() * 0.05;
    const lfoG = ctx.createGain(); lfoG.gain.value = 500; lfo.connect(lfoG); lfoG.connect(lp.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(1, t + 3.5);
    g.gain.setValueAtTime(1, t + hold); g.gain.linearRampToValueAtTime(0.0001, t + hold + 5.5);
    lp.connect(g); g.connect(p.pad.input);
    const end = t + hold + 5.7;
    for (const m of notes.slice(1)) {
      for (const [type, det, amp] of [['sine', -5, 0.06], ['triangle', 5, 0.035]]) {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = midi(m); o.detune.value = det;
        const a = ctx.createGain(); a.gain.value = amp; o.connect(a); a.connect(lp); o.start(t); o.stop(end);
      }
    }
    lfo.start(t); lfo.stop(end);
    // the root, an octave down, on the sub layer
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(notes[0]);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.5, t + 4); sg.gain.setValueAtTime(0.5, t + hold); sg.gain.linearRampToValueAtTime(0.0001, t + hold + 5);
    o.connect(sg); sg.connect(p.sub.input); o.start(t); o.stop(end);
  }
  const glass = (t, m, v) => k.bell(t, midi(m), p.bells.input, { gain: 0.16 * v, partials: [[1, 1, 3.8], [2.0, 0.32, 2.4], [3.0, 0.1, 1.1], [4.07, 0.05, 0.6]] });
  function shimmer(t, m) {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(m);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12, t + 2.2); g.gain.linearRampToValueAtTime(0.0001, t + 6);
    o.connect(g); g.connect(p.shimmer.input); o.start(t); o.stop(t + 6.1);
  }
  function pulse(t, m, v) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(m);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22 * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(lp); lp.connect(g); g.connect(p.pulse.input); o.start(t); o.stop(t + 0.5);
  }
  function melodyPhrase(t) {
    const n = 4 + Math.floor(Math.random() * 3);
    let i = 2 + Math.floor(Math.random() * 3), tt = t;
    const o = ctx.createOscillator(); o.type = 'sine';
    const o2 = ctx.createOscillator(); o2.type = 'triangle';
    const o2g = ctx.createGain(); o2g.gain.value = 0.18;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 4.6;
    const vib = ctx.createGain(); vib.gain.value = 0;
    lfo.connect(vib); vib.connect(o.frequency); vib.connect(o2.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t);
    o.connect(g); o2.connect(o2g); o2g.connect(g); g.connect(p.melody.input);
    for (let k2 = 0; k2 < n; k2++) {
      if (k2) i = Math.max(0, Math.min(PENTA.length - 1, i + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
      if (k2 === n - 1) i = [0, 3, 5][Math.floor(Math.random() * 3)];
      const f = midi(PENTA[i]), d = k2 === n - 1 ? 3.6 : 1.4 + Math.random() * 1.6;
      for (const prm of [o.frequency, o2.frequency]) { if (k2) prm.setTargetAtTime(f, tt, 0.06); else prm.setValueAtTime(f, tt); }
      if (!k2) g.gain.linearRampToValueAtTime(0.32, tt + 0.6);
      else { g.gain.setTargetAtTime(0.26, tt, 0.03); g.gain.setTargetAtTime(0.32, tt + 0.08, 0.2); }
      vib.gain.setTargetAtTime(0, tt, 0.05); vib.gain.setTargetAtTime(f * 0.006, tt + 0.5, 0.4);
      tt += d;
    }
    g.gain.setTargetAtTime(0.0001, tt - 1.2, 0.5);
    for (const node of [o, o2, lfo]) { node.start(t); node.stop(tt + 1.5); }
    return tt;
  }
  function transition(t) {
    k.noise(t, p.fx.input, { type: 'bandpass', freq: 300, q: 1.1, gain: 0.12, attack: 1.2, decay: 1.8, sweepTo: 2400 });
    chord.slice(-3).forEach((m, j) => glass(t + 0.4 + j * 0.18, m + 12, 0.7));
  }

  return {
    stepDur: 0.25,
    update(sNow, t, force = false) {
      s = sNow;
      for (const name of Object.keys(MIX)) { mix[name] = along(MIX[name], s); p[name].set(mix[name], t, force ? 0.05 : 1.2); }
      const ch = Math.round(s);
      if (force) { chapter = ch; return; }
      if (ch !== chapter) { chapter = ch; if (t - lastFx > 4) { lastFx = t; transition(t + 0.05); } }
    },
    tick(step, t) {
      const r = regionAt(s), R = REGIONS[r];
      if (r !== region || chordStep <= 0) {
        if (r !== region) { region = r; chordIdx = 0; } else chordIdx = (chordIdx + 1) % R.chords.length;
        chord = R.chords[chordIdx];
        chordStep = R.len;
        padChord(t, chord, R.len * 0.25);
      }
      chordStep--;
      const density = along(DENSITY, s);
      if (t >= nextBell && mix.bells > 0.03) {
        const tones = chord.slice(1);
        glass(t, tones[Math.floor(Math.random() * tones.length)] + (Math.random() < 0.5 ? 12 : 24), 0.6 + Math.random() * 0.4);
        nextBell = t + (1.3 + Math.random() * 3) / (0.5 + density);
      }
      if (t >= nextShimmer && mix.shimmer > 0.03) {
        shimmer(t, chord[1 + Math.floor(Math.random() * (chord.length - 1))] + 24 + (Math.random() < 0.3 ? 12 : 0));
        nextShimmer = t + 2.5 + Math.random() * 4;
      }
      if (mix.pulse > 0.03) {
        const tones = chord.slice(1, 5);
        const idx = [0, 1, 2, 3, 2, 1][step % 6];
        pulse(t, tones[idx % tones.length] + 12, step % 4 === 0 ? 1 : 0.6);
      }
      if (mix.crackle > 0.03) {
        const n = Math.random() < mix.crackle * 0.9 ? 1 + Math.floor(Math.random() * 2) : 0;
        for (let j = 0; j < n; j++) {
          k.noise(t + Math.random() * 0.25, p.crackle.input, { type: 'bandpass', freq: 2500 + Math.random() * 6000, q: 3, gain: 0.08 + Math.random() * 0.1, decay: 0.012 + Math.random() * 0.03, pan: Math.random() * 1.6 - 0.8 });
        }
      }
      if (mix.melody > 0.03 && t >= nextMelody) {
        const end = melodyPhrase(t);
        nextMelody = end + 6 + Math.random() * 8;
      }
    },
  };
}
