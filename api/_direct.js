// /api/direct — the direct-redirect entry point.
// consolidated dec 11, 2026: underscore module dispatched by router.js;
// the public url is unchanged (vercel.json rewrite).
// GET /?direct=1&theme=&density=&text=&images=&chaos=&seed=
// Rolls a site exactly like /api/generate (random 31-bit seed unless a valid
// seed is supplied, "random"/missing fields rolled server-side) and answers
// with a real server-side 302 redirect to the generated site's absolute URL.
// This is a server redirect, not a client-side one, so Destroy Any Website
// — which fetches the pasted URL itself — follows it to the generated site.
// Without ?direct=1 this handler never runs: the tool page serves as usual.
'use strict';
const gen = require('./_gen');

function parseIntParam(v) {
  if (v === undefined || v === null || v === '' || v === 'random') return undefined;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : undefined;
}

function siteUrlFor(req, slug, seed, opts) {
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const origin = `${proto}://${host}`;
  const params = new URLSearchParams({
    seed: String(seed),
    theme: opts.theme,
    density: opts.density,
    text: opts.textAmount,
    images: String(opts.imageCount),
    chaos: String(opts.chaos),
  });
  return `${origin}/s/${slug}?${params.toString()}`;
}

module.exports = async (req, res) => {
  const q = req.query || {};
  let seed = parseIntParam(q.seed);
  if (seed === undefined || seed < 0 || seed >= 2147483647) {
    seed = Math.floor(Math.random() * 2147483647);
  }
  const rng = gen.mulberry32(seed);
  const opts = gen.resolveOptions({
    seed,
    theme: q.theme === 'random' || !q.theme ? undefined : q.theme,
    density: q.density === 'random' || !q.density ? undefined : q.density,
    textAmount: q.text === 'random' || !q.text ? undefined : q.text,
    imageCount: parseIntParam(q.images),
    chaos: parseIntParam(q.chaos),
  });
  const slug = gen.makeSlug(rng);
  const siteUrl = siteUrlFor(req, slug, seed, opts);
  res.setHeader('Location', siteUrl);
  res.setHeader('Cache-Control', 'no-store');
  res.status(302).send('');
};
