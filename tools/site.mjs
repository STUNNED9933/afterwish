// (2.20.0) The website beside the game: the game's own page (/about/), the studio's page (/studio/) and the wiki (/wiki/),
// all written at build time from the game's own data, so a number on the wiki is the number in the game.
//
// Ko Ko, 22 December 2026: "more than just 2 trailers, could also have guides and set up wiki", "can you also set up a
// dedicated page? also https://stunnedgames.net/ is empty, perhaps we can start filling our webpage".
//
// No spoilers: the story's own bosses past the road are left for players to find; the later rooms sit behind a fold.
//   node tools/site.mjs            (build.mjs calls writeSite() after the game's files are in dist)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { CLASSES, CLASS_IDS } from '../src/sim/classes.js';
import { SPECS } from '../src/sim/talents.js';
import { ENEMIES } from '../src/sim/defs.js';
import { MAPS } from '../src/sim/maps.js';
import { REGIONS, REGION_IDS, regionBand } from '../src/sim/regions.js';
import { BOSS_MECH, LIVES, GRADES } from '../src/sim/bossing.js';
import { FIELD_BOSSES } from '../src/sim/fieldboss.js';
import { GEAR_TIERS, GEAR_SETS, GEAR_SLOTS } from '../src/sim/gear.js';
import { RARITIES } from '../src/sim/items.js';
import { POT_GRADES, CUBES } from '../src/sim/potentials.js';
import { JOB_NAMES, JOB_LEVELS } from '../src/sim/classskills.js';
import { realmHero } from '../src/sim/realmhero.js';
import { WORLD } from '../src/sim/worldboss.js';
import { TUTORIALS } from '../src/ui/tutorials.js';

const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const HIDDEN_ROOMS = new Set(['starwell', 'tear', 'lastmoment', 'holding', 'throne']); // the story's own turns
const KEY_NAMES = { q: 'Q', w: 'W', e: 'E', r: 'R', z: 'Z', x: 'X', c: 'C', b1: 'A', b2: 'S', b3: 'D', en1: 'F', en2: 'V', fifth: 'T' };
const SLOT_KIND = { q: 'Kit', w: 'Kit', e: 'Kit', r: 'Kit', z: 'Class skill', x: 'Class skill', c: 'Class skill', b1: 'Skill book', b2: 'Skill book', b3: 'Skill book', p1: 'Passive', p2: 'Passive', p3: 'Passive', en1: '3rd Job', en2: '4th Job', fifth: '5th Job' };

// A hero of a subclass at the top level, as the Test Realm makes one: its kit is what the wiki lists
export function kitOf(spec) {
  const cls = SPECS[spec].cls;
  const made = realmHero({ cls, spec, level: 200, gear: 'typical', story: true, seed: 7 });
  const w = new World({ seed: 1, mode: 'explore', cls, save: made.save || made });
  w.step(CONFIG.TICK);
  if (w.player.spec !== spec) { w.command({ type: 'chooseSpec', id: spec }); w.step(CONFIG.TICK); }
  const out = [];
  for (const [slot, a] of Object.entries(w.kit || {})) {
    if (!a || !a.name) continue;
    out.push({ slot, key: a.key || KEY_NAMES[slot] || '', kind: SLOT_KIND[slot] || 'Skill', name: String(a.name).replace(/ (II|III|IV|V)$/, ''), icon: a.icon || '', unlock: a.unlock || 1, cd: a.cd || 0, desc: a.desc || '', rule: a.rule || '' });
  }
  return out.sort((x, y) => x.unlock - y.unlock);
}

export function siteData() {
  const specs = Object.entries(SPECS).map(([id, s]) => ({ id, cls: s.cls, clsName: (CLASSES[s.cls] || {}).name || s.cls, name: s.name, blurb: s.blurb, perk: s.perk || null, kit: kitOf(id) }));
  const classes = CLASS_IDS.map((id) => ({ id, name: CLASSES[id].name, role: CLASSES[id].role, blurb: CLASSES[id].blurb, specs: specs.filter((s) => s.cls === id).map((s) => s.id) })).filter((c) => c.specs.length);
  const rooms = Object.entries(MAPS).filter(([id, m]) => m.bossOnly && m.boss && ENEMIES[m.boss] && !HIDDEN_ROOMS.has(id))
    .map(([id, m]) => ({ id, room: m.name, boss: ENEMIES[m.boss].name, level: m.level + (m.levelSpan || 0) + 1, mech: (BOSS_MECH[m.boss] || {}).name || '', kind: (BOSS_MECH[m.boss] || {}).kind || '', road: ['boss', 'boss2', 'boss3'].includes(m.boss) }))
    .sort((a, b) => a.level - b.level);
  const fields = Object.entries(FIELD_BOSSES).map(([id, f]) => ({ id, name: f.name, region: (REGIONS[f.region] || {}).name || f.region, map: (MAPS[f.map] || {}).name || f.map, say: f.say || '' }));
  const regions = REGION_IDS.map((id) => {
    const r = REGIONS[id], band = regionBand(id);
    return { id, name: r.name, land: r.land || '', art: r.art, band, maps: Object.keys(r.maps).map((m) => MAPS[m]).filter(Boolean).map((m) => ({ name: m.name, safe: !!m.safe, boss: !!m.bossOnly, level: m.safe ? null : m.level })) };
  });
  const sets = GEAR_TIERS.map((t) => ({ tier: t, name: (GEAR_SETS[t] || {}).name || '', area: (GEAR_SETS[t] || {}).area || '' })).filter((s) => s.name);
  const systems = Object.entries(TUTORIALS).map(([id, t]) => ({ id, name: t.name, about: t.about }));
  return { specs, classes, rooms, fields, regions, sets, systems };
}

const CSS = `
:root { color-scheme: dark; --ink: #ece6d6; --soft: #a8a293; --night: #070a14; --deep: #0c1122; --panel: #121830; --line: #262d4a; --gold: #e2b45a; --ember: #e0673a; --frost: #8fc4e8; }
* { box-sizing: border-box; }
html { background: var(--night); scroll-behavior: smooth; }
body { margin: 0; color: var(--ink); font: 17px/1.6 Georgia, 'Iowan Old Style', 'Palatino Linotype', serif; }
a { color: var(--gold); text-underline-offset: 3px; }
a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; border-radius: 2px; }
img { max-width: 100%; display: block; }
.bar { display: flex; flex-wrap: wrap; gap: 0.2rem 1.5rem; align-items: baseline; padding: 0.9rem clamp(1rem, 4vw, 3rem); border-bottom: 1px solid var(--line); background: rgba(7, 10, 20, 0.92); position: sticky; top: 0; z-index: 5; }
.bar .name { font-style: italic; font-weight: 700; font-size: 1.7rem; line-height: 1; color: var(--gold); text-decoration: none; margin-right: auto; }
.bar a { text-decoration: none; color: var(--ink); font-size: 1rem; }
.bar a:hover, .bar a[aria-current] { color: var(--gold); }
.bar .play { color: var(--night); background: var(--gold); padding: 0.3rem 0.95rem; border-radius: 3px; font-weight: 700; }
.bar .play:hover { color: var(--night); background: #f1c873; }
main { max-width: 68rem; margin: 0 auto; padding: 2.5rem clamp(1rem, 4vw, 3rem) 5rem; }
main.read { max-width: 46rem; }
h1, h2, .bar .name { font-family: 'Cormorant Garamond', 'Palatino Linotype', Palatino, Georgia, serif; }
h1 { font-size: clamp(2.4rem, 6vw, 4rem); line-height: 1.02; font-weight: 700; font-style: italic; margin: 0 0 0.6rem; color: var(--gold); letter-spacing: -0.01em; }
h2 { font-size: 2rem; font-weight: 600; font-style: italic; margin: 3.2rem 0 0.7rem; color: var(--gold); }
h3 { font-size: 1.15rem; margin: 1.8rem 0 0.3rem; font-weight: 700; }
p { max-width: 66ch; margin: 0.6rem 0; }
.lede { font-size: 1.22rem; max-width: 56ch; }
.soft { color: var(--soft); }
.cta { display: inline-block; margin: 1.2rem 1rem 0 0; padding: 0.75rem 1.5rem; font-weight: 700; font-size: 1.1rem; border-radius: 3px; text-decoration: none; background: var(--gold); color: var(--night); }
.cta:hover { background: #f1c873; }
.cta.quiet { background: none; color: var(--gold); border: 1px solid var(--gold); }
.cta.quiet:hover { background: rgba(226, 180, 90, 0.12); }
.hero { position: relative; min-height: min(78vh, 44rem); display: flex; align-items: flex-end; background: var(--deep) center / cover no-repeat; }
.hero::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(7, 10, 20, 0.05) 30%, rgba(7, 10, 20, 0.93) 88%, var(--night)); }
.hero > div { position: relative; z-index: 1; width: 100%; max-width: 68rem; margin: 0 auto; padding: 2rem clamp(1rem, 4vw, 3rem) 2.6rem; }
.hero h1 { font-size: clamp(3rem, 9vw, 6.2rem); text-shadow: 0 3px 24px rgba(0, 0, 0, 0.7); }
.film { margin: 2.4rem 0 0; aspect-ratio: 16 / 9; width: 100%; background: #000; border: 1px solid var(--line); }
.film iframe, .film video { width: 100%; height: 100%; border: 0; display: block; }
.pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(19rem, 1fr)); gap: 2.2rem 2.6rem; align-items: center; margin-top: 2.6rem; }
.pair img { border: 1px solid var(--line); width: 100%; }
.pair h2 { margin-top: 0; }
.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); gap: 1rem; margin: 1.2rem 0; padding: 0; list-style: none; }
.tiles li { background: var(--panel); border: 1px solid var(--line); padding: 0.9rem 1rem 1rem; }
.tiles li > a { font-size: 1.18rem; font-weight: 700; text-decoration: none; }
.tiles li p { margin: 0.3rem 0 0; font-size: 0.95rem; color: var(--soft); }
.tiles .of { font-size: 0.85rem; color: var(--frost); }
.lands { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 1.2rem; margin: 1.2rem 0; }
.land { background: var(--panel); border: 1px solid var(--line); }
.land img { aspect-ratio: 16 / 9; object-fit: cover; width: 100%; }
.land div { padding: 0.7rem 0.9rem 0.9rem; }
.land h3 { margin: 0; }
.land p { margin: 0.25rem 0 0; font-size: 0.93rem; color: var(--soft); }
table { border-collapse: collapse; width: 100%; margin: 0.8rem 0 1.4rem; font-size: 0.97rem; }
th, td { text-align: left; vertical-align: top; padding: 0.55rem 0.8rem 0.55rem 0; border-bottom: 1px solid var(--line); }
th { color: var(--soft); font-weight: 400; white-space: nowrap; }
td.n { white-space: nowrap; font-variant-numeric: tabular-nums; }
.skill { display: grid; grid-template-columns: 3rem 1fr; gap: 0.2rem 0.9rem; padding: 0.8rem 0; border-bottom: 1px solid var(--line); }
.skill img { width: 3rem; height: 3rem; border-radius: 6px; border: 1px solid var(--line); background: var(--panel); grid-row: span 2; }
.skill .top { display: flex; flex-wrap: wrap; gap: 0.1rem 0.9rem; align-items: baseline; }
.skill b { font-size: 1.08rem; }
.skill .meta { font-size: 0.88rem; color: var(--soft); }
.skill p { margin: 0; font-size: 0.97rem; grid-column: 2; }
.skill .rule { color: var(--frost); }
kbd { font: 0.82rem/1 ui-monospace, Menlo, Consolas, monospace; padding: 0.18rem 0.42rem; border: 1px solid var(--soft); border-radius: 4px; color: var(--ink); }
.dot { display: inline-block; width: 0.7rem; height: 0.7rem; border-radius: 50%; margin-right: 0.45rem; vertical-align: baseline; }
details { margin: 1.2rem 0; border: 1px solid var(--line); background: var(--panel); padding: 0.7rem 1rem; }
summary { cursor: pointer; color: var(--gold); font-weight: 700; }
.crumbs { font-size: 0.95rem; color: var(--soft); margin: 0 0 1.2rem; }
.crumbs a { color: var(--soft); }
.news li { margin: 0.35rem 0; }
footer { border-top: 1px solid var(--line); padding: 1.6rem clamp(1rem, 4vw, 3rem) 3rem; color: var(--soft); font-size: 0.93rem; }
footer div { max-width: 68rem; margin: 0 auto; display: flex; flex-wrap: wrap; gap: 0.4rem 1.6rem; }
footer span { margin-right: auto; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
`;

function page({ title, desc, path, depth, body, current, site, wide = true, image = 'share.jpg' }) {
  const up = '../'.repeat(depth);
  const nav = [['about/', 'The game', 'about'], ['wiki/', 'Wiki', 'wiki'], ['rankings/', 'Rankings', 'rankings'], ['studio/', 'Studio', 'studio']];
  const social = Object.entries(site.social || {}).filter(([, u]) => /^https:\/\//.test(u)).map(([k, u]) => `<a href="${esc(u)}" rel="me noopener">${esc(k[0].toUpperCase() + k.slice(1))}</a>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc((site.url || '') + '/' + image)}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@1,600;1,700&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<nav class="bar" aria-label="Site">
  <a class="name" href="${up}about/">Afterwish</a>
  ${nav.map(([href, label, id]) => `<a href="${up}${href}"${current === id ? ' aria-current="page"' : ''}>${label}</a>`).join('\n  ')}
  <a class="play" href="${up}">Play</a>
</nav>
${body.includes('<main') ? body : `<main${wide ? '' : ' class="read"'}>\n${body}\n</main>`}
<footer><div>
  <span>${esc(site.studio || 'STUNNED Games')}</span>
  <a href="${up}rules.html">Rules</a>
  <a href="${up}privacy.html">Privacy</a>
  ${social}
</div></footer>
</body>
</html>
`;
}

const skillRow = (s, up) => `<div class="skill">
  <img src="${up}icons/${esc(s.icon)}.webp" alt="" loading="lazy" width="48" height="48">
  <div class="top"><b>${esc(s.name)}</b>${s.key ? ` <kbd>${esc(s.key)}</kbd>` : ''}<span class="meta">${esc(s.kind)}, from level ${s.unlock}${s.cd ? `, every ${s.cd} s` : ''}</span></div>
  <p>${esc(s.desc)}</p>${s.rule ? `\n  <p class="rule">${esc(s.rule)}</p>` : ''}
</div>`;

export function writeSite({ out = 'dist', version = '' } = {}) {
  const site = existsSync('src/pages/site.json') ? JSON.parse(readFileSync('src/pages/site.json', 'utf8')) : {};
  const D = siteData();
  const put = (path, html) => { const f = `${out}/${path}`; mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true }); writeFileSync(f, html); };
  const notes = existsSync(`${out}/notes.json`) ? JSON.parse(readFileSync(`${out}/notes.json`, 'utf8')) : [];
  const films = (site.films || []).filter((f) => f && (f.youtube || f.file));
  const filmBox = (f) => f.youtube
    ? `<div class="film"><iframe src="https://www.youtube-nocookie.com/embed/${esc(f.youtube)}" title="${esc(f.title)}" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
    : `<div class="film"><video controls preload="none" playsinline poster="../${esc(f.poster || 'share.jpg')}" src="../${esc(f.file)}"></video></div>`;

  // ---- the game's own page
  const subNames = D.specs.map((s) => s.name);
  put('about/index.html', page({
    site, depth: 1, current: 'about', title: 'Afterwish: a free action MMO in your browser',
    desc: `Read the wind-up, parry the blow, break the boss. ${D.specs.length} subclasses, ${D.rooms.length + 5} bosses, one world shared with other players. Free, in your browser.`,
    body: `<header class="hero" style="background-image: url('../art/boss_warden.webp')"><div>
  <h1>Afterwish</h1>
  <p class="lede">A free action MMO you play in your browser. Read the wind-up, parry the blow, break the boss.</p>
  <a class="cta" href="../">Play now, free</a><a class="cta quiet" href="../wiki/">Read the wiki</a>
</div></header>
<main>
${films.length ? `<h2>${esc(films[0].title)}</h2>\n${filmBox(films[0])}` : ''}
<div class="pair">
  <div><h2>Every hit is yours to answer</h2>
  <p>Enemies show what is coming before it lands. Parry at the last moment and the boss staggers. Miss, and you learn the timing for next time. A boss fight gives you ${LIVES.n} lives and a grade from D to S at the end.</p></div>
  <img src="../art/boss_unmade.webp" alt="The Unmade, one of the bosses, in a ruined hall" loading="lazy">
</div>
<div class="pair">
  <img src="../art/heroes_four.webp" alt="Four heroes of different classes standing together" loading="lazy">
  <div><h2>${D.specs.length} ways to fight</h2>
  <p>${D.classes.length} classes, and at level 30 each one splits: ${esc(subNames.slice(0, 6).join(', '))} and ${subNames.length - 6} more. Each has its own rule that changes how you play it, not only bigger numbers.</p>
  <p><a href="../wiki/classes.html">See every subclass and skill</a></p></div>
</div>
<div class="pair">
  <div><h2>One world, other players in it</h2>
  <p>Meet people in Haven, party up for bosses, trade at the auction, and see where you stand on the rankings. Your hero is saved on the server, and the game is the same for everyone: nothing that makes you stronger is sold.</p></div>
  <img src="../art/land_haven_frost_hr.webp" alt="Haven, the town at the foot of the mountain, under snow" loading="lazy">
</div>
<h2>Where the road goes</h2>
<p>Level 1 to 200 across ${D.regions.length} regions, each with its own town, enemies and gear set.</p>
<div class="lands">${D.regions.slice(0, 6).map((r) => `<div class="land"><img src="../art/${esc(r.art)}.webp" alt="" loading="lazy"><div><h3>${esc(r.name)}</h3><p>${r.band ? `Levels ${r.band[0]} to ${r.band[1]}` : ''}</p></div></div>`).join('')}</div>
<p><a href="../wiki/world.html">All ${D.regions.length} regions</a></p>
${films.length > 1 ? `<h2>More to watch</h2>\n${films.slice(1).map((f) => `<h3>${esc(f.title)}</h3>\n${filmBox(f)}`).join('\n')}` : ''}
${films.length && site.filmsCredit ? `<p class="soft">All footage is real gameplay. ${esc(site.filmsCredit)}</p>` : ''}
${notes.length ? `<h2>Newest changes</h2>\n<ul class="news">${notes.slice(0, 5).map((n) => `<li>${esc(n.title || n.name || '')}${n.version ? ` <span class="soft">(${esc(n.version)})</span>` : ''}</li>`).join('')}</ul>` : ''}
<h2>Start in a minute</h2>
<p>No download and no payment. Open the game, sign in so your hero is saved, and pick a class. It runs in Chrome, Edge and Firefox on a computer with a keyboard and mouse.</p>
<a class="cta" href="../">Play now, free</a>
<p class="soft">Afterwish is in early development: one developer, updated often. Version ${esc(version)}.</p>
</main>`,
  }));

  // ---- the studio's page
  put('studio/index.html', page({
    site, depth: 1, current: 'studio', wide: false, title: `${site.studio || 'STUNNED Games'}: games made to be played together`,
    desc: 'A small independent studio. Our first game is Afterwish, a free action MMO in your browser.',
    body: `<h1>${esc(site.studio || 'STUNNED Games')}</h1>
<p class="lede">A small independent studio making games that are fair to the people who play them.</p>
<h2>Our game</h2>
<div class="pair" style="margin-top: 1rem">
  <a href="../about/"><img src="../share.jpg" alt="Afterwish"></a>
  <div><h3 style="margin-top: 0"><a href="../about/">Afterwish</a></h3>
  <p>A free action MMO in your browser. Parry bosses, climb to level 200, and play in one world with everyone else.</p>
  <a class="cta" href="../">Play</a></div>
</div>
<h2>What we promise</h2>
<ul>
  <li>Nothing that makes you stronger is ever sold.</li>
  <li>No paid chance boxes.</li>
  <li>Your progress is backed up, and we do not wipe it.</li>
  <li>Original worlds, characters and art.</li>
</ul>
<h2>Reach us</h2>
<p>${/^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(site.contact || '') ? `Write to <a href="mailto:${esc(site.contact)}">${esc(site.contact)}</a>, or use ` : 'Use '}<b>Send feedback</b> inside the game. Every message is read.</p>`,
  }));

  // ---- the Rankings, read from the server world when the page opens
  const clsNames = Object.fromEntries(D.classes.map((c) => [c.id, c.name])), specNames = Object.fromEntries(D.specs.map((s) => [s.id, s.name]));
  put('rankings/index.html', page({
    site, depth: 1, current: 'rankings', wide: false, title: 'Rankings | Afterwish',
    desc: 'The highest heroes in Afterwish, by level and by Combat Power.',
    body: `<h1>Rankings</h1>
<p class="lede">The first 50 heroes on the server world. Play online and your hero is listed as soon as it is saved.</p>
<p id="rk-pick" role="group" aria-label="Order by"><button type="button" class="cta quiet" data-by="level" aria-pressed="true">By level</button><button type="button" class="cta quiet" data-by="cp" aria-pressed="false">By Combat Power</button></p>
<div id="rk-out" aria-live="polite"><p class="soft">Reading the Rankings…</p></div>
<noscript><p>The Rankings need JavaScript, or open them inside the game.</p></noscript>
<style>#rk-pick .cta { margin-top: 0.4rem; padding: 0.45rem 1rem; font-size: 1rem; cursor: pointer; font-family: inherit; } #rk-pick [aria-pressed="true"] { background: var(--gold); color: var(--night); } #rk-out tr.top td:first-child { color: var(--gold); font-weight: 700; }</style>
<script>
(() => {
  const SERVER = ${JSON.stringify(/^https:\/\//.test(site.server || '') ? site.server : '')}, CLS = ${JSON.stringify(clsNames)}, SPEC = ${JSON.stringify(specNames)};
  const out = document.getElementById('rk-out'), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const big = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(n));
  async function load(by) {
    for (const b of document.querySelectorAll('#rk-pick button')) b.setAttribute('aria-pressed', b.dataset.by === by ? 'true' : 'false');
    if (!SERVER) { out.innerHTML = '<p class="soft">The Rankings are shown inside the game.</p>'; return; }
    try {
      const r = await fetch(SERVER + '/ladder?by=' + by), j = await r.json();
      if (!j.rows || !j.rows.length) { out.innerHTML = '<p>Nobody is listed yet. <a href="../">Be the first.</a></p>'; return; }
      out.innerHTML = '<table><tr><th>#</th><th>Hero</th><th>Class</th><th>Level</th><th>Combat Power</th></tr>' + j.rows.map((x) => '<tr' + (x.place <= 3 ? ' class="top"' : '') + '><td class="n">' + x.place + '</td><td><b>' + esc(x.name) + '</b></td><td>' + esc(SPEC[x.spec] || CLS[x.cls] || '') + '</td><td class="n">' + x.level + '</td><td class="n">' + (x.cp ? big(x.cp) : '–') + '</td></tr>').join('') + '</table><p class="soft">' + j.total + ' heroes in all. Updated about every half minute.</p>';
    } catch (e) { out.innerHTML = '<p>The server world could not be reached just now. The Rankings are also inside the game.</p>'; }
  }
  document.getElementById('rk-pick').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) load(b.dataset.by); });
  load('level');
})();
</script>`,
  }));

  // ---- the wiki
  const wikiNav = `<p class="crumbs"><a href="index.html">Wiki</a> · <a href="start.html">Start here</a> · <a href="classes.html">Classes</a> · <a href="bosses.html">Bosses</a> · <a href="world.html">World</a> · <a href="gear.html">Gear</a> · <a href="systems.html">Systems</a></p>`;
  const wiki = (path, title, desc, body) => put(`wiki/${path}`, page({ site, depth: 1, current: 'wiki', wide: false, title: `${title} | Afterwish wiki`, desc, body: wikiNav + body }));
  wiki('index.html', 'Afterwish wiki', 'Classes, skills, bosses, regions and gear, written from the game\'s own data.', `<h1>Afterwish wiki</h1>
<p class="lede">Everything here is written from the game's own data each time the game updates, so it is never out of date. Version ${esc(version)}.</p>
<ul class="tiles">
  <li><a href="start.html">Start here</a><p>Your first hour in six steps.</p></li>
  <li><a href="classes.html">Classes</a><p>${D.classes.length} classes, ${D.specs.length} subclasses, every skill.</p></li>
  <li><a href="bosses.html">Bosses</a><p>Lives, grades, and what each boss does.</p></li>
  <li><a href="world.html">World</a><p>${D.regions.length} regions and their levels.</p></li>
  <li><a href="gear.html">Gear</a><p>Sets, rarities, potential and how to upgrade.</p></li>
  <li><a href="systems.html">Systems</a><p>${D.systems.length} systems, one line each.</p></li>
</ul>`);
  wiki('start.html', 'Start here', 'Your first hour in Afterwish in six steps.', `<h1>Start here</h1>
<p class="lede">Six things to know. The game teaches each one as you reach it, and every lesson can be skipped.</p>
<h2>1. Move and fight</h2><p>Right-click to walk. Right-click an enemy to attack it. <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> are your skills, aimed at the cursor.</p>
<h2>2. Parry</h2><p>Press <kbd>Space</kbd> just before a blow lands. The enemy staggers and you take nothing. A red wind-up cannot be parried: step out of it.</p>
<h2>3. Follow the gold quest</h2><p>The quest list on the right always shows one next step. <b>Walk there</b> takes you to it.</p>
<h2>4. Pick a subclass at level 30</h2><p>Your instructor in Haven offers two. You can try both in the Test Realm before choosing. <a href="classes.html">Compare them here.</a></p>
<h2>5. Wear what drops</h2><p>Open the bag with <kbd>Tab</kbd>. A green arrow means better than what you wear. Your stat points place themselves into the right stat.</p>
<h2>6. Fight the Warden</h2><p>The first boss waits near level 40. You have ${LIVES.n} lives. Read <a href="bosses.html">how boss fights work</a> first if you like.</p>
<h2>Keys worth knowing</h2>
<table><tr><th>Key</th><th>Opens</th></tr><tr><td><kbd>Tab</kbd></td><td>Bag and gear</td></tr><tr><td><kbd>L</kbd></td><td>Skills</td></tr><tr><td><kbd>J</kbd></td><td>Journal and quests</td></tr><tr><td><kbd>M</kbd></td><td>Map</td></tr><tr><td><kbd>H</kbd></td><td>Guide: where to level, what is next</td></tr><tr><td><kbd>Esc</kbd></td><td>Closes any window</td></tr></table>`);
  wiki('classes.html', 'Classes', `All ${D.specs.length} subclasses of Afterwish and what makes each one different.`, `<h1>Classes</h1>
<p class="lede">You pick a class at the start and a subclass at level ${JOB_LEVELS[1]}. Jobs come at levels ${JOB_LEVELS.join(', ')} and 200, each adding skills.</p>
${D.classes.map((c) => `<h2>${esc(c.name)}</h2><p>${esc(c.blurb)}</p>
<ul class="tiles">${c.specs.map((id) => { const s = D.specs.find((x) => x.id === id); return `<li><a href="${id}.html">${esc(s.name)}</a><p>${esc(s.blurb)}</p></li>`; }).join('')}</ul>`).join('\n')}`);
  for (const s of D.specs) {
    wiki(`${s.id}.html`, s.name, `${s.name}, a ${s.clsName} subclass in Afterwish: its rule and every skill.`, `<h1>${esc(s.name)}</h1>
<p class="soft">${esc(s.clsName)} subclass</p>
<p class="lede">${esc(s.blurb)}</p>
${s.perk ? `<h2>Its rule: ${esc(s.perk.name)}</h2><p>${esc(s.perk.desc)}</p>` : ''}
<h2>Skills, in the order you get them</h2>
${s.kit.map((k) => skillRow(k, '../')).join('\n')}
<p style="margin-top: 2rem"><a href="classes.html">All classes</a></p>`);
  }
  const road = D.rooms.filter((r) => r.road), later = D.rooms.filter((r) => !r.road);
  const mechLine = { channel: 'Channels a great attack: hit it hard enough in time to break the cast.', ward: 'Raises wards: break them before you can hurt it again.', haven: 'Marks one safe circle: stand in it before the blast.' };
  wiki('bosses.html', 'Bosses', 'How boss fights work in Afterwish: lives, the Break, grades, and each boss.', `<h1>Bosses</h1>
<p class="lede">A boss has a room of its own. You get ${LIVES.n} lives for the fight, and a grade when it ends.</p>
<h2>How a fight works</h2>
<ul>
  <li><b>Wind-ups.</b> Every attack shows where it will land. Gold can be parried with <kbd>Space</kbd>. Red cannot: move.</li>
  <li><b>The Break.</b> Parries and heavy hits fill the bar under the boss's health. Fill it and the boss is stunned and takes more damage.</li>
  <li><b>Phases.</b> The health bar is marked where the fight changes. The boss tells you when it does.</li>
  <li><b>Its own mechanic.</b> Each boss has one thing only it does. The table says what.</li>
  <li><b>Grades.</b> ${GRADES.map((g) => g.g).join(', ')}. No lives lost and few heavy hits taken earns the best.</li>
</ul>
<h2>The World Boss</h2>
<p>One boss a week that every player wears down together, at the Echo Ring in Haven from level ${WORLD.minLevel}. A strike lasts ${Math.floor(WORLD.secs / 60)}:${String(WORLD.secs % 60).padStart(2, '0')} at your own level. Every bar you break is 100 points, whatever your level, and ${WORLD.strikes} strikes a day count.</p>
<table><tr><th>Your points this week</th><th>Chest</th></tr>
${WORLD.tiers.map((t, i) => `<tr><td class="n">${t.toLocaleString('en-US')}</td><td>${WORLD.pay[i].shards} starglass shards${WORLD.pay[i].prism ? ', a Dull Prism' : ''}${WORLD.pay[i].glass ? ', a Wishglass (a Dull Prism below level 100)' : ''}</td></tr>`).join('\n')}
<tr><td>The pool is full</td><td>${WORLD.felled.shards} shards and ${WORLD.felled.prism} Dull Prisms, for everyone who gave ${WORLD.minShare} points</td></tr>
</table>
<h2>The road's bosses</h2>
<table><tr><th>Boss</th><th>Level</th><th>Room</th><th>Its mechanic</th></tr>
${road.map((r) => `<tr><td><b>${esc(r.boss)}</b></td><td class="n">${r.level}</td><td>${esc(r.room)}</td><td>${r.mech ? `<b>${esc(r.mech)}.</b> ` : ''}${esc(mechLine[r.kind] || '')}</td></tr>`).join('\n')}
</table>
<h2>Field bosses</h2>
<p>Great named enemies out on the side maps. Anyone on the map can join the fight.</p>
<table><tr><th>Boss</th><th>Region</th><th>Where</th></tr>
${D.fields.map((f) => `<tr><td><b>${esc(f.name)}</b></td><td>${esc(f.region)}</td><td>${esc(f.map)}</td></tr>`).join('\n')}
</table>
<details><summary>Later bosses (names are spoilers)</summary>
<table><tr><th>Boss</th><th>Level</th><th>Room</th></tr>
${later.map((r) => `<tr><td>${esc(r.boss)}</td><td class="n">${r.level}</td><td>${esc(r.room)}</td></tr>`).join('\n')}
</table></details>`);
  wiki('world.html', 'World', `The ${D.regions.length} regions of Afterwish and the levels of each.`, `<h1>World</h1>
<p class="lede">${D.regions.length} regions. Each has a town, roads to level on, and a gear set of its own.</p>
<div class="lands">${D.regions.map((r) => `<div class="land"><img src="../art/${esc(r.art)}.webp" alt="" loading="lazy"><div><h3>${esc(r.name)}</h3><p>${r.band ? `Levels ${r.band[0]} to ${r.band[1]}. ` : ''}${esc(r.land)}</p><p>${esc(r.maps.filter((m) => !m.boss).map((m) => m.name).join(', '))}</p></div></div>`).join('\n')}</div>`);
  wiki('gear.html', 'Gear', 'Gear in Afterwish: slots, sets by level, rarities, potential and prisms.', `<h1>Gear</h1>
<p class="lede">${GEAR_SLOTS.length} slots: ${esc(GEAR_SLOTS.join(', '))}. A set is the same strength for every class.</p>
<h2>Sets by level</h2>
<table><tr><th>From level</th><th>Set</th><th>Found in</th></tr>
${D.sets.map((s) => `<tr><td class="n">${s.tier}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.area)}</td></tr>`).join('\n')}
</table>
<h2>Rarities</h2>
<table><tr><th>Rarity</th><th>Strength</th><th>Extra lines</th></tr>
${RARITIES.map((r) => `<tr><td><span class="dot" style="background: ${esc(r.color)}"></span>${esc(r.name)}</td><td class="n">${Math.round(r.mult * 100)}%</td><td class="n">${r.affixes}</td></tr>`).join('\n')}
</table>
<h2>Potential</h2>
<p>Gear can carry up to three potential lines. Their grade decides how strong the lines can be.</p>
<table><tr><th>Grade</th></tr>${POT_GRADES.filter(Boolean).map((g) => `<tr><td><span class="dot" style="background: ${esc(g.color)}"></span>${esc(g.name)}</td></tr>`).join('')}</table>
<h3>Prisms reroll the lines</h3>
<table><tr><th>Prism</th><th>Comes from</th></tr>
${Object.values(CUBES).map((c) => `<tr><td><span class="dot" style="background: ${esc(c.color)}"></span>${esc(c.name)}</td><td>${esc(c.from)}</td></tr>`).join('\n')}
</table>
<h2>Your stats</h2>
<p>Level-up points place themselves into your class's main stat. Gear adds to the same stats, and a set gives every class the same strength.</p>`);
  wiki('systems.html', 'Systems', 'Every system in Afterwish in one line each.', `<h1>Systems</h1>
<p class="lede">Each of these has a short lesson in the game the first time you meet it. You can skip any of them and replay it from the guide (<kbd>H</kbd>).</p>
<table><tr><th>System</th><th>What it is</th></tr>
${D.systems.map((s) => `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.about)}</td></tr>`).join('\n')}
</table>`);
  return { pages: 7 + D.specs.length + 3, data: D };
}

if (process.argv[1] && process.argv[1].endsWith('site.mjs')) {
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
  const r = writeSite({ version });
  console.log(`site: ${r.pages} pages (${r.data.specs.length} subclasses, ${r.data.rooms.length} boss rooms, ${r.data.regions.length} regions)`);
}
