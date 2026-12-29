// Serves web/dist with the same headers firebase.json sets, to check the security policy locally.
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml" };
export function serve(port = 0) {
  const rules = JSON.parse(readFileSync("firebase.json", "utf8")).hosting.headers;
  const server = createServer((req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replaceAll("\\", "/");
    let file = join("web/dist", path === "/" ? "index.html" : path), status = 200;
    if (path.includes("..") || !existsSync(file) || !statSync(file).isFile()) { file = "web/dist/404.html"; status = 404; }
    for (const r of rules) if (r.source === "**" || path.startsWith(r.source.replace("**", ""))) for (const h of r.headers) res.setHeader(h.key, h.value);
    res.writeHead(status, { "Content-Type": types[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok({ url: `http://127.0.0.1:${server.address().port}`, close: () => server.close() })));
}
if (process.argv[1]?.endsWith("serve.mjs")) console.log((await serve(Number(process.argv[2] ?? 4185))).url);
