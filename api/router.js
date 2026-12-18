// /api/router — the single rng serverless function.
// consolidated dec 11, 2026 (oz directive): rng used to be 3 separate
// functions; vercel's hobby plan caps a project at 12, so the handlers now
// live in this dir as underscore-prefixed modules (vercel does not make
// functions out of _-prefixed files) and this router dispatches to them by
// the ?route= param that vercel.json rewrites add. every public url is
// unchanged, so clients need no changes.
//
// the requires below are STATIC on purpose: vercel's bundler only includes
// files it can see in literal require() calls. a dynamic
// require('./_' + name) passes local tests but ships a bundle without the
// handlers (the hub bouncer's first router deploy, dec 9, 2026). do not
// "simplify" this into a dynamic require.
'use strict';

const fs = require('fs');
const path = require('path');
const HANDLERS = {
  'direct': require('./_direct'),
  'generate': require('./_generate'),
  'site': require('./_site'),
};

/**
 * Dispatch one request to the handler named by ?route=.
 * Unknown or missing routes answer 404 json; handlers own their own
 * method/auth checks exactly as they did as standalone functions.
 */
module.exports = async (req, res) => {
  let route = req.query && typeof req.query.route === 'string'
    ? req.query.route : '';
  if (!route) {
    try {
      route = new URL(req.url || '/', 'http://localhost')
        .searchParams.get('route') || '';
    } catch (e) { route = ''; }
  }
  // driver service token (dec 18 2026): /srv/vercel-shim/rng,
  // reached as /api/.deploy-token (caddy @fn /api/*).
  let pathname = '';
  try { pathname = new URL(req.url || '/', 'http://localhost').pathname; } catch (e) {}
  if (route === '.deploy-token' || pathname.endsWith('/.deploy-token')) {
    try {
      const tok = fs.readFileSync(
        path.join(__dirname, '..', '.deploy-token'), 'utf8');
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).send(tok);
    } catch (e) {
      return res.status(404).json({ ok: false, error: 'no deploy token' });
    }
  }
  const handler = HANDLERS[route];
  if (!handler) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(404).json({ ok: false, error: 'unknown rng route' });
  }
  return handler(req, res);
};
