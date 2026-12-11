// /api/site — renders one generated website as a real public HTML document.
// consolidated dec 11, 2026: underscore module dispatched by router.js;
// the public url is unchanged (vercel.json rewrite).
// Deterministic: same seed + options = same page, so the URL is shareable
// and Destroy Any Website can fetch it directly. No storage involved.
'use strict';
const gen = require('./_gen');

function parseIntParam(v, fallback) {
  if (v === undefined || v === null || v === '') return fallback;
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
}

module.exports = async (req, res) => {
  const q = req.query || {};
  const slug = typeof q.slug === 'string' ? q.slug : 'site';
  let seed = parseIntParam(q.seed, null);
  if (seed === null || !Number.isFinite(seed)) seed = gen.hashStr(slug) % 2147483647;

  const input = {
    seed,
    theme: typeof q.theme === 'string' ? q.theme : undefined,
    density: typeof q.density === 'string' ? q.density : undefined,
    textAmount: typeof q.text === 'string' ? q.text : undefined,
    imageCount: parseIntParam(q.images, undefined),
    chaos: parseIntParam(q.chaos, undefined),
  };
  // Only resolve "random" fields when the param was actually given as random
  // or missing: resolveOptions rolls anything not in the valid lists.
  const opts = gen.resolveOptions({
    seed,
    theme: input.theme,
    density: input.density,
    textAmount: input.textAmount,
    imageCount: input.imageCount,
    chaos: input.chaos,
  });
  const { html } = gen.generateSiteHtml(seed, opts);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  res.status(200).send(html);
};
