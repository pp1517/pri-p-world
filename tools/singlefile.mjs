// Inlines the Vite build (JS, CSS, fonts) into one self-contained HTML file.
// Used for the shareable preview; the normal dist/ build is what you deploy.
import fs from 'node:fs';
import path from 'node:path';

const dist = 'dist';
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');

let scriptTag = '';
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>\s*/, (m, src) => {
  const js = fs.readFileSync(path.join(dist, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  scriptTag = `<script type="module">${js}</script>`;
  return '';
});
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/, (m, href) => {
  let css = fs.readFileSync(path.join(dist, href), 'utf8');
  css = css.replace(/,\s*url\([^)]+\.woff\)\s*format\("woff"\)/g, '');           // woff2 is enough
  css = css.replace(/url\(([^)]+\.woff2)\)/g, (mm, u) => {
    const f = path.join(dist, 'assets', path.basename(u.replace(/['"]/g, '')));
    return `url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')})`;
  });
  return `<style>${css}</style>`;
});
if (!scriptTag) throw new Error('script tag not found in dist/index.html');
html = html.replace('</body>', () => scriptTag + '\n</body>');
fs.mkdirSync('dist-single', { recursive: true });
fs.writeFileSync('dist-single/index.html', html);
console.log('dist-single/index.html', (fs.statSync('dist-single/index.html').size / 1024).toFixed(0) + ' KB');
