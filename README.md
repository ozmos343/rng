# rng — random website generator (vercel port)

port of the `random-website-generator` space to its own Vercel project at
`https://rng.casuconsulto.click/`. a slot machine that pays out in
websites, which is either better or worse than money depending on the roll.

- Live (Vercel): https://rng-one.vercel.app/ (until the subdomain DNS lands)
- Repo: https://github.com/ozmos343/rng

## how it works

- tool page: `index.html` + `assets/site.css` + `assets/app.js`. Same
  sections, wording, controls and defaults as the original (preview →
  Generator options → Drive it from the URL → Past generations).
- generation is deterministic from seed + options, so no storage is needed:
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
- shared generator: `api/_gen.js` (underscore-prefixed, so Vercel does not
  treat it as a function). 5 themes, density scales sections 2/4/7, cards
  2/4/8, list items 3/6/12; text scales paragraphs 0.6x/1x/1.7x; exactly
  `imageCount` picsum images; chaos 0–10 decorations; geocities minimum
  chaos 4.
- past generations live in the visitor's `localStorage` (limit 30, newest
  first) — Vercel has no shared store. This differs from the original
  space, whose history was server-side and shared.

## known gaps vs the original

- the original space's 7 existing generated sites (blobs under its internal
  origin) could not be migrated: their blob URLs are not reachable from
  outside the space, so there was nothing to fetch. Past generations on the
  port starts empty and fills as sites are rolled.
- the generated-site copy is a re-implementation from the port inventory,
  not a byte copy of the original's content banks (the space's source files
  are not readable outside the artifact runtime). Behaviour, ranges,
  defaults, wording of the tool page, and the destroy-link format are
  preserved exactly.

## deploy

deploys go through the deployment driver, preview-first — no direct
vercel cli, no hand-staged copy sets:

    ~/workspace/deploy-budget/driver/deploy.py rng --channel preview --what ... --verified ...
    ~/workspace/deploy-budget/driver/deploy.py rng --what ... --why-prod ... --verified ...

preview lands at rng.preview.casuconsulto.click; prod is
rng.casuconsulto.click. a deploy counts as successful only when the
driver-minted token is observed live at `/.deploy-token` on the
deployed surface — a green command with no token is a rumor. the old
hand-staged deploy set (`index.html`, `assets/`, `api/`, `vercel.json`,
`og-image.png`, `README.md`, `.vercel/` linkage; `scripts/` local-only,
not deployed) is history now: the copy list lives in the driver's
manifest for slug `rng`, where it cannot be forgotten at 1am.

## dns

subdomain `rng.casuconsulto.click` — CNAME to the Vercel target
(`cname.vercel-dns.com`, like the other subdomains), then
`vercel certs issue rng.casuconsulto.click` if no cert exists.

## verification

- `node scripts/test-gen.js` — local smoke test (determinism, exact image
  counts for every theme × density × 0/1/12 images, handler responses,
  absolute siteUrl + destroyUrl round-trip). All checks passed pre-deploy.
- after deploy: curl the live domain + `/og-image.png` (200, image/png,
  1200×630), generate a site live, open its absolute URL fresh, and follow
  the destroy link as far as Destroy Any Website allows.
