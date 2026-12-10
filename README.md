# rng — Random Website Generator (Vercel port)

Port of the `random-website-generator` space to its own Vercel project at
`https://rng.casuconsulto.click/`.

- Live (Vercel): https://rng-one.vercel.app/ (until the subdomain DNS lands)
- Repo: https://github.com/ozmos343/rng

## How it works

- Tool page: `index.html` + `assets/site.css` + `assets/app.js`. Same
  sections, wording, controls and defaults as the original (preview →
  Generator options → Drive it from the URL → Past generations).
- Generation is deterministic from seed + options, so no storage is needed:
  - `GET /api/generate?theme=&density=&text=&images=&chaos=` rolls a random
    31-bit seed, resolves any `random` fields, returns the site object
    (`slug`, `title`, `theme`, `density`, `textAmount`, `imageCount`,
    `chaos`, `seed`, `siteUrl`, `destroyUrl`, `createdAt`).
  - `GET /s/<slug>?seed=...&theme=...&density=...&text=...&images=...&chaos=...`
    (rewrite to `/api/site`) renders that site's full standalone HTML.
  - `siteUrl` is absolute under this domain; `destroyUrl` is
    `https://destroy.spritefusion.com/?from=badge&url=<url-encoded siteUrl>`.
  - Same seed + options always renders the same page (mulberry32), so the
    URL is shareable and Destroy Any Website can fetch it directly.
- Shared generator: `api/_gen.js` (underscore-prefixed, so Vercel does not
  treat it as a function). 5 themes, density scales sections 2/4/7, cards
  2/4/8, list items 3/6/12; text scales paragraphs 0.6x/1x/1.7x; exactly
  `imageCount` picsum images; chaos 0–10 decorations; geocities minimum
  chaos 4.
- Past generations live in the visitor's `localStorage` (limit 30, newest
  first) — Vercel has no shared store. This differs from the original
  space, whose history was server-side and shared.

## Known gaps vs the original

- The original space's 7 existing generated sites (blobs under its internal
  origin) could not be migrated: their blob URLs are not reachable from
  outside the space, so there was nothing to fetch. Past generations on the
  port starts empty and fills as sites are rolled.
- The generated-site copy is a re-implementation from the port inventory,
  not a byte copy of the original's content banks (the space's source files
  are not readable outside the artifact runtime). Behaviour, ranges,
  defaults, wording of the tool page, and the destroy-link format are
  preserved exactly.

## Deploy

From this dir:
`~/workspace/vercel-cli/node_modules/.bin/vercel deploy --prod --yes --scope ozmos`

Deploy set: `index.html`, `assets/`, `api/`, `vercel.json`, `og-image.png`,
`README.md`, `.vercel/` (linkage). `scripts/` is local-only, not deployed.

## DNS

Subdomain `rng.casuconsulto.click` — CNAME to the Vercel target
(`cname.vercel-dns.com`, like the other subdomains), then
`vercel certs issue rng.casuconsulto.click` if no cert exists.

## Verification

- `node scripts/test-gen.js` — local smoke test (determinism, exact image
  counts for every theme × density × 0/1/12 images, handler responses,
  absolute siteUrl + destroyUrl round-trip). All checks passed pre-deploy.
- After deploy: curl the live domain + `/og-image.png` (200, image/png,
  1200×630), generate a site live, open its absolute URL fresh, and follow
  the destroy link as far as Destroy Any Website allows.
