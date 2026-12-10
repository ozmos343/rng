// Local smoke test for the rng generator + api handlers. Not deployed.
'use strict';
const gen = require('../api/_gen');
const siteHandler = require('../api/site');
const generateHandler = require('../api/generate');

function mockRes() {
  return {
    headers: {}, body: '', statusCode: 0,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    send(b) { this.body = b; return this; },
    json(o) { this.body = JSON.stringify(o); return this; },
  };
}

let failures = 0;
function check(name, cond) {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}`);
  if (!cond) failures++;
}

// 1. determinism: same seed+opts => same html + title
const seed = 123456789;
const opts = gen.resolveOptions({ seed, theme: 'geocities', density: 'cluttered', textAmount: 'heavy', imageCount: 6, chaos: 9 });
const a = gen.generateSiteHtml(seed, opts);
const b = gen.generateSiteHtml(seed, opts);
check('deterministic html', a.html === b.html && a.title === b.title);
check('geocities chaos floor', opts.chaos >= 4);
check('title present', a.title.length > 3);
check('html has nav, form, footer', /<nav>/.test(a.html) && /<form/.test(a.html) && /<footer>/.test(a.html));
const imgs = (a.html.match(/<img /g) || []).length;
check(`exact image count (want 6, got ${imgs})`, imgs === 6);
check('picsum seed urls', /picsum\.photos\/seed\/123456789-1\//.test(a.html));

// 2. all themes x densities produce exact image counts
for (const theme of gen.THEMES) {
  for (const density of gen.DENSITIES) {
    for (const n of [0, 1, 12]) {
      const o = gen.resolveOptions({ seed: 42, theme, density, textAmount: 'medium', imageCount: n, chaos: 0 });
      const { html } = gen.generateSiteHtml(42, o);
      const c = (html.match(/<img /g) || []).length;
      check(`${theme}/${density}/images=${n} -> ${c}`, c === n);
      check(`${theme}/${density} has form+footer`, /<form/.test(html) && /<footer>/.test(html));
    }
  }
}

// 3. resolveOptions rolls randoms
const rolled = gen.resolveOptions({ seed: 7 });
check('random roll resolves all fields', gen.THEMES.includes(rolled.theme) && rolled.imageCount >= 0 && rolled.imageCount <= 12 && rolled.chaos >= 0 && rolled.chaos <= 10);
check('chaos words', gen.chaosWord(0) === 'zen garden' && gen.chaosWord(10) === 'MAXIMUM' && gen.chaosWord(5) === 'spicy');

// 4. /api/site renders html for a full param set
(async () => {
  const res = mockRes();
  await siteHandler({ query: { slug: 'velvet-otter-t8v13u', seed: '99', theme: 'store', density: 'balanced', text: 'light', images: '3', chaos: '2' }, headers: {} }, res);
  check('site handler 200 + html', res.statusCode === 200 && res.headers['Content-Type'].includes('text/html') && res.body.includes('<!doctype html>'));
  check('site handler exact images', (res.body.match(/<img /g) || []).length === 3);

  // 5. /api/generate returns absolute urls + destroy link
  const res2 = mockRes();
  await generateHandler({ query: { theme: 'retro', density: 'cluttered', text: 'heavy', images: '4', chaos: '8' }, headers: { host: 'rng.casuconsulto.click', 'x-forwarded-proto': 'https' } }, res2);
  const site = JSON.parse(res2.body);
  check('generate returns site object', !!site.slug && !!site.title && site.theme === 'retro');
  check('siteUrl absolute on rng domain', site.siteUrl.startsWith('https://rng.casuconsulto.click/s/'));
  check('destroyUrl embeds absolute siteUrl', site.destroyUrl === `https://destroy.spritefusion.com/?from=badge&url=${encodeURIComponent(site.siteUrl)}`);
  check('destroyUrl decodes back to siteUrl', decodeURIComponent(site.destroyUrl.split('url=')[1]) === site.siteUrl);
  check('siteUrl carries seed+options', site.siteUrl.includes(`seed=${site.seed}`) && site.siteUrl.includes('theme=retro'));

  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} FAILURES`);
  process.exit(failures === 0 ? 0 : 1);
})();
