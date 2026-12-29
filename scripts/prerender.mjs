// Writes the finished page into dist, so it reads and ranks without JavaScript, plus sitemap, robots and 404.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { base, demos, html, jsonLd, site } from "../.scratch/ssr/entry-server.js";

const dist = process.env.OUT ?? "web/dist";
for (const d of demos) if (d.screenshot && !existsSync(dist + d.screenshot)) throw new Error(`${d.title}: ${d.screenshot} is not in web/public`);

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const font = readdirSync(`${dist}/assets`).find((f) => /^archivo-latin-wdth-normal.*woff2$/.test(f));
if (!font) throw new Error("font not found in the build");
const image = `${site.url}/og.png`;
const head = `<title>${esc(site.title)}</title>
    <meta name="description" content="${esc(site.description)}" />
    <link rel="canonical" href="${site.url}/" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${site.url}/" />
    <meta property="og:title" content="${esc(site.title)}" />
    <meta property="og:description" content="${esc(site.description)}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Software that survives. Bhaveet Kumar, freelance backend and AI engineer." />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="preload" href="${base}assets/${font}" as="font" type="font/woff2" crossorigin />
    <script type="application/ld+json">${JSON.stringify(jsonLd()).replace(/</g, "\\u003c")}</script>`;
const page = readFileSync(`${dist}/index.html`, "utf8");
if (!page.includes("<!--head-->") || !page.includes("<!--app-->")) throw new Error("index.html lost its placeholders");
writeFileSync(`${dist}/index.html`, page.replace("<!--head-->", () => head).replace("<!--app-->", () => html()));

const css = page.match(/<link rel="stylesheet"[^>]*>/)?.[0] ?? "";
writeFileSync(`${dist}/404.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Page not found, ${esc(site.name)}</title>${css}</head><body><main class="lost"><h1>This page didn’t survive</h1><p>The address may be wrong or out of date.</p><p><a class="btn solid" href="${base}">Go to the home page</a></p></main></body></html>`);
writeFileSync(`${dist}/robots.txt`, `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
writeFileSync(`${dist}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${site.url}/</loc></url>\n</urlset>\n`);
console.log(`prerendered ${demos.filter((d) => d.live).length} live demos, ${demos.filter((d) => d.screenshot).length} screenshots`);
