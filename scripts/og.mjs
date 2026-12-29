// Draws web/public/og.png (1200x630), with a hit taken out of the headline.
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { wide } from "../web/src/hero/letters.ts";

const font = readFileSync("node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2").toString("base64");
let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const step = 27, tris = [];
for (let y = 0; y < 230; y += step) for (let x = 0; x < 1000; x += step) if (Math.hypot(x + step / 2 - 700 + (y - 115) * 0.5, (y - 115) * 0.35) < 52) tris.push([x, y]);
const poly = ([x, y]) => `${x},${y} ${x + step},${y} ${x + step},${y + step} ${x},${y + step}`;
const flying = tris.map(([x, y], i) => `<clipPath id="c${i}"><polygon points="${poly([x, y])}"/></clipPath><g transform="translate(${(rand() - 0.4) * 190} ${265 - y + rand() * 46}) rotate(${(rand() - 0.5) * 130} ${x + step / 2} ${y + step / 2})"><path clip-path="url(#c${i})" d="${wide.d}"/></g>`).join("");
const mark = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><circle r="15" fill="#ffd400" stroke="#141414" stroke-width="3"/><path d="M0 0V-15A15 15 0 0 1 15 0ZM0 0V15A15 15 0 0 1-15 0Z"/></g>`;
const b = await chromium.launch({ channel: "chrome" });
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}
body{margin:0;background:#ffd400;color:#141414;font:600 36px/1.25 A;height:630px;overflow:hidden}svg{position:absolute;left:50px;top:56px;width:1100px;overflow:visible}
div{position:absolute;left:50px;right:50px;top:458px;border-top:5px solid;padding-top:22px}b{font-weight:850;font-stretch:115%}</style>
<svg viewBox="0 0 1000 366"><mask id="m"><rect x="-9" y="-9" width="1100" height="300" fill="#fff"/>${tris.map((t) => `<polygon points="${poly(t)}" fill="#000" stroke="#000"/>`).join("")}</mask>
<path d="${wide.d}" opacity=".13"/><path d="${wide.d}" mask="url(#m)"/>${flying}${mark(610, 300, 20)}${mark(820, 262, 60)}${mark(880, 335, 5)}</svg>
<div><b>Bhaveet Kumar</b><br>Freelance backends, AI agents and real-time systems</div>`);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: "web/public/og.png" });
await b.close();
