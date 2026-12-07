// Converts a font file into three.js "typeface" JSON (same format facetype.js produces),
// keeping only the characters we need for the big 3D letters.
// Usage: node tools/make-typeface.mjs <font.woff|ttf> <out.json> "CHARS"
import fs from 'node:fs';
import opentype from 'opentype.js';

const [, , input, output, chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ'·. "] = process.argv;
const buf = fs.readFileSync(input);
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const scale = (1000 * 100) / ((font.unitsPerEm || 2048) * 72);
const r = (v) => Math.round(v * scale);

const glyphs = {};
for (const ch of new Set(chars)) {
  const g = font.charToGlyph(ch);
  if (!g) continue;
  const token = { ha: r(g.advanceWidth), x_min: r(g.xMin || 0), x_max: r(g.xMax || 0), o: '' };
  for (const c of g.path.commands) {
    if (c.type === 'M') token.o += `m ${r(c.x)} ${r(c.y)} `;
    else if (c.type === 'L') token.o += `l ${r(c.x)} ${r(c.y)} `;
    else if (c.type === 'Q') token.o += `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} `;
    else if (c.type === 'C') token.o += `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} `;
  }
  glyphs[ch] = token;
}

const json = {
  glyphs,
  familyName: font.familyName || 'Font',
  ascender: r(font.ascender),
  descender: r(font.descender),
  underlinePosition: r(font.tables.post?.underlinePosition ?? -100),
  underlineThickness: r(font.tables.post?.underlineThickness ?? 50),
  boundingBox: {
    yMin: r(font.tables.head.yMin), xMin: r(font.tables.head.xMin),
    yMax: r(font.tables.head.yMax), xMax: r(font.tables.head.xMax),
  },
  resolution: 1000,
  original_font_information: { license: 'SIL Open Font License 1.1 (Fredoka, via @fontsource)' },
};
fs.writeFileSync(output, JSON.stringify(json));
console.log(`wrote ${output}: ${Object.keys(glyphs).length} glyphs, ${fs.statSync(output).size} bytes`);
