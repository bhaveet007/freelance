# Freelance site

A one-page site for founders and clients deciding whether to hire Bhaveet Kumar. Static files only: no server, no storage, no trackers.

## Add a demo's address and screenshot
Edit one file, `web/src/content/demos.ts`. For each demo:

1. Set `url` to the final address.
2. Set `live: true`. Until then the card says "Opens soon" and has no link.
3. Save a real screenshot, 1600x1000 (16:10), as `web/public/shots/<slug>.webp`, then set `screenshot: "/shots/<slug>.webp"` and check `alt`. With `null` the card shows a line drawing labelled "Drawing".
4. Check that `tryFirst` and `tech` match what the finished demo does.
5. Run `npm run build`. It fails if a named screenshot is missing.

The site's own address is `url` in `web/src/content/site.ts`. It feeds the canonical link, sharing image, sitemap and robots file.

## Run
`npm install`, then `npm run dev`, `npm test`, `npm run typecheck` or `npm run build` (output in `web/dist`). `node scripts/serve.mjs` serves the build with the headers from `firebase.json`.

`npm run letters` redraws the headline outlines and `npm run og` the sharing image. Both need the packages installed, and `og` needs Chrome.

## How it fits together
```
core/recovery.ts   queue, leases, versioned writes      -> web/src/hero/stage.ts draws it -> Hero.tsx
core/scope.ts      choices -> parts, milestones, risks  -> Scoper.tsx, mailto link
web/src/content/   all copy, demos and links            -> App.tsx
scripts/prerender  full HTML, metadata, sitemap, robots, 404
```

## Decisions
- **The headline is a real simulation.** `core/recovery.ts` decides which pieces are lost, retried or ignored, and the canvas only draws the result. Tests include 500 seeded runs with random hits, worker crashes and recovery switched on and off. Each checks that no piece is lost and none is placed twice.
- **The headline is outlines, not text in a web font,** so it appears before the font or script loads. A hidden text version serves screen readers.
- **The page is prerendered** and readable without JavaScript.
- **The scoper is plain rules,** tested over all 36,288 combinations, including that the email link stays under 1,900 characters.
- **Reduced motion:** nothing moves by itself, and pieces appear in place instead of flying.

## Limits
- The recovery demo runs in one browser tab. It shows the rules, not a distributed deployment.
- The scoper gives a starting point, not an estimate.
- A mail link needs a mail app, so there is also a button to copy the text.
