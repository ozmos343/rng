// /api/generate — mirrors the original space's generateSite action.
// consolidated dec 11, 2026: underscore module dispatched by router.js;
// the public url is unchanged (vercel.json rewrite).
// GET ?theme=&density=&text=&images=&chaos= (each may be "random" or omitted).
// Rolls a random 31-bit seed, resolves any "random" fields, and returns the
// site object with an absolute siteUrl under this domain plus the
// Destroy Any Website link carrying that absolute URL, url-encoded.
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
  const seed = Math.floor(Math.random() * 2147483647);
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
  const { title } = gen.generateSiteHtml(seed, opts);
  const siteUrl = siteUrlFor(req, slug, seed, opts);
  const destroyUrl = `https://destroy.spritefusion.com/?from=badge&url=${encodeURIComponent(siteUrl)}`;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    slug, title,
    theme: opts.theme,
    density: opts.density,
    textAmount: opts.textAmount,
    imageCount: opts.imageCount,
    chaos: opts.chaos,
    seed,
    siteUrl,
    destroyUrl,
    createdAt: new Date().toISOString(),
  });
};
