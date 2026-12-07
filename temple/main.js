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

const ui = boot();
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
window.__pro = { stage, world, ui };
Promise.all([document.fonts?.ready, stage.precompile()]).then(() => {
  stage.run((state) => world.update(state));
  ui.progress(1);
  requestAnimationFrame(() => ui.ready());
});
