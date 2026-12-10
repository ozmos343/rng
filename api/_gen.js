// _gen.js — deterministic seeded generator for the rng port.
// Same behaviour contract as the original space's generator:
//  - 5 themes (retro, corporate, blog, store, geocities)
//  - density scales sections (sparse 2 / balanced 4 / cluttered 7),
//    cards (2/4/8) and list items (3/6/12)
//  - text scales paragraphs (light 0.6x / medium 1x / heavy 1.7x)
//  - exactly imageCount <img> tags, picsum seed URLs
//  - chaos adds tilt/wobble/rainbow/blink/badge/marquee/spin, scaled 0-10
//  - geocities has a minimum effective chaos of 4
//  - pure function of (seed, resolved options): same input, same HTML.
'use strict';

const THEMES = ['retro', 'corporate', 'blog', 'store', 'geocities'];
const DENSITIES = ['sparse', 'balanced', 'cluttered'];
const TEXTS = ['light', 'medium', 'heavy'];

const THEME_LABELS = {
  retro: 'Retro 90s',
  corporate: 'Corporate',
  blog: 'Blog',
  store: 'Store',
  geocities: 'Chaotic Geocities',
};

const SECTIONS_FOR = { sparse: 2, balanced: 4, cluttered: 7 };
const CARDS_FOR = { sparse: 2, balanced: 4, cluttered: 8 };
const ITEMS_FOR = { sparse: 3, balanced: 6, cluttered: 12 };
const TEXT_MULT = { light: 0.6, medium: 1, heavy: 1.7 };

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function chaosWord(n) {
  if (n <= 0) return 'zen garden';
  if (n <= 3) return 'lightly weird';
  if (n <= 6) return 'spicy';
  if (n <= 9) return 'unhinged';
  return 'MAXIMUM';
}

const SLUG_ADJ = ['velvet', 'meadow', 'turbo', 'sleepy', 'radical', 'cosmic', 'neon', 'rusty', 'gigantic', 'silent', 'electric', 'funky', 'dizzy', 'pixel', 'solar', 'lunar', 'paper', 'brass', 'copper', 'midnight'];
const SLUG_NOUN = ['otter', 'circuit', 'badger', 'waffle', 'rocket', 'pickle', 'donut', 'zebra', 'vortex', 'noodle', 'taco', 'wizard', 'pirate', 'robot', 'banana', 'comet', 'lantern', 'fox', 'garden', 'signal'];

function makeSlug(rng) {
  const a = SLUG_ADJ[Math.floor(rng() * SLUG_ADJ.length)];
  const b = SLUG_NOUN[Math.floor(rng() * SLUG_NOUN.length)];
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let tail = '';
  for (let i = 0; i < 6; i++) tail += chars[Math.floor(rng() * chars.length)];
  return `${a}-${b}-${tail}`;
}

// ---------- content banks ----------

const GENERIC_SENTENCES = [
  'Welcome to the page. You found it, and now it is yours to look at for as long as you like.',
  'Everything here was put together with care, enthusiasm, and a truly unreasonable amount of free time.',
  'If you have questions, the answers are probably somewhere on this page. Probably.',
  'This site has been online since forever, or at least since last Tuesday, depending on who you ask.',
  'Take your time, click around, and enjoy the view. There is more here than meets the eye.',
  'Some pages are built to impress. This one was built to exist, loudly, and on its own terms.',
  'The content below is exactly as important as it looks, which is to say: very, in places.',
  'We update this page whenever we remember to, which is more often than you might think.',
  'Nothing here will hurt you. Most of it will not even confuse you. The rest is a surprise.',
  'You are visitor number something-or-other. Congratulations. There is no prize, only this page.',
  'Read on, scroll down, and see what the internet used to feel like, and in some corners still does.',
  'This paragraph exists because every good page needs at least one paragraph that says almost nothing.',
];

const THEME_SENTENCES = {
  retro: [
    'Best viewed in Netscape Navigator at 800 by 600, with the modem singing its little song.',
    'This page was hand-crafted in Notepad, one angle bracket at a time, and it shows.',
    'Sign the guestbook before you leave. It is the law of this homepage.',
    'The visitor counter below has been counting since 1997 and has never once been reset.',
    'Under construction forever. A page is never finished, only abandoned, and this one refuses to be abandoned.',
  ],
  corporate: [
    'We leverage best-in-class synergies to deliver best-in-class outcomes for best-in-class stakeholders.',
    'Our mission is simple: to move the needle, circle back, and touch base — repeatedly, and with feeling.',
    'Trusted by teams everywhere to streamline workflows and unlock value at scale.',
    'Schedule a consultation today and discover what a paradigm shift feels like from the inside.',
    'Our solutions are end-to-end, future-proof, and fully aligned with your strategic objectives.',
  ],
  blog: [
    'I have been thinking about this for weeks, and the only honest thing to do is write it all down here.',
    'Some posts are short. This one is not short. Pour something warm and settle in.',
    'The comments section is closed, but the ideas are open, and the archives go back further than I remember.',
    'Every week I sit down to write about the small things, and the small things keep getting bigger.',
    'If you only read one post this month, make it the one about the thing. You know the one.',
  ],
  store: [
    'Free shipping on orders over fifty dollars, and free smiles on every order, no minimum required.',
    'Every product is hand-picked, shelf-tested, and guaranteed to be exactly what the picture shows.',
    'Sale ends soon. It has ended soon for three years now, but this time we really mean it.',
    'Customers love us, the neighbours love us, and the delivery driver waves every single time.',
    'New stock arrives weekly. Old stock leaves eventually. The middle stock is where the bargains live.',
  ],
  geocities: [
    'WELCOME TO MY PAGE!!! YOU ARE THE BEST VISITOR EVER!!!',
    'This site is under construction and it will be under construction FOREVER because construction never stops.',
    'Sign the guestbook OR ELSE. The guestbook is watching. The guestbook remembers.',
    'If the music does not autoplay, your browser is broken and you should feel bad about it.',
    'I made this page with my own two hands and one borrowed computer and zero regrets.',
  ],
};

const HEADINGS = {
  retro: ['About This Page', 'My Favourite Things', 'Links, Links, Links', 'The Guestbook', 'Stuff I Like', 'Cool Pages', 'News & Updates'],
  corporate: ['Our Solutions', 'Why Choose Us', 'What We Do', 'Client Success', 'Our Approach', 'Services', 'Get Started'],
  blog: ['Latest Posts', 'From The Archive', 'Thoughts & Notes', 'Essays', 'Field Notes', 'Reading List', 'Most Popular'],
  store: ['Featured Products', 'This Week Only', 'Customer Favourites', 'New Arrivals', 'Bestsellers', 'Clearance Corner', 'Staff Picks'],
  geocities: ['MY STUFF!!!', 'COOL LINKS', 'MY DIARY', 'PICTURES OF MY CAT', 'RANDOM THOUGHTS', 'AWARDS I WON', 'MY TOP 8'],
};

const NAV = {
  retro: ['Home', 'About Me', 'My Pics', 'Guestbook', 'Links'],
  corporate: ['Home', 'Solutions', 'About', 'Case Studies', 'Contact'],
  blog: ['Home', 'Archive', 'About', 'Subscribe', 'Contact'],
  store: ['Home', 'Shop', 'Sale', 'About', 'Cart'],
  geocities: ['HOME', 'MY PAGE', 'GUESTBOOK', 'LINKS', 'COOL STUFF'],
};

const CARD_TITLES = {
  retro: ['My MIDI Collection', 'Animated GIFs', 'Webrings', 'The Hit Counter', 'My Favourite Bands', 'Cool Fonts', 'Shrine Page', 'Fan Fiction'],
  corporate: ['Cloud Solutions', 'Data Analytics', 'Managed Services', 'Security Suite', 'Consulting', 'Integration', 'Support Plans', 'Training'],
  blog: ['On Slow Mornings', 'A Defence of Boring Hobbies', 'Notes on the Rain', 'The Long Way Home', 'What I Learned This Year', 'In Praise of Paper', 'The Quiet Internet', 'Second Helpings'],
  store: ['Deluxe Widget', 'Super Gadget Pro', 'The Everyday Thing', 'Premium Doohickey', 'Classic Whatsit', 'Mega Gizmo', 'Handy Contraption', 'Deluxe Thingamajig'],
  geocities: ['MY CAT', 'MY BAND', 'MY CAR', 'MY ROOM', 'MY POEMS', 'MY DRAWINGS', 'MY HEROES', 'MY DREAMS'],
};

const LIST_ITEMS = {
  retro: ['Cool Site of the Day', 'My Geocities Neighbours', 'The MIDI Archive', 'A Page About Nothing', 'The Under Construction Club', 'My Top 10 Songs', 'The Guestbook Hall of Fame', 'Weird Links', 'The Counter Page', 'Old Homepages', 'The Webring Directory', 'My Diary (Public)'],
  corporate: ['Q3 Results Brief', 'New Partnership Announced', 'White Paper: The Future of Work', 'Case Study: Retail', 'Webinar Replay', 'Industry Report 2026', 'Leadership Notes', 'Product Update', 'Hiring: Three Roles', 'Press Release', 'Analyst Coverage', 'Customer Story'],
  blog: ['Morning Pages', 'The Archive Dive', 'A Small History of Rain', 'On Walking', 'Books I Keep Re-Reading', 'The Sunday Post', 'Letters Unsent', 'Field Notes #12', 'What the Cat Did', 'A Recipe for Soup', 'On Leaving Comments', 'The Quiet Season'],
  store: ['Buy One Get One', 'Free Gift With Purchase', 'Members-Only Price', 'Clearance: 70% Off', 'Bundle & Save', 'New Season Drop', 'Price Drop Alert', 'Limited Edition', 'Back In Stock', 'Staff Favourite', 'Last Chance', 'Weekend Deal'],
  geocities: ['MY FRIENDS PAGE', 'COOL BANDS', 'MY POETRY', 'FUNNY PICTURES', 'MY FAVOURITE SHOWS', 'SECRET PAGE', 'MY PETS', 'MY SCHOOL', 'MY HOBBIES', 'MY DREAMS', 'MY HEROES', 'MY TOP 8 FRIENDS'],
};

const PRODUCTS = [
  ['Deluxe Widget', 24.99], ['Super Gadget Pro', 49.95], ['The Everyday Thing', 12.5],
  ['Premium Doohickey', 34.0], ['Classic Whatsit', 19.99], ['Mega Gizmo', 59.95],
  ['Handy Contraption', 27.5], ['Deluxe Thingamajig', 44.44], ['Pocket Wonder', 9.99],
  ['Turbo Thing', 39.95], ['The Reliable One', 15.0], ['Fancy Gadget XL', 79.99],
];

const POST_TITLES = [
  'On Slow Mornings', 'A Defence of Boring Hobbies', 'Notes on the Rain',
  'The Long Way Home', 'What I Learned This Year', 'In Praise of Paper',
  'The Quiet Internet', 'Second Helpings', 'A Small History of Rain',
  'On Walking', 'Books I Keep Re-Reading', 'The Sunday Post',
];

const TITLE_A = {
  retro: ['Sleepy', 'Radical', 'Cosmic', 'Neon', 'Turbo', 'Funky', 'Dizzy', 'Pixel'],
  corporate: ['Apex', 'Vertex', 'Nimbus', 'Quantum', 'Sterling', 'Beacon', 'Summit', 'Harbor'],
  blog: ['Wandering', 'Quiet', 'Brass', 'Copper', 'Velvet', 'Midnight', 'Slow', 'Brass'],
  store: ['Sunny', 'Golden', 'Happy', 'Lucky', 'Super', 'Mega', 'Bright', 'Prime'],
  geocities: ['Paper', 'Turbo', 'Cosmic', 'Neon', 'Dizzy', 'Funky', 'Radical', 'Sleepy'],
};
const TITLE_B = {
  retro: ['Circuit', 'Otter', 'Badger', 'Waffle', 'Rocket', 'Comet'],
  corporate: ['Dynamics', 'Labs', 'Group', 'Partners', 'Works', 'Systems'],
  blog: ['Otter', 'Lantern', 'Fox', 'Garden', 'Signal', 'Harbor'],
  store: ['Deals', 'Goods', 'Outlet', 'Bazaar', 'Emporium', 'Shop'],
  geocities: ['Otter', 'Wizard', 'Rocket', 'Pickle', 'Donut', 'Zebra'],
};

function titleFor(theme, rng) {
  const a = TITLE_A[theme][Math.floor(rng() * TITLE_A[theme].length)];
  const b = TITLE_B[theme][Math.floor(rng() * TITLE_B[theme].length)];
  switch (theme) {
    case 'retro': return `xX_${a}${b}_Xx's Homepage`;
    case 'corporate': return `${a} ${b} Solutions`;
    case 'blog': return `The ${a} ${b} Journal`;
    case 'store': return `${a} ${b} Mart`;
    case 'geocities': return rng() < 0.5 ? `xX_${a}_${b}_Xx's Homepage` : `${a} ${b} Zone`;
    default: return `${a} ${b}`;
  }
}

function resolveOptions(input) {
  const rng = mulberry32((input.seed >>> 0) || 1);
  const theme = THEMES.includes(input.theme) ? input.theme : THEMES[Math.floor(rng() * THEMES.length)];
  const density = DENSITIES.includes(input.density) ? input.density : DENSITIES[Math.floor(rng() * DENSITIES.length)];
  const textAmount = TEXTS.includes(input.textAmount) ? input.textAmount : TEXTS[Math.floor(rng() * TEXTS.length)];
  const imageCount = Number.isInteger(input.imageCount) && input.imageCount >= 0 && input.imageCount <= 12
    ? input.imageCount : Math.floor(rng() * 13);
  let chaos = Number.isInteger(input.chaos) && input.chaos >= 0 && input.chaos <= 10
    ? input.chaos : Math.floor(rng() * 11);
  if (theme === 'geocities') chaos = Math.max(chaos, 4);
  return { theme, density, textAmount, imageCount, chaos };
}

// ---------- html generation ----------

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function generateSiteHtml(seed, opts) {
  const rng = mulberry32(seed >>> 0);
  const { theme, density, textAmount, imageCount, chaos } = opts;
  const title = titleFor(theme, rng);
  const effChaos = theme === 'geocities' ? Math.max(chaos, 4) : chaos;
  const p = effChaos / 10; // chaos probability scale
  const nSections = SECTIONS_FOR[density];
  const nCards = CARDS_FOR[density];
  const nItems = ITEMS_FOR[density];
  const textMult = TEXT_MULT[textAmount];

  let imgLeft = imageCount;
  let imgIdx = 0;
  const img = (w, h) => {
    if (imgLeft <= 0) return '';
    imgLeft--; imgIdx++;
    return `<img src="https://picsum.photos/seed/${seed}-${imgIdx}/${w}/${h}" alt="Photo ${imgIdx}" loading="lazy">`;
  };
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const para = () => {
    const bank = rng() < 0.5 ? GENERIC_SENTENCES : THEME_SENTENCES[theme];
    return pick(bank);
  };
  const paras = (base) => {
    const n = Math.max(1, Math.round(base * textMult));
    let out = '';
    for (let i = 0; i < n; i++) out += `<p>${esc(para())}</p>`;
    return out;
  };
  const tilt = () => (rng() < p * 0.6 ? ` style="transform:rotate(${(rng() * 6 - 3).toFixed(1)}deg)"` : '');
  const rainbow = () => (rng() < p * 0.45 ? ' class="rainbow"' : '');
  const badge = () => {
    if (effChaos < 5) return '';
    const words = ['NEW!', 'COOL!', 'WOW!', 'UNDER CONSTRUCTION', 'BEST PAGE'];
    return `<span class="spin-badge">${pick(words)}</span>`;
  };
  const marquee = () => {
    if (effChaos < 7) return '';
    return `<marquee>${esc(pick(GENERIC_SENTENCES))} +++ ${esc(pick(THEME_SENTENCES[theme]))} +++</marquee>`;
  };

  const navItems = NAV[theme].map((n) => `<a href="#" onclick="return false">${esc(n)}</a>`).join(' | ');
  const headings = shuffle(HEADINGS[theme]);
  const cards = shuffle(CARD_TITLES[theme]).slice(0, nCards);
  const items = shuffle(LIST_ITEMS[theme]).slice(0, nItems);
  const products = shuffle(PRODUCTS).slice(0, nCards);
  const posts = shuffle(POST_TITLES).slice(0, nCards);
  const visitor = 1000 + Math.floor(rng() * 900000);

  let sections = '';
  for (let s = 0; s < nSections; s++) {
    const h = headings[s % headings.length];
    let body = '';
    if (theme === 'store') {
      body += '<div class="grid">';
      products.forEach(([name, price], i) => {
        const stars = '★'.repeat(3 + Math.floor(rng() * 3)) + '☆'.repeat(5 - (3 + Math.floor(rng() * 3)));
        body += `<div class="card"${tilt()}><h3>${esc(name)}</h3>${img(400, 300)}<p class="price">$${price.toFixed(2)}</p><p>${stars}</p><button type="button" onclick="return false">Add to cart</button></div>`;
      });
      body += '</div>';
    } else if (theme === 'blog') {
      body += '<div class="posts">';
      posts.forEach((t, i) => {
        body += `<article class="card"${tilt()}><h3>${esc(t)}</h3>${img(640, 360)}${paras(1)}</article>`;
      });
      body += '</div>';
    } else {
      body += '<div class="grid">';
      cards.forEach((c) => {
        body += `<div class="card"${tilt()}><h3>${esc(c)}</h3>${img(400, 300)}${paras(1)}</div>`;
      });
      body += '</div>';
      body += '<ul>' + items.map((it) => `<li>${esc(it)}</li>`).join('') + '</ul>';
    }
    body += paras(2);
    if (imgLeft > 0 && s % 2 === 0) body += img(640, 400);
    sections += `<section${tilt()}><h2${rainbow()}>${esc(h)} ${badge()}</h2>${body}</section>`;
    if (s === 0) sections += marquee();
  }

  // theme-specific hero + form + footer bits
  let hero = '';
  let form = '';
  let footer = '';
  if (theme === 'retro') {
    hero = `<div class="hero"><h1>${esc(title)}</h1><p>Welcome to my little corner of the World Wide Web!</p><p class="counter">You are visitor number <b>${visitor.toLocaleString('en-US')}</b></p></div>`;
    form = `<section><h2>Sign My Guestbook</h2><form onsubmit="return false"><label>Name <input type="text"></label><label>Message <textarea rows="3"></textarea></label><button type="submit">Sign it!</button></form></section>`;
    footer = `<footer><p>© 1997–2026 ${esc(title)} — Best viewed in Netscape Navigator at 800×600. <a href="#" onclick="return false">Back to top</a></p></footer>`;
  } else if (theme === 'corporate') {
    const stat = () => (100 + Math.floor(rng() * 900)).toLocaleString('en-US');
    hero = `<div class="hero"><h1>${esc(title)}</h1><p>Solutions that move the needle, at scale, with confidence.</p><div class="stats"><div><b>${stat()}+</b><span>clients</span></div><div><b>${stat()}%</b><span>growth</span></div><div><b>${stat()}</b><span>projects shipped</span></div></div><button type="button" onclick="return false">Book a consultation</button></div>`;
    form = `<section><h2>Request a Consultation</h2><form onsubmit="return false"><label>Work email <input type="email"></label><label>Company <input type="text"></label><label>What do you need? <textarea rows="3"></textarea></label><button type="submit">Get in touch</button></form></section>`;
    footer = `<footer><p>© 2026 ${esc(title)} — Privacy · Terms · Careers · <a href="#" onclick="return false">Contact</a></p></footer>`;
  } else if (theme === 'blog') {
    hero = `<div class="hero"><h1>${esc(title)}</h1><p>Small essays, long walks, and whatever else is on my mind this week.</p></div>`;
    form = `<aside class="sidebar"><h2>About</h2>${paras(1)}<h2>Popular</h2><ul>${items.slice(0, 5).map((it) => `<li>${esc(it)}</li>`).join('')}</ul><h2>Newsletter</h2><form onsubmit="return false"><label>Email <input type="email"></label><button type="submit">Subscribe</button></form></aside>`;
    footer = `<footer><p>© 2026 ${esc(title)} — Written by a human, mostly. <a href="#" onclick="return false">RSS</a></p></footer>`;
  } else if (theme === 'store') {
    hero = `<div class="topbar">SALE — UP TO 70% OFF — FREE SHIPPING OVER $50</div><div class="hero"><h1>${esc(title)}</h1><p>Everything you need, most of what you want, all in one place.</p><button type="button" onclick="return false">Shop the sale</button></div>`;
    form = `<section><h2>Get Deals In Your Inbox</h2><form onsubmit="return false"><label>Email <input type="email"></label><button type="submit">Sign me up</button></form><p class="perks">Free returns · Fast shipping · Friendly humans</p></section>`;
    footer = `<footer><p>© 2026 ${esc(title)} — Shipping · Returns · Help · <a href="#" onclick="return false">Track order</a></p></footer>`;
  } else { // geocities
    hero = `<div class="hero"><h1 class="rainbow">${esc(title)}</h1><p>!!! WELCOME TO MY PAGE !!!</p><p class="counter">VISITORS: <b>${visitor.toLocaleString('en-US')}</b></p><p>☆ ★ ☆ ★ ☆ ★ ☆</p></div>`;
    form = `<section><h2>SIGN MY GUESTBOOK OR ELSE</h2><form onsubmit="return false"><label>YOUR NAME <input type="text"></label><label>YOUR MESSAGE <textarea rows="3"></textarea></label><button type="submit">SIGN OR ELSE</button></form></section>`;
    footer = `<footer><p>© FOREVER ${esc(title)} — UNDER CONSTRUCTION SINCE 1997 — <a href="#" onclick="return false">BACK TO TOP!!!</a></p></footer>`;
  }

  // any images still unplaced go at the end so the count is exact
  let tailImgs = '';
  while (imgLeft > 0) tailImgs += img(640, 400);

  const css = `
    *{box-sizing:border-box}
    body{margin:0;font-family:${theme === 'retro' || theme === 'geocities' ? "'Comic Sans MS','Comic Sans',cursive" : "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"};line-height:1.55;background:${theme === 'retro' ? '#000080' : theme === 'geocities' ? '#ff00ff' : theme === 'corporate' ? '#f2f4f7' : theme === 'store' ? '#fff8e7' : '#fdfbf6'};color:${theme === 'retro' ? '#00ff00' : theme === 'geocities' ? '#ffff00' : '#1c1c1c'}}
    .wrap{max-width:900px;margin:0 auto;padding:16px}
    nav{background:${theme === 'corporate' ? '#14213d' : theme === 'store' ? '#e63b2e' : '#222'};color:#fff;padding:12px 16px;text-align:center}
    nav a{color:${theme === 'retro' ? '#00ffcc' : '#fff'};margin:0 6px;text-decoration:none;font-weight:700}
    .hero{padding:28px 16px;text-align:center;background:${theme === 'corporate' ? '#fff' : theme === 'geocities' ? '#00ffff' : theme === 'retro' ? '#008000' : '#fff'};color:${theme === 'geocities' ? '#ff00aa' : theme === 'retro' ? '#fff' : '#1c1c1c'};border-bottom:4px solid ${theme === 'store' ? '#e63b2e' : '#f5c518'}}
    .hero h1{font-size:clamp(28px,6vw,48px);margin:0 0 8px}
    .topbar{background:#111;color:#ffe600;text-align:center;padding:8px;font-weight:800;letter-spacing:1px}
    .stats{display:flex;gap:24px;justify-content:center;margin:16px 0;flex-wrap:wrap}
    .stats b{display:block;font-size:28px}.stats span{font-size:13px;color:#555}
    section{background:${theme === 'geocities' ? '#ffff66' : '#fff'};border:${theme === 'geocities' ? '3px dotted #ff00aa' : '1px solid #ddd'};border-radius:12px;padding:18px;margin:18px 0}
    h2{font-size:22px;margin:0 0 10px}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:14px;margin:12px 0}
    .card{border:1px solid #ddd;border-radius:10px;padding:12px;background:#fff}
    .card h3{margin:0 0 6px;font-size:17px}
    img{max-width:100%;height:auto;border-radius:8px;display:block;margin:10px 0}
    ul{padding-left:20px}
    form label{display:block;margin:10px 0;font-weight:600}
    form input,form textarea{width:100%;padding:10px;border:1px solid #bbb;border-radius:8px;font:inherit;margin-top:4px}
    button{padding:12px 20px;border:0;border-radius:10px;background:${theme === 'store' ? '#e63b2e' : '#f5c518'};color:${theme === 'store' ? '#fff' : '#111'};font-weight:800;font-size:16px;cursor:pointer;min-height:44px}
    footer{text-align:center;color:${theme === 'retro' ? '#9f9' : '#666'};padding:24px 12px;font-size:14px}
    footer a{color:inherit}
    .price{font-weight:800;font-size:18px}
    .counter{font-size:14px;letter-spacing:1px}
    .perks{text-align:center;font-weight:700}
    .sidebar{background:#fff;border:1px solid #ddd;border-radius:12px;padding:18px;margin:18px 0}
    .spin-badge{display:inline-block;background:#e63b2e;color:#fff;font-weight:800;font-size:12px;padding:2px 8px;border-radius:20px;animation:spin 3s linear infinite;vertical-align:middle}
    @keyframes spin{to{transform:rotate(360deg)}}
    .rainbow{background:linear-gradient(90deg,#ff004c,#ff8a00,#ffee00,#00c853,#00b0ff,#8a00ff);-webkit-background-clip:text;background-clip:text;color:transparent;animation:slide 4s linear infinite;background-size:200% 100%}
    @keyframes slide{to{background-position:200% 0}}
    marquee{background:#111;color:#ffe600;padding:8px;font-weight:700}
    .blink{animation:blink 1s steps(2) infinite}
    @keyframes blink{50%{opacity:0}}
  `;

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>${css}</style></head><body><nav>${navItems}</nav><div class="wrap">${hero}${sections}${tailImgs}${form}</div>${footer}</body></html>`;
  return { title, html };
}

module.exports = {
  THEMES, DENSITIES, TEXTS, THEME_LABELS,
  SECTIONS_FOR, CARDS_FOR, ITEMS_FOR, TEXT_MULT,
  mulberry32, hashStr, chaosWord, makeSlug, titleFor, resolveOptions, generateSiteHtml,
};
