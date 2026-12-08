import '@fontsource/space-grotesk/400.css';
import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '../pro/base.css';
import './theme.css';
import { boot } from '../pro/ui.js';
import { createStage } from '../pro/engine.js';
import { buildScene } from './scene.js';
import { createAudio } from '../pro/audio.js';
import { physicsScore } from './music.js';

const ui = boot();
// original generative soundtrack: starts from the Enter click, follows the chapters
const audio = createAudio(physicsScore, { volume: 0.95, fx: { reverbSeconds: 1.8, reverbDecay: 2.6, delayTime: 60 / 126 * 0.75, delayFeedback: 0.32 } });
ui.onEnter(({ sound }) => { if (sound) audio.start(); });
ui.onSoundToggle(() => (audio.started ? audio.setMuted(!audio.muted) : audio.start()));
audio.onChange((a) => ui.setSound(a.started && !a.muted));
ui.progress(0.2);
const stage = createStage({
  canvas: document.getElementById('gl'),
  ui,
  background: '#06080D',
  exposure: 1.05,
  bloom: { strength: 0.75, radius: 0.55, threshold: 0.85 },
  fov: 52, near: 0.05, far: 6000,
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
