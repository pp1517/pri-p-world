import '@fontsource/syne/600.css';
import '@fontsource/syne/700.css';
import '@fontsource/syne/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import '../pro/base.css';
import './theme.css';
import { boot } from '../pro/ui.js';
import { createStage } from '../pro/engine.js';
import { buildScene } from './scene.js';

const ui = boot();
ui.progress(0.2);
const stage = createStage({
  canvas: document.getElementById('gl'),
  ui,
  background: '#05040B',
  exposure: 1.0,
  bloom: { strength: 0.9, radius: 0.7, threshold: 0.6 },
  fov: 55, near: 0.5, far: 7000,
});
ui.progress(0.45);
const world = buildScene(stage);
ui.progress(0.8);
window.__pro = { stage, world, ui };
// Never hold the loader for long: anything not compiled by then compiles on first use.
const atMost = (ms, promise) => Promise.race([promise, new Promise((r) => setTimeout(r, ms))]);
Promise.all([atMost(3000, document.fonts?.ready), atMost(2500, stage.precompile())]).then(() => {
  stage.run((state) => world.update(state));
  ui.progress(1);
  requestAnimationFrame(() => ui.ready());
});
