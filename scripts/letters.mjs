// Turns the headline into outlines so it can paint before any font or script loads.
// Archivo has a width axis: each line's width is solved so the lines justify at one size.
import { writeFileSync } from "node:fs";
import * as fontkit from "fontkit";

const font = fontkit.openSync("node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2");
const upm = font.unitsPerEm;
const TRACK = -0.012 * upm;

function setLine(text, wdth) {
  const face = font.getVariation({ wght: 900, wdth });
  const run = face.layout(text);
  let x = 0, d = "", min = Infinity, max = -Infinity;
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i];
    if (g.path.commands.length) {
      min = Math.min(min, x + g.path.bbox.minX);
      max = Math.max(max, x + g.path.bbox.maxX);
      d += g.path.translate(x + p.xOffset, 0).scale(1, -1).toSVG();
    }
    x += p.xAdvance + TRACK;
  });
  return { d, min, width: max - min, cap: face.capHeight };
}
function solve(text, width) {
  let lo = 62, hi = 125;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (setLine(text, mid).width < width) lo = mid; else hi = mid; }
  return lo;
}
const shift = (d, dx, dy, k) => {
  let i = 0;
  return d.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, (n) => { const v = (Number(n) + (i++ % 2 ? dy : dx)) * k; return String(Math.round(v * 10) / 10); }).replace(/ ?([MLQCZ]) ?/g, "$1");
};
function layout(lines, gap) {
  const cap = setLine("H", 100).cap;
  const width = Math.max(...lines.map((l) => l.set.width));
  const k = 1000 / width;
  let d = "";
  lines.forEach((l, i) => { d += shift(l.set.d, -l.set.min, cap + i * (cap + gap * upm), k); });
  return { width: 1000, height: Math.round((cap * lines.length + gap * upm * (lines.length - 1)) * k), d, lines: lines.map((l) => [l.text, +l.wdth.toFixed(1)]) };
}
const line = (text, wdth) => ({ text, wdth, set: setLine(text, wdth) });

const long = setLine("THAT SURVIVES", 72).width;
const wide = layout([line("SOFTWARE", solve("SOFTWARE", long)), line("THAT SURVIVES", solve("THAT SURVIVES", Math.min(long, setLine("SOFTWARE", 125).width)))], 0.09);
const narrow0 = setLine("SOFTWARE", 72).width;
const tall = layout([line("SOFTWARE", 72), line("THAT", solve("THAT", narrow0)), line("SURVIVES", solve("SURVIVES", narrow0))], 0.08);
console.log(wide.lines, wide.height, wide.d.length, tall.lines, tall.height, tall.d.length);
writeFileSync("web/src/hero/letters.ts", `// Written by scripts/letters.mjs. Run "npm run letters" to change the headline.\nexport type Letters = { width: number; height: number; d: string };\nexport const wide: Letters = ${JSON.stringify({ width: 1000, height: wide.height, d: wide.d })};\nexport const tall: Letters = ${JSON.stringify({ width: 1000, height: tall.height, d: tall.d })};\n`);
