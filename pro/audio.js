// Generative soundtrack engine. Every note is synthesised live in the browser,
// so the music is original (no licences, nothing to download) and it follows
// the story: each site's score sets the mix from the scroll position and keeps
// evolving over time.

export const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const clamp01 = (x) => Math.min(1, Math.max(0, x));
// value of a per-chapter table at story position s (linear between chapters)
export function along(table, s) {
  const i = Math.min(table.length - 2, Math.max(0, Math.floor(s)));
  const t = clamp01(s - i);
  return table[i] + (table[i + 1] - table[i]) * t;
}

function impulse(ctx, seconds, decay, bright) {
  const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      lp += ((Math.random() * 2 - 1) - lp) * (bright * (1 - t) + 0.04);   // darker as it decays
      d[i] = lp * Math.pow(1 - t, decay) * (i < rate * 0.012 ? i / (rate * 0.012) : 1);
    }
  }
  return buf;
}

function graph(ctx, volume) {
  const master = ctx.createGain(); master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.knee.value = 14; comp.ratio.value = 3; comp.attack.value = 0.012; comp.release.value = 0.3;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
  const bus = ctx.createGain();
  bus.connect(master); master.connect(comp); comp.connect(lim); lim.connect(ctx.destination);
  return { master, bus, volume };
}

// Building blocks handed to each score.
function kit(ctx, bus, o = {}) {
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  { const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, o.reverbSeconds ?? 3, o.reverbDecay ?? 3, o.reverbBright ?? 0.35);
  const revIn = ctx.createGain(), revOut = ctx.createGain();
  revOut.gain.value = o.reverbLevel ?? 0.8;
  revIn.connect(reverb); reverb.connect(revOut); revOut.connect(bus);

  // stereo ping-pong delay with a darkening feedback loop
  const dIn = ctx.createGain(), dl = ctx.createDelay(3), dr = ctx.createDelay(3), fb = ctx.createGain(), dLP = ctx.createBiquadFilter();
  dl.delayTime.value = dr.delayTime.value = o.delayTime ?? 0.375;
  fb.gain.value = o.delayFeedback ?? 0.38;
  dLP.type = 'lowpass'; dLP.frequency.value = o.delayTone ?? 2800;
  const merger = ctx.createChannelMerger(2), dOut = ctx.createGain();
  dOut.gain.value = 0.55;
  dIn.connect(dl); dl.connect(dLP); dLP.connect(dr); dr.connect(fb); fb.connect(dl);
  dl.connect(merger, 0, 0); dr.connect(merger, 0, 1);
  merger.connect(dOut); dOut.connect(bus);
  const dRev = ctx.createGain(); dRev.gain.value = 0.25; dOut.connect(dRev); dRev.connect(revIn);

  function part({ level = 1, reverb: rv = 0.2, delay: dv = 0, pan = 0 } = {}) {
    const input = ctx.createGain();
    const lvl = ctx.createGain(); lvl.gain.value = 0;
    input.connect(lvl);
    let out = lvl;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; lvl.connect(p); out = p; }
    out.connect(bus);
    if (rv) { const s = ctx.createGain(); s.gain.value = rv; out.connect(s); s.connect(revIn); }
    if (dv) { const s = ctx.createGain(); s.gain.value = dv; out.connect(s); s.connect(dIn); }
    let last = -1;
    return {
      input,
      set(v, t, tc = 0.7) { const target = v * level; if (Math.abs(target - last) < 0.004) return; last = target; lvl.gain.setTargetAtTime(target, t, tc); },
    };
  }

  // A filtered noise burst (hats, breath, crashes, crackle).
  function noise(t, out, { type = 'highpass', freq = 6000, q = 0.7, gain = 0.3, attack = 0.001, decay = 0.05, sweepTo = null, pan = null } = {}) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + attack + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + Math.max(attack, 0.001));
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    src.connect(f); f.connect(g);
    if (pan !== null && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    src.start(t, Math.random() * 1.5); src.stop(t + attack + decay + 0.05);
  }

  // A sine-partial bell: partials = [[ratio, amp, decaySeconds], ...]
  function bell(t, f, out, { gain = 0.2, partials = [[1, 1, 4], [2.76, 0.45, 2.2], [5.4, 0.22, 1.2], [8.9, 0.1, 0.7]], beat = 0 } = {}) {
    for (const [r, a, d] of partials) {
      for (const det of beat ? [-beat / 2, beat / 2] : [0]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * r + det;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain * a / (beat ? 2 : 1), t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
      }
    }
  }

  // A low "boom": sine with a falling pitch.
  function boom(t, out, { from = 120, to = 38, gain = 0.8, decay = 1.2 } = {}) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + decay * 0.6);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + decay + 0.05);
  }

  return { ctx, noiseBuf, part, noise, bell, boom, revIn, dIn };
}

export function createAudio(makeScore, { volume = 0.6, fx = {} } = {}) {
  let ctx = null, g = null, score = null, timer = 0, nextTime = 0, step = 0, lastUpdate = 0;
  const st = { started: false, muted: false, s: 0 };
  const subs = new Set();
  const emit = () => subs.forEach((f) => f(st));

  function pump() {
    if (!ctx || ctx.state !== 'running') return;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.3) {
      score.tick(step, nextTime);
      nextTime += score.stepDur; step++;
    }
  }
  function fade(to, tc) { if (g) g.master.gain.setTargetAtTime(to, ctx.currentTime, tc); }

  const api = {
    get started() { return st.started; },
    get muted() { return st.muted; },
    onChange(f) { subs.add(f); return () => subs.delete(f); },
    // must be called from a click/tap: browsers only allow sound after a gesture
    start() {
      if (st.started) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC({ latencyHint: 'playback' });
      g = graph(ctx, volume);
      score = makeScore(kit(ctx, g.bus, fx));
      ctx.resume?.();
      st.started = true; st.muted = false;
      score.update(st.s, ctx.currentTime, true);
      nextTime = ctx.currentTime + 0.1;
      fade(volume, 1.2);
      timer = setInterval(pump, 50);
      pump();
      emit();
    },
    setMuted(m) {
      if (!st.started) return;
      st.muted = m;
      if (m) { fade(0, 0.25); setTimeout(() => { if (st.muted) ctx.suspend(); }, 900); }
      else { ctx.resume().then(() => { nextTime = Math.max(nextTime, ctx.currentTime + 0.05); fade(volume, 0.6); }); }
      emit();
    },
    // called every frame with the smoothed story position
    update(s) {
      st.s = s;
      if (!st.started || st.muted || !ctx) return;
      const now = ctx.currentTime;
      if (now - lastUpdate < 0.1) return;
      lastUpdate = now;
      score.update(s, now);
    },
  };

  document.addEventListener('visibilitychange', () => {
    if (!st.started || st.muted) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume().then(() => { nextTime = Math.max(nextTime, ctx.currentTime + 0.05); });
  });
  return api;
}

// Render a score offline (for tests): `path(t)` gives the story position at time t.
export async function renderOffline(makeScore, { seconds = 20, path = () => 0, volume = 0.6, fx = {}, sampleRate = 44100 } = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil(sampleRate * seconds), sampleRate);
  const g = graph(ctx, volume);
  g.master.gain.value = volume;
  const score = makeScore(kit(ctx, g.bus, fx));
  score.update(path(0), 0, true);
  let step = 0, t = 0.05, lastU = 0;
  while (t < seconds - 0.05) {
    if (t - lastU >= 0.1) { score.update(path(t), t); lastU = t; }
    score.tick(step, t);
    t += score.stepDur; step++;
  }
  return ctx.startRendering();
}
