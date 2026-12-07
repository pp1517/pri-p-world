import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { renderStory, renderHead } from './pro/render.js';

const page = (p) => fileURLToPath(new URL(p, import.meta.url));
// A cinematic page joins the build once its scene exists.
const CINEMATIC = ['physics', 'temple', 'space'].filter((k) => existsSync(page(`./${k}/scene.js`)));

// The three cinematic sites share one template: their HTML is written at build
// time from pro/content.js, so it is real text, not something drawn by script.
function story() {
  return {
    name: 'pri-story',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const key = CINEMATIC.find((k) => (ctx.path || ctx.filename || '').includes(`/${k}/`));
        if (!key) return html;
        const head = renderHead(key);
        return html
          .replace('<!--STORY-->', renderStory(key, CINEMATIC))
          .replaceAll('%TITLE%', head.title)
          .replaceAll('%DESCRIPTION%', head.description)
          .replaceAll('%THEME%', head.themeColor);
      },
    },
  };
}

// Pages: the chooser at /, the original 3D house at /house/, version 2 at /v2/,
// and the three cinematic sites.
export default defineConfig({
  base: './',
  plugins: [story()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      input: {
        main: page('./index.html'),            // the chooser
        house: page('./house/index.html'),     // the original 3D house
        v2: page('./v2/index.html'),
        ...Object.fromEntries(CINEMATIC.map((k) => [k, page(`./${k}/index.html`)])),
      },
    },
  },
});
