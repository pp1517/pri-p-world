import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource/cormorant-garamond/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '../pro/base.css';
import './theme.css';
import { boot } from '../pro/ui.js';
import { createStage } from '../pro/engine.js';
import { buildScene } from './scene.js';
import { createAudio } from '../pro/audio.js';
import { templeScore } from './music.js';

const ui = boot();
// original generative soundtrack: starts from the Enter click, follows the chapters
const audio = createAudio(templeScore, { volume: 0.42, fx: { reverbSeconds: 4.2, reverbDecay: 2.4, reverbBright: 0.28, delayTime: 0.62, delayFeedback: 0.3, delayTone: 2200 } });
ui.onEnter(({ sound }) => { if (sound) audio.start(); });
ui.onSoundToggle(() => (audio.started ? audio.setMuted(!audio.muted) : audio.start()));
audio.onChange((a) => ui.setSound(a.started && !a.muted));
ui.progress(0.2);
const stage = createStage({
  canvas: document.getElementById('gl'),
  ui,
  background: '#0A0B14',
  exposure: 1.1,
  bloom: { strength: 0.85, radius: 0.6, threshold: 0.82 },
  fov: 52, near: 0.1, far: 2000,
});
ui.progress(0.45);
const world = buildScene(stage);
ui.progress(0.8);
window.__pro = { stage, world, ui, audio };
// Never hold the loader for long: anything not compiled by then compiles on first use.
const atMost = (ms, promise) => Promise.race([promise, new Promise((r) => setTimeout(r, ms))]);
Promise.all([atMost(3000, document.fonts?.ready), atMost(2500, stage.precompile())]).then(() => {
  stage.run((state) => { world.update(state); audio.update(state.s); });
  ui.progress(1);
  requestAnimationFrame(() => ui.ready());
});
