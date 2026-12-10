// rng tool page logic. Mirrors the original space's behaviour:
// - controls: theme select; density/text segmented; images + chaos sliders
//   with Random toggles; all default to Random.
// - on load, parses ?theme=&density=&text=&images=&chaos= and auto-generates
//   (no params = fully random). Images capped 12, chaos capped 10,
//   invalid values stay random.
// - the live query string for the current settings is shown; images/chaos
//   appear only when pinned.
// - Past generations live in localStorage (limit 30, newest first), each
//   with Preview / Open / Destroy. A site is recorded the moment it is
//   displayed (setCurrent), so a roll is never lost if the async
//   generate() continuation is interrupted — the load-time auto-roll
//   counts exactly like a manual regenerate.
'use strict';

const $ = (s) => document.querySelector(s);
const THEMES = ['random', 'retro', 'corporate', 'blog', 'store', 'geocities'];
const DENSITIES = ['random', 'sparse', 'balanced', 'cluttered'];
const TEXTS = ['random', 'light', 'medium', 'heavy'];
const THEME_LABELS = {
  retro: 'Retro 90s', corporate: 'Corporate', blog: 'Blog',
  store: 'Store', geocities: 'Chaotic Geocities',
};
const HISTORY_KEY = 'rwg-history-v1';
const HISTORY_LIMIT = 30;
// Preview scale-to-fit: the iframe lays out at this fixed width and is
// scaled down to the frame width so the whole generated page is visible.
const PREVIEW_LAYOUT_WIDTH = 900;
const PREVIEW_LAYOUT_HEIGHT = 620;

const settings = { theme: 'random', density: 'random', text: 'random', images: 'random', chaos: 'random' };
let current = null;
let generating = false;

function chaosWord(n) {
  if (n <= 0) return 'zen garden';
  if (n <= 3) return 'lightly weird';
  if (n <= 6) return 'spicy';
  if (n <= 9) return 'unhinged';
  return 'MAXIMUM';
}

function queryStringFor(s) {
  let q = `?theme=${s.theme}&density=${s.density}&text=${s.text}`;
  if (s.images !== 'random') q += `&images=${s.images}`;
  if (s.chaos !== 'random') q += `&chaos=${s.chaos}`;
  return q;
}

function updateQueryDisplay() {
  const q = queryStringFor(settings);
  $('#query-string').textContent = q;
  try { history.replaceState(null, '', q); } catch (e) { /* file:// or odd host */ }
}

function setSeg(group, value) {
  document.querySelectorAll(`[data-seg="${group}"]`).forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.value === value));
  });
}

function syncControls() {
  $('#theme').value = settings.theme;
  setSeg('density', settings.density);
  setSeg('text', settings.text);
  syncSlider('images', 12, (v) => `${v} image${v === 1 ? '' : 's'}`);
  syncSlider('chaos', 10, (v) => `${v}/10 — ${chaosWord(v)}`);
  updateQueryDisplay();
}

function syncSlider(name, max, fmt) {
  const slider = $(`#${name}-slider`);
  const toggle = $(`#${name}-random`);
  const readout = $(`#${name}-readout`);
  const pinned = settings[name] !== 'random';
  toggle.setAttribute('aria-pressed', String(!pinned));
  slider.disabled = !pinned;
  if (pinned) { slider.value = settings[name]; readout.textContent = fmt(settings[name]); }
  else { slider.value = max; readout.textContent = 'random'; }
}

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]'); } catch (e) { return []; }
}
function saveHistory(list) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_LIMIT))); } catch (e) { /* storage unavailable */ }
}

function metaLine(site) {
  const date = new Date(site.createdAt).toLocaleString();
  return `${THEME_LABELS[site.theme] || site.theme} · ${site.density} · ${site.imageCount} images · chaos ${site.chaos}/10 · ${date}`;
}

function renderHistory() {
  const list = loadHistory();
  const box = $('#history-list');
  if (!list.length) { box.innerHTML = '<p class="muted">Nothing rolled yet.</p>'; return; }
  box.innerHTML = '';
  list.forEach((site) => {
    const item = document.createElement('div');
    item.className = 'history-item';
    const title = document.createElement('div');
    title.className = 'title';
    title.textContent = site.title;
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = metaLine(site);
    const row = document.createElement('div');
    row.className = 'row';
    const preview = document.createElement('button');
    preview.type = 'button';
    preview.className = 'btn-ghost';
    preview.textContent = 'Preview';
    preview.addEventListener('click', () => setCurrent(site, { record: false }));
    const open = document.createElement('a');
    open.className = 'btn btn-ghost';
    open.href = site.siteUrl;
    open.target = '_blank';
    open.rel = 'noopener';
    open.textContent = 'Open';
    const destroy = document.createElement('a');
    destroy.className = 'btn destroy';
    destroy.href = site.destroyUrl;
    destroy.target = '_blank';
    destroy.rel = 'noopener';
    destroy.textContent = 'Destroy';
    row.append(preview, open, destroy);
    item.append(title, meta, row);
    box.append(item);
  });
}

function recordInHistory(site) {
  const list = loadHistory().filter((s) => s.slug !== site.slug);
  list.unshift(site);
  saveHistory(list);
  renderHistory();
}

function setCurrent(site, { record = true } = {}) {
  current = site;
  if (record) recordInHistory(site);
  $('#preview-empty').style.display = 'none';
  const frame = $('#preview-frame');
  frame.style.display = 'block';
  frame.src = site.siteUrl;
  fitPreview();
  const urlLink = $('#site-url');
  urlLink.href = site.siteUrl;
  urlLink.textContent = site.siteUrl;
  $('#site-title').textContent = site.title;
  $('#site-chips').innerHTML = '';
  const chips = [
    THEME_LABELS[site.theme] || site.theme,
    site.density,
    `${site.textAmount} text`,
    `${site.imageCount} images`,
    `chaos ${site.chaos}/10`,
  ];
  chips.forEach((c) => {
    const span = document.createElement('span');
    span.className = 'chip';
    span.textContent = c;
    $('#site-chips').append(span);
  });
  $('#site-rolled').textContent = `rolled ${new Date(site.createdAt).toLocaleString()}`;
  $('#destroy-btn').href = site.destroyUrl;
  $('#generate-btn').textContent = '↻ REGENERATE — ROLL A NEW ONE';
}

function fitPreview() {
  const scaler = $('#preview-scaler');
  const frame = $('#preview-frame');
  if (!scaler || !frame) return;
  if (frame.style.display === 'none') { scaler.style.height = ''; return; }
  const scale = Math.min(1, scaler.clientWidth / PREVIEW_LAYOUT_WIDTH);
  frame.style.transform = `scale(${scale})`;
  scaler.style.height = `${Math.round(PREVIEW_LAYOUT_HEIGHT * scale)}px`;
}

async function generate() {
  if (generating) return;
  generating = true;
  const btn = $('#generate-btn');
  btn.disabled = true;
  btn.textContent = 'GENERATING…';
  $('#generate-error').hidden = true;
  $('#preview-empty').style.display = 'flex';
  $('#preview-empty').textContent = 'Rolling your first site…';
  try {
    const params = new URLSearchParams({
      theme: settings.theme,
      density: settings.density,
      text: settings.text,
      images: settings.images === 'random' ? 'random' : String(settings.images),
      chaos: settings.chaos === 'random' ? 'random' : String(settings.chaos),
    });
    const res = await fetch(`/api/generate?${params.toString()}`);
    if (!res.ok) throw new Error(`generate failed (${res.status})`);
    const site = await res.json();
    setCurrent(site);
  } catch (err) {
    const box = $('#generate-error');
    box.textContent = 'Something went wrong rolling that site — try again.';
    box.hidden = false;
    $('#preview-empty').textContent = 'No site yet — hit Generate.';
  } finally {
    generating = false;
    btn.disabled = false;
    btn.textContent = current ? '↻ REGENERATE — ROLL A NEW ONE' : 'GENERATE A WEBSITE';
  }
}

function copyText(text, btn, doneLabel) {
  const done = () => {
    const orig = btn.textContent;
    btn.textContent = doneLabel;
    setTimeout(() => { btn.textContent = orig; }, 2000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
  } else fallbackCopy(text, done);
}
function fallbackCopy(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (e) { /* ignore */ }
  ta.remove();
  done();
}

function parseInitialSettings() {
  const q = new URLSearchParams(location.search);
  if (THEMES.includes(q.get('theme'))) settings.theme = q.get('theme');
  if (DENSITIES.includes(q.get('density'))) settings.density = q.get('density');
  if (TEXTS.includes(q.get('text'))) settings.text = q.get('text');
  const images = parseInt(q.get('images') || '', 10);
  if (Number.isFinite(images)) settings.images = Math.max(0, Math.min(12, images));
  const chaos = parseInt(q.get('chaos') || '', 10);
  if (Number.isFinite(chaos)) settings.chaos = Math.max(0, Math.min(10, chaos));
}

function init() {
  parseInitialSettings();
  $('#theme').addEventListener('change', (e) => { settings.theme = e.target.value; updateQueryDisplay(); });
  document.querySelectorAll('[data-seg="density"]').forEach((b) => b.addEventListener('click', () => {
    settings.density = b.dataset.value; setSeg('density', settings.density); updateQueryDisplay();
  }));
  document.querySelectorAll('[data-seg="text"]').forEach((b) => b.addEventListener('click', () => {
    settings.text = b.dataset.value; setSeg('text', settings.text); updateQueryDisplay();
  }));
  $('#images-random').addEventListener('click', () => {
    settings.images = settings.images === 'random' ? 6 : 'random';
    syncSlider('images', 12, (v) => `${v} image${v === 1 ? '' : 's'}`);
    updateQueryDisplay();
  });
  $('#images-slider').addEventListener('input', (e) => {
    settings.images = parseInt(e.target.value, 10);
    syncSlider('images', 12, (v) => `${v} image${v === 1 ? '' : 's'}`);
    updateQueryDisplay();
  });
  $('#chaos-random').addEventListener('click', () => {
    settings.chaos = settings.chaos === 'random' ? 5 : 'random';
    syncSlider('chaos', 10, (v) => `${v}/10 — ${chaosWord(v)}`);
    updateQueryDisplay();
  });
  $('#chaos-slider').addEventListener('input', (e) => {
    settings.chaos = parseInt(e.target.value, 10);
    syncSlider('chaos', 10, (v) => `${v}/10 — ${chaosWord(v)}`);
    updateQueryDisplay();
  });
  $('#generate-btn').addEventListener('click', generate);
  $('#copy-url-btn').addEventListener('click', () => {
    if (current) copyText(current.siteUrl, $('#copy-url-btn'), 'Copied!');
  });
  $('#copy-query-btn').addEventListener('click', () => {
    copyText(location.origin + location.pathname + queryStringFor(settings), $('#copy-query-btn'), 'Copied!');
  });
  syncControls();
  renderHistory();
  window.addEventListener('resize', fitPreview);
  fitPreview();
  // If there is history and no current site, the newest one previews while the roll runs.
  // It is already recorded, so restore it without re-recording.
  const hist = loadHistory();
  if (hist.length) setCurrent(hist[0], { record: false });
  generate();
}

document.addEventListener('DOMContentLoaded', init);
