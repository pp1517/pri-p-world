// Physics night journey: driving electronic score, 126 BPM, A minor.
// Builds from a filtered pulse in the tunnel to full drums at the collision,
// goes dark and half-time for the CP mirror, and breaks down over the ring.
import { midi, along } from '../pro/audio.js';

const BPM = 126;
const S16 = 60 / BPM / 4;

// chord tones (MIDI) for the progressions
const MAIN = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];       // Am  F  C  G
const LIFT = [[53, 57, 60, 64], [55, 59, 62, 65], [57, 60, 64, 67], [52, 56, 59, 62]]; // Fmaj7 G7 Am7 E7
const DARK = [[50, 53, 57], [46, 50, 53], [45, 48, 52], [52, 56, 59]];       // Dm  Bb  Am  E

// per chapter: 0 inject · 1 about · 2 Belle II · 3 collision · 4 mirror · 5 work · 6 toolkit · 7 off the beam · 8 contact
const MIX = {
  pad:   [0.55, 0.5, 0.42, 0.38, 0.55, 0.45, 0.45, 0.7, 0.75],
  bass:  [0.5, 0.7, 0.8, 0.9, 0.8, 0.68, 0.64, 0.3, 0.2],
  kick:  [0, 0.55, 0.82, 0.95, 0.8, 0.62, 0.58, 0, 0],
  hat:   [0.35, 0.5, 0.62, 0.82, 0.5, 0.45, 0.45, 0.18, 0.08],
  snare: [0, 0, 0.35, 0.85, 0.7, 0.3, 0.26, 0, 0],
  arp:   [0, 0.3, 0.6, 0.82, 0.5, 0.48, 0.5, 0.65, 0.45],
};
const BRIGHT = [0.3, 0.45, 0.62, 0.95, 0.55, 0.5, 0.52, 0.55, 0.4];
const ARPS = [
  [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 5, 4, 3, 2],
  [0, 2, 1, 3, 2, 4, 3, 5, 4, 2, 3, 1, 2, 0, 1, 2],
  [3, 0, 4, 1, 5, 2, 4, 1, 3, 0, 4, 2, 5, 3, 4, 2],
  [0, 0, 3, 0, 1, 0, 4, 0, 2, 0, 5, 0, 4, 0, 3, 1],
];

export function physicsScore(k) {
  const { ctx } = k;
  const p = {
    pad: k.part({ level: 0.3, reverb: 0.55, delay: 0.04 }),
    bass: k.part({ level: 0.46, reverb: 0.04 }),
    kick: k.part({ level: 0.95, reverb: 0.03 }),
    hat: k.part({ level: 0.2, reverb: 0.07, pan: 0.18 }),
    snare: k.part({ level: 0.36, reverb: 0.22, pan: -0.05 }),
    arp: k.part({ level: 0.2, reverb: 0.22, delay: 0.34, pan: -0.12 }),
    fx: k.part({ level: 0.5, reverb: 0.7 }),
  };
  p.fx.set(1, ctx.currentTime, 0.01);
  let s = 0, chapter = 0, lastImpact = -10, mix = {};

  const saw = (t, f, type = 'sawtooth', detune = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune; return o; };

  function kick(t, v) {
    const o = saw(t, 150, 'sine');
    o.frequency.exponentialRampToValueAtTime(52, t + 0.09); o.frequency.exponentialRampToValueAtTime(40, t + 0.38);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g); g.connect(p.kick.input); o.start(t); o.stop(t + 0.45);
    k.noise(t, p.kick.input, { type: 'highpass', freq: 2500, gain: 0.18 * v, decay: 0.012 });
  }
  // Persistent mono voices: oscillators run continuously and each note only
  // moves envelopes, which keeps the CPU cost low even at sixteenth-note speed.
  function voice(out, { type2 = 'square', ratio2 = 1, mix2 = 0.4, detune2 = 0, q = 5 }) {
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
    const o2 = ctx.createOscillator(); o2.type = type2; o2.detune.value = detune2;
    const g2 = ctx.createGain(); g2.gain.value = mix2;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = q;
    const amp = ctx.createGain(); amp.gain.value = 0;
    o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(amp); amp.connect(out);
    o1.start(); o2.start();
    return (t, f, peak, len, cutFrom, cutTo, cutTime) => {
      o1.frequency.setValueAtTime(f, t); o2.frequency.setValueAtTime(f * ratio2, t);
      lp.frequency.setValueAtTime(cutFrom, t); lp.frequency.exponentialRampToValueAtTime(cutTo, t + cutTime);
      amp.gain.setValueAtTime(0.0001, t); amp.gain.exponentialRampToValueAtTime(peak, t + 0.004); amp.gain.exponentialRampToValueAtTime(0.0001, t + len);
    };
  }
  const bassVoice = voice(p.bass.input, { type2: 'square', ratio2: 0.5, mix2: 0.35, q: 5 });
  const arpVoices = [0, 1].map(() => voice(p.arp.input, { type2: 'square', detune2: 7, mix2: 0.4, q: 7 }));
  let arpFlip = 0;
  function bass(t, m, v, bright, len) {
    bassVoice(t, midi(m), 0.5 * v, len, 220 + 1900 * bright * v, 110 + 260 * bright, 0.13);
  }
  const hatSrc = ctx.createBufferSource(); hatSrc.buffer = k.noiseBuf; hatSrc.loop = true;
  const hatHP = ctx.createBiquadFilter(); hatHP.type = 'highpass'; hatHP.Q.value = 0.6; hatHP.frequency.value = 8000;
  const hatAmp = ctx.createGain(); hatAmp.gain.value = 0;
  hatSrc.connect(hatHP); hatHP.connect(hatAmp); hatAmp.connect(p.hat.input); hatSrc.start();
  function hat(t, v, open = false) {
    hatHP.frequency.setValueAtTime(open ? 6500 : 8000, t);
    hatAmp.gain.setValueAtTime(0.0001, t); hatAmp.gain.exponentialRampToValueAtTime(0.32 * v, t + 0.001);
    hatAmp.gain.exponentialRampToValueAtTime(0.0001, t + (open ? 0.22 : 0.035));
  }
  function snare(t, v) {
    for (const [dt, gg] of [[0, 1], [0.011, 0.7], [0.022, 0.85]]) k.noise(t + dt, p.snare.input, { type: 'bandpass', freq: 1500, q: 0.8, gain: 0.32 * v * gg, decay: dt ? 0.025 : 0.18 });
    const o = saw(t, 190, 'triangle');
    o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25 * v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    o.connect(g); g.connect(p.snare.input); o.start(t); o.stop(t + 0.12);
  }
  function arpNote(t, m, v, bright) {
    arpFlip ^= 1;                          // two voices alternate so tails never get cut
    arpVoices[arpFlip](t, midi(m), 0.26 * v, 0.22, 600 + 5200 * bright, 320, 0.16);
  }
  function pad(t, notes, dur, bright) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(600 + 1500 * bright, t);
    lp.frequency.linearRampToValueAtTime(800 + 1900 * bright, t + dur * 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11, t + 0.7);
    g.gain.setValueAtTime(0.11, t + dur - 0.2); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.2);
    lp.connect(g); g.connect(p.pad.input);
    for (const m of [...notes, notes[0] + 12]) {
      for (const d of [-9, 8]) { const o = saw(t, midi(m), 'sawtooth', d); o.connect(lp); o.start(t); o.stop(t + dur + 1.3); }
    }
  }
  function impact(t) {
    k.boom(t, p.fx.input, { from: 110, to: 34, gain: 0.7, decay: 1.6 });
    k.noise(t, p.fx.input, { type: 'highpass', freq: 2200, q: 0.5, gain: 0.16, attack: 0.002, decay: 1.4 });
    k.noise(t + 0.02, p.fx.input, { type: 'bandpass', freq: 4200, q: 1.4, gain: 0.07, attack: 0.02, decay: 1.3, sweepTo: 260 });
  }

  return {
    stepDur: S16,
    update(sNow, t, force = false) {
      s = sNow;
      for (const name of Object.keys(MIX)) { mix[name] = along(MIX[name], s); p[name].set(mix[name], t, force ? 0.05 : 0.7); }
      const ch = Math.round(s);
      if (ch !== chapter && !force) {
        chapter = ch;
        if (t - lastImpact > 2.5) { impact(t + 0.05); lastImpact = t; }
      } else if (force) chapter = ch;
    },
    tick(step, t) {
      const bar = Math.floor(step / 16), st = step % 16;
      const bright = along(BRIGHT, s);
      const dark = s > 3.5 && s < 4.6, lift = s > 6.6;
      const prog = dark ? DARK : (lift ? LIFT : MAIN);
      const chord = prog[Math.floor(bar / 2) % 4];
      const root = 36 + ((chord[0] - 36) % 12 + 12) % 12;
      const swing = st % 2 ? S16 * 0.04 : 0;          // a touch of shuffle on the 16ths
      const tt = t + swing;
      // pad on every chord change
      if (st === 0 && bar % 2 === 0 && mix.pad > 0.02) pad(t, chord, S16 * 32, bright);
      // drums
      if (mix.kick > 0.02 && (dark ? (st === 0 || st === 10) : st % 4 === 0)) kick(t, 0.95);
      if (mix.snare > 0.02 && (dark ? st === 8 : (st === 4 || st === 12))) snare(t, 1);
      if (mix.snare > 0.5 && st === 15 && bar % 4 === 3) snare(tt, 0.45);                // fill
      if (mix.hat > 0.02) {
        if (st % 4 === 2) hat(tt, 1, st === 14 && bar % 2 === 1);
        else if (mix.hat > 0.6 && st % 2 === 1) hat(tt, 0.45);
      }
      // bass: rolling off-beat sixteenths, or an eighth-note pulse before the kick arrives
      if (mix.bass > 0.02) {
        const roll = mix.kick > 0.2;
        if (roll ? st % 4 !== 0 : st % 2 === 0) {
          const up = roll && st % 4 === 3 && bar % 2 === 1;
          bass(tt, root + (up ? 12 : 0), st % 4 === 2 ? 1 : 0.75, bright, roll ? S16 * 0.85 : S16 * 1.6);
        }
      }
      // arpeggio over the chord, pattern changes every 8 bars
      if (mix.arp > 0.02) {
        const pat = ARPS[Math.floor(bar / 8) % ARPS.length];
        const tones = [...chord.slice(0, 3), chord[0] + 12, chord[1] + 12, chord[2] + 12];
        arpNote(tt, tones[pat[st]] + 12, st % 4 === 0 ? 1 : 0.72, bright);
      }
    },
  };
}
