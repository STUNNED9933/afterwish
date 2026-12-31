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
import { QUESTS, NPCS, SIGNS, ORIGINS } from '../src/sim/story.js'; // (2.30.0) the class origins' pages
import { TITLES } from '../src/sim/titles.js';
import { AFFIXES } from '../src/sim/endgame.js';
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
import { SPEC_RATINGS } from '../src/ui/findmain.js';
import { FIFTH } from '../src/sim/fifth.js';
import { STARLIT, starlitSteps } from '../src/sim/starlit.js'; // (2.59.0)
import { STARLIT_IDS, MAPS as GAME_MAPS } from '../src/sim/maps.js';
import { FLOORS, PRIZES, floorLevel, floorPay, floorTwist } from '../src/sim/floors.js'; // (2.110.2)
import { BOSS_DIFF, BOSS_DIFF_IDS, LAIR_PAY } from '../src/sim/bossdiff.js';
import { BOSS_HALL } from '../src/sim/bosshall.js';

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
    out.push({ slot, key: a.key || KEY_NAMES[slot] || '', kind: SLOT_KIND[slot] || 'Skill', name: String(a.name).replace(/ (II|III|IV|V)$/, ''), icon: a.icon || '', unlock: a.unlock || 1, cd: a.cd || 0, desc: a.desc || '', rule: (w.pathOf && w.as(w.cur, () => { const P = w.pathOf(slot); return P ? `${P.name}: ${P.text}` : ''; })) || a.rule || '' });
  }
  return out.sort((x, y) => x.unlock - y.unlock);
}

export function siteData() {
  const specs = Object.entries(SPECS).map(([id, s]) => ({ id, rates: SPEC_RATINGS[id] || null, accent: FIFTH[id] ? '#' + FIFTH[id].color.toString(16).padStart(6, '0') : '#e9b955', role: (CLASSES[s.cls] || {}).role || '', cls: s.cls, clsName: (CLASSES[s.cls] || {}).name || s.cls, name: s.name, blurb: s.blurb, perk: s.perk || null, kit: kitOf(id) }));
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

// (2.20.4) Ko Ko, 22 December 2026: "the website still looks pretty bad and bland" (the wiki's first page on a
// 2560-wide monitor: a 640-pixel column of plain boxes in an empty dark page). Now every page opens on one of the
// game's paintings, the type and the page's width follow the window, the wiki has its sections down the side, the
// classes are shown by their portraits and ratings, and the lettering is the game's own (Cormorant Garamond and Barlow
// Semi Condensed).
const CSS = `
:root { color-scheme: dark; --ink: #f0e8d6; --soft: #aab0c4; --night: #080b15; --deep: #0e1326; --panel: #141a32; --line: #2a3252; --gold: #e9b955; --ember: #e56a3c; --frost: #9cc9ea; --gut: clamp(1rem, 4vw, 3.5rem); --wide: 84rem; }
* { box-sizing: border-box; }
html { font-size: clamp(16px, 11px + 0.42vw, 22px); background: var(--night); scroll-behavior: smooth; }
body { margin: 0; color: var(--ink); font: 400 1.06rem/1.6 'Barlow Semi Condensed', 'Segoe UI', system-ui, sans-serif; background: radial-gradient(90rem 50rem at 85% -12rem, #1b2550 0%, transparent 62%), radial-gradient(70rem 40rem at -10% 55rem, #23172e 0%, transparent 60%), var(--night); background-repeat: no-repeat; }
a { color: var(--gold); text-underline-offset: 3px; }
a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; border-radius: 4px; }
img { max-width: 100%; display: block; }
h1, h2, .bar .name, .pic h3, .who-card h3 { font-family: 'Cormorant Garamond', 'Palatino Linotype', Palatino, Georgia, serif; font-style: italic; }
h1 { font-size: clamp(2.6rem, 5.4vw, 4.6rem); line-height: 1; font-weight: 700; margin: 0 0 0.5rem; color: #fff3d6; letter-spacing: -0.01em; text-shadow: 0 0.15rem 1.6rem rgba(0, 0, 0, 0.75); }
h2 { font-size: 2.15rem; line-height: 1.1; font-weight: 700; margin: 3.4rem 0 0.8rem; color: var(--gold); }
h3 { font-size: 1.2rem; margin: 1.8rem 0 0.3rem; font-weight: 600; }
p { max-width: 68ch; margin: 0.6rem 0; }
.lede { font-size: 1.28rem; line-height: 1.45; max-width: 52ch; color: #fbf5e6; }
.soft { color: var(--soft); }
.bar { display: flex; flex-wrap: wrap; gap: 0.2rem 1.7rem; align-items: center; padding: 0.7rem max(var(--gut), calc((100% - var(--wide)) / 2 + var(--gut))); border-bottom: 1px solid rgba(255, 255, 255, 0.08); background: rgba(8, 11, 21, 0.82); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); position: sticky; top: 0; z-index: 5; }
.bar .name { font-weight: 700; font-size: 1.9rem; line-height: 1; color: var(--gold); text-decoration: none; margin-right: auto; }
.bar a { text-decoration: none; color: var(--ink); font-weight: 500; font-size: 1.02rem; padding: 0.25rem 0; border-bottom: 2px solid transparent; }
.bar a:hover { color: var(--gold); }
.bar a[aria-current] { color: var(--gold); border-color: var(--gold); }
.bar .play, .cta { display: inline-block; font-weight: 700; border-radius: 0.5rem; text-decoration: none; color: #2b1a02; background: linear-gradient(#ffd067, #ea8d2c); border: 1px solid #c58a2a; box-shadow: 0 0.3rem 1.2rem rgba(234, 141, 44, 0.3); transition: filter 0.12s, transform 0.12s; }
.bar .play { padding: 0.4rem 1.15rem; }
.bar .play:hover, .cta:hover { color: #2b1a02; filter: brightness(1.08); transform: translateY(-1px); }
.cta { margin: 1.2rem 0.9rem 0 0; padding: 0.8rem 1.7rem; font-size: 1.15rem; }
.cta.quiet { background: rgba(8, 11, 21, 0.55); color: var(--gold); border: 1px solid var(--gold); box-shadow: none; }
.cta.quiet:hover { background: rgba(233, 185, 85, 0.16); color: var(--gold); }
main { max-width: var(--wide); margin: 0 auto; padding: 2.6rem var(--gut) 5rem; }
main > :first-child { margin-top: 0; }
/* every page opens on a painting */
.banner { position: relative; min-height: clamp(16rem, 44vh, 30rem); display: flex; align-items: flex-end; overflow: hidden; background: var(--deep) var(--art) center var(--pos, 38%) / cover no-repeat; }
.banner::after { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(8, 11, 21, 0.62) 0%, rgba(8, 11, 21, 0.2) 42%, rgba(8, 11, 21, 0) 64%), linear-gradient(180deg, rgba(8, 11, 21, 0) 42%, rgba(8, 11, 21, 0.82) 86%, var(--night)); }
.banner > div { position: relative; z-index: 1; width: 100%; max-width: var(--wide); margin: 0 auto; padding: 2rem var(--gut) 1.8rem; }
.banner.tall { min-height: min(88vh, 54rem); }
.banner.tall h1 { font-size: clamp(3.4rem, 9vw, 7.6rem); color: var(--gold); }
.banner .tag { display: inline-block; margin-bottom: 0.7rem; padding: 0.2rem 0.75rem; border-radius: 2rem; background: rgba(8, 11, 21, 0.6); border: 1px solid var(--acc, var(--gold)); color: var(--acc, var(--gold)); font-weight: 600; font-size: 0.92rem; }
.banner.who { min-height: clamp(20rem, 52vh, 34rem); background: radial-gradient(ellipse 50% 90% at 74% 50%, color-mix(in srgb, var(--acc) 34%, transparent), transparent 72%), linear-gradient(120deg, #0b0f1e, #151a30); }
.banner.who::after { background: linear-gradient(90deg, rgba(8, 11, 21, 0.86) 0%, rgba(8, 11, 21, 0.25) 50%, rgba(8, 11, 21, 0) 72%), linear-gradient(180deg, rgba(8, 11, 21, 0) 55%, var(--night)); }
.banner.who > img { position: absolute; right: max(4%, calc(50% - 38rem)); top: -6%; height: 135%; max-width: none; -webkit-mask-image: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); mask-image: linear-gradient(90deg, transparent, #000 22%, #000 78%, transparent); }
/* the wiki: its sections down the side */
.wiki { display: grid; grid-template-columns: 13rem minmax(0, 1fr); gap: 3rem; max-width: var(--wide); margin: 0 auto; padding: 2.4rem var(--gut) 5rem; }
.wiki main { max-width: none; margin: 0; padding: 0; }
.side { position: sticky; top: 5.2rem; align-self: start; display: flex; flex-direction: column; font-size: 1rem; }
.side a { padding: 0.42rem 0.9rem; border-left: 2px solid var(--line); color: var(--soft); text-decoration: none; font-weight: 500; }
.side a:hover { color: var(--ink); border-color: var(--soft); }
.side a[aria-current] { color: var(--gold); border-color: var(--gold); background: linear-gradient(90deg, rgba(233, 185, 85, 0.14), transparent); }
.side a.sub { padding: 0.22rem 0.9rem 0.22rem 1.8rem; font-size: 0.92rem; font-weight: 400; }
@media (max-width: 54rem) { .wiki { grid-template-columns: 1fr; gap: 1.4rem; } .side { position: static; flex-direction: row; flex-wrap: wrap; gap: 0.2rem; } .side a { border-left: 0; border-bottom: 2px solid var(--line); padding: 0.3rem 0.7rem; } .side a.sub { display: none; } }
/* pictures that are links */
.pics { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr)); gap: 1.2rem; margin: 1.4rem 0; padding: 0; list-style: none; }
.pic { position: relative; display: flex; align-items: flex-end; aspect-ratio: 16 / 10; overflow: hidden; border-radius: 0.7rem; border: 1px solid var(--line); background: var(--deep); color: var(--ink); text-decoration: none; }
.pic img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 0.5s ease; }
.pic::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(8, 11, 21, 0) 34%, rgba(8, 11, 21, 0.93) 92%); }
.pic div { position: relative; z-index: 1; padding: 1rem 1.15rem 1rem; }
.pic h3 { margin: 0; font-size: 1.75rem; line-height: 1.05; font-weight: 700; color: #fff3d6; }
.pic p { margin: 0.25rem 0 0; font-size: 0.98rem; line-height: 1.35; color: #d5d9e6; }
.pic .lv { display: inline-block; margin-bottom: 0.35rem; padding: 0.05rem 0.6rem; border-radius: 2rem; background: rgba(8, 11, 21, 0.7); border: 1px solid rgba(233, 185, 85, 0.6); color: var(--gold); font-size: 0.85rem; font-weight: 600; }
a.pic:hover, a.pic:focus-visible { border-color: var(--gold); }
a.pic:hover img, a.pic:focus-visible img { transform: scale(1.05); }
.pics.tallish .pic { aspect-ratio: 4 / 3; }
/* the twelve, by their portraits */
.heroes { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr)); gap: 1.2rem; margin: 1.2rem 0 0; }
.who-card { display: flex; flex-direction: column; overflow: hidden; border-radius: 0.7rem; background: var(--panel); border: 1px solid var(--line); color: var(--ink); text-decoration: none; transition: border-color 0.15s, transform 0.15s; }
.who-card:hover, .who-card:focus-visible { border-color: var(--acc); transform: translateY(-0.2rem); }
.who-card .face { position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: var(--deep); }
.who-card .face img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 14%; }
.who-card .face::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 55%, var(--panel)); }
.who-card .in { padding: 0 1.1rem 1.1rem; margin-top: -2.2rem; position: relative; }
.who-card h3 { margin: 0; font-size: 1.9rem; line-height: 1; font-weight: 700; color: #fff3d6; }
.who-card .role { margin: 0.2rem 0 0.5rem; color: var(--acc); font-weight: 600; font-size: 0.92rem; }
.who-card p { margin: 0 0 0.8rem; font-size: 0.97rem; line-height: 1.45; color: #d5d9e6; }
.rates { display: grid; gap: 0.3rem; margin: 0; }
.rates div { display: grid; grid-template-columns: 5.6rem 1fr; align-items: center; gap: 0.7rem; font-size: 0.86rem; font-weight: 500; color: var(--soft); }
.rates i { height: 0.5rem; border-radius: 0.12rem; background: linear-gradient(90deg, var(--acc, var(--gold)) calc(var(--v) * 20%), rgba(255, 255, 255, 0.12) 0); -webkit-mask-image: repeating-linear-gradient(90deg, #000 0 calc(20% - 0.25rem), transparent 0 20%); mask-image: repeating-linear-gradient(90deg, #000 0 calc(20% - 0.25rem), transparent 0 20%); }
.rates.big { max-width: 30rem; gap: 0.45rem; } .rates.big div { font-size: 1rem; grid-template-columns: 7rem 1fr; } .rates.big i { height: 0.65rem; }
.strip { display: grid; grid-template-columns: repeat(6, 1fr); gap: 0.8rem; margin: 1.2rem 0; }
@media (max-width: 62rem) { .strip { grid-template-columns: repeat(4, 1fr); } }
@media (max-width: 34rem) { .strip { grid-template-columns: repeat(3, 1fr); } }
.strip a { position: relative; aspect-ratio: 3 / 4; overflow: hidden; border-radius: 0.6rem; border: 1px solid var(--line); color: #fff; text-decoration: none; display: flex; align-items: flex-end; }
.strip img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 10%; transition: transform 0.4s ease; }
.strip a::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 58%, rgba(8, 11, 21, 0.94)); }
.strip b { position: relative; z-index: 1; width: 100%; padding: 0.5rem 0.4rem; text-align: center; font-weight: 600; font-size: 0.98rem; }
.strip a:hover, .strip a:focus-visible { border-color: var(--acc); } .strip a:hover img { transform: scale(1.06); }
/* words beside a picture */
.pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr)); gap: 2rem 3.4rem; align-items: center; margin-top: 4rem; }
.pair img { width: 100%; border-radius: 0.7rem; border: 1px solid var(--line); box-shadow: 0 1.5rem 3rem rgba(0, 0, 0, 0.45); }
.pair h2 { margin-top: 0; }
.film { margin: 1.4rem 0 0; aspect-ratio: 16 / 9; width: 100%; background: #000; border: 1px solid var(--line); border-radius: 0.7rem; overflow: hidden; box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.5); }
.film iframe, .film video { width: 100%; height: 100%; border: 0; display: block; }
.films { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr)); gap: 1.6rem; }
.films h3 { margin-top: 0.6rem; }
.cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 15rem), 1fr)); gap: 1rem; margin: 1.2rem 0; padding: 0; list-style: none; }
.cards li { padding: 1.1rem 1.2rem; border-radius: 0.7rem; background: var(--panel); border: 1px solid var(--line); border-top: 3px solid var(--gold); font-size: 1.05rem; }
.rule { margin: 1.4rem 0; padding: 1.1rem 1.4rem; border-radius: 0.7rem; background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--acc, var(--gold)); }
.rule h2 { margin: 0 0 0.3rem; font-size: 1.7rem; } .rule p { max-width: 80ch; margin: 0; }
.steps { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr)); gap: 1rem; margin: 1.4rem 0; padding: 0; list-style: none; counter-reset: step; }
.steps li { counter-increment: step; position: relative; padding: 1.1rem 1.2rem 1.1rem 4.1rem; border-radius: 0.7rem; background: var(--panel); border: 1px solid var(--line); }
.steps li::before { content: counter(step); position: absolute; left: 1.1rem; top: 1rem; width: 2.1rem; height: 2.1rem; display: grid; place-items: center; border-radius: 50%; background: var(--gold); color: #2b1a02; font-weight: 700; font-size: 1.15rem; }
.steps h3 { margin: 0 0 0.2rem; } .steps p { margin: 0; font-size: 1rem; }
/* (2.30.0) the class origins' pages: a story told quest by quest, what each one says kept behind a fold */
.tale { display: grid; gap: 1rem; margin: 1.4rem 0; padding: 0; list-style: none; counter-reset: tale; max-width: 62rem; }
.tale > li { counter-increment: tale; position: relative; padding: 1.2rem 1.4rem 1.2rem 4.6rem; border-radius: 0.7rem; background: var(--panel); border: 1px solid var(--line); border-left: 4px solid var(--acc, var(--gold)); }
.tale > li::before { content: counter(tale); position: absolute; left: 1.2rem; top: 1.15rem; width: 2.3rem; height: 2.3rem; display: grid; place-items: center; border-radius: 50%; background: var(--acc, var(--gold)); color: #14100a; font-weight: 700; }
.tale h3 { margin: 0; font-size: 1.5rem; } .tale .from { color: var(--soft); font-size: 0.98rem; margin: 0.15rem 0 0.6rem; }
.tale .do { margin: 0 0 0.5rem; } .tale .pay { margin: 0; color: var(--soft); font-size: 0.98rem; }
.tale details { margin-top: 0.8rem; border-top: 1px solid var(--line); padding-top: 0.6rem; }
.tale summary { cursor: pointer; color: var(--acc, var(--gold)); font-weight: 600; }
.tale blockquote { margin: 0.7rem 0 0; padding: 0 0 0 1rem; border-left: 2px solid var(--line); white-space: pre-line; max-width: 68ch; }
.tale blockquote b { display: block; font-size: 0.9rem; color: var(--soft); font-weight: 600; margin-bottom: 0.2rem; }
.tbl { margin: 0.9rem 0 1.6rem; overflow-x: auto; border-radius: 0.7rem; border: 1px solid var(--line); background: var(--panel); }
table { border-collapse: collapse; width: 100%; font-size: 1rem; }
th, td { text-align: left; vertical-align: top; padding: 0.65rem 1rem; border-bottom: 1px solid var(--line); }
tr:last-child td { border-bottom: 0; }
tr:nth-child(odd) td { background: rgba(255, 255, 255, 0.022); }
th { color: var(--gold); font-weight: 600; white-space: nowrap; background: rgba(8, 11, 21, 0.5); }
td.n { white-space: nowrap; font-variant-numeric: tabular-nums; }
.skills { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 25rem), 1fr)); gap: 0.9rem; margin: 1rem 0; }
.skill { display: grid; grid-template-columns: 3.4rem 1fr; gap: 0.2rem 0.95rem; align-content: start; padding: 0.95rem 1.05rem; border-radius: 0.7rem; background: var(--panel); border: 1px solid var(--line); }
.skill img { width: 3.4rem; height: 3.4rem; border-radius: 0.5rem; border: 1px solid var(--line); background: var(--deep); grid-row: span 2; }
.skill .top { display: flex; flex-wrap: wrap; gap: 0.1rem 0.8rem; align-items: baseline; }
.skill b { font-size: 1.12rem; font-weight: 600; }
.skill .meta { flex-basis: 100%; font-size: 0.88rem; color: var(--soft); }
.skill p { margin: 0.25rem 0 0; font-size: 0.98rem; grid-column: 2; max-width: none; }
.skill .why { color: var(--frost); }
kbd { font: 600 0.82rem/1 ui-monospace, Menlo, Consolas, monospace; padding: 0.2rem 0.45rem; border: 1px solid var(--soft); border-bottom-width: 2px; border-radius: 0.3rem; color: var(--ink); background: rgba(255, 255, 255, 0.06); }
.dot { display: inline-block; width: 0.75rem; height: 0.75rem; border-radius: 50%; margin-right: 0.5rem; vertical-align: baseline; }
details { margin: 1.2rem 0; border: 1px solid var(--line); border-radius: 0.7rem; background: var(--panel); padding: 0.8rem 1.1rem; }
details .tbl { border: 0; background: none; margin-bottom: 0; }
summary { cursor: pointer; color: var(--gold); font-weight: 600; }
.news { padding-left: 1.2rem; } .news li { margin: 0.35rem 0; }
.close { position: relative; margin-top: 5rem; padding: clamp(3rem, 9vw, 7rem) var(--gut); text-align: center; background: var(--deep) var(--art) center 60% / cover no-repeat; }
.close::before { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, var(--night), rgba(8, 11, 21, 0.55) 40%, rgba(8, 11, 21, 0.75)); }
.close > * { position: relative; margin-left: auto; margin-right: auto; }
.close h2 { margin-top: 0; font-size: clamp(2.2rem, 5vw, 3.6rem); color: #fff3d6; }
.close .cta { margin-right: 0; }
footer { border-top: 1px solid rgba(255, 255, 255, 0.08); padding: 1.8rem var(--gut) 3rem; color: var(--soft); font-size: 0.97rem; background: rgba(8, 11, 21, 0.6); }
footer div { max-width: var(--wide); margin: 0 auto; display: flex; flex-wrap: wrap; gap: 0.4rem 1.7rem; align-items: baseline; }
footer span { margin-right: auto; }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } .pic img, .strip img, .who-card, .cta, .bar .play { transition: none; } }
`;

const ART = { about: 'heroes_four', wiki: 'land_greenwood_hr', start: 'land_haven_frost_hr', classes: 'hounds', bosses: 'boss_warden', world: 'land_skyroad', gear: 'npc_bram', systems: 'npc_magistra', rankings: 'land_zenith', spirit: 'dark_tear', starlit: 'land_starwell', studio: 'land_sunmere_hr', close: 'land_haven_frost_hr' };
const banner = ({ art, title, lede = '', tag = '', pos = '', tall = false, more = '', up = '../' }) => `<header class="banner${tall ? ' tall' : ''}" style="--art: url('${up}art/${art}.webp')${pos ? `; --pos: ${pos}` : ''}"><div>
  ${tag ? `<span class="tag">${esc(tag)}</span>` : ''}<h1>${esc(title)}</h1>
  ${lede ? `<p class="lede">${lede}</p>` : ''}${more}
</div></header>`;
const ratesOf = (s, big = false) => (s.rates ? `<div class="rates${big ? ' big' : ''}">${[['dmg', 'Damage'], ['area', 'Area'], ['def', 'Defence'], ['mob', 'Mobility'], ['diff', 'Difficulty']].map(([k, l]) => `<div><span>${l}</span><i style="--v:${s.rates[k]}" role="img" aria-label="${s.rates[k]} of 5"></i></div>`).join('')}</div>` : '');

function page({ title, desc, path, depth, body, current, site, top = '', side = '', image = 'share.jpg' }) {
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
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Semi+Condensed:wght@400;500;600;700&family=Cormorant+Garamond:ital,wght@1,600;1,700&display=swap" rel="stylesheet">
<style>${CSS}</style>
</head>
<body>
<nav class="bar" aria-label="Site">
  <a class="name" href="${up}about/">Afterwish</a>
  ${nav.map(([href, label, id]) => `<a href="${up}${href}"${current === id ? ' aria-current="page"' : ''}>${label}</a>`).join('\n  ')}
  <a class="play" href="${up}">Play</a>
</nav>
${top}
${side ? `<div class="wiki">\n${side}\n<main>\n${body}\n</main>\n</div>` : body.includes('<main') ? body : `<main>\n${body}\n</main>`}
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
  <img src="${up}icons/${esc(s.icon)}.webp" alt="" loading="lazy" width="54" height="54">
  <div class="top"><b>${esc(s.name)}</b>${s.key ? ` <kbd>${esc(s.key)}</kbd>` : ''}<span class="meta">${esc(s.kind)}, from level ${s.unlock}${s.cd ? `, every ${s.cd} s` : ''}</span></div>
  <p>${esc(s.desc)}</p>${s.rule ? `\n  <p class="why">${esc(s.rule)}</p>` : ''}
</div>`;
const table = (head, rows) => `<div class="tbl"><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>\n${rows.join('\n')}\n</table></div>`;

export function writeSite({ out = 'dist', version = '' } = {}) {
  const site = existsSync('src/pages/site.json') ? JSON.parse(readFileSync('src/pages/site.json', 'utf8')) : {};
  const D = siteData();
  const put = (path, html) => { const f = `${out}/${path}`; mkdirSync(f.slice(0, f.lastIndexOf('/')), { recursive: true }); writeFileSync(f, html); };
  const notes = existsSync(`${out}/notes.json`) ? JSON.parse(readFileSync(`${out}/notes.json`, 'utf8')) : [];
  const films = (site.films || []).filter((f) => f && (f.youtube || f.file));
  const filmBox = (f) => f.youtube
    ? `<div class="film"><iframe src="https://www.youtube-nocookie.com/embed/${esc(f.youtube)}" title="${esc(f.title)}" loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
    : `<div class="film"><video controls preload="none" playsinline poster="../${esc(f.poster || 'share.jpg')}" src="../${esc(f.file)}"></video></div>`;
  const twelve = D.classes.flatMap((c) => c.specs.map((id) => D.specs.find((x) => x.id === id))); // by class: the Warrior's three, the Archer's ...
  const whoCard = (s, href) => `<a class="who-card" href="${href}" style="--acc: ${esc(s.accent)}"><div class="face"><img src="../portraits/class/${esc(s.id)}.webp" alt="" loading="lazy"></div><div class="in"><h3>${esc(s.name)}</h3><div class="role">${esc(s.clsName)} · ${esc(s.role)}</div><p>${esc(s.blurb)}</p>${ratesOf(s)}</div></a>`;
  const landPic = (r) => `<div class="pic"><img src="../art/${esc(r.art)}.webp" alt="" loading="lazy"><div>${r.band ? `<span class="lv">Levels ${r.band[0]} to ${r.band[1]}</span>` : ''}<h3>${esc(r.name)}</h3></div></div>`;

  // ---- the game's own page
  const subNames = D.specs.map((s) => s.name);
  put('about/index.html', page({
    site, depth: 1, current: 'about', title: 'Afterwish: a free action MMO in your browser',
    desc: `Read the wind-up, parry the blow, break the boss. ${D.specs.length} subclasses, ${D.rooms.length + 5} bosses, one world shared with other players. Free, in your browser.`,
    top: banner({ art: ART.about, tall: true, pos: '30%', title: 'Afterwish', lede: 'A free action MMO you play in your browser. Clear a field in one cast, parry the blow, break the boss.', more: `\n  <a class="cta" href="../">Play now, free</a><a class="cta quiet" href="../wiki/">Read the wiki</a>` }),
    body: `<main>
${films.length ? `<h2>${esc(films[0].title)}</h2>\n${filmBox(films[0])}` : ''}
<h2>${D.specs.length} ways to fight</h2>
<p>${D.classes.length} classes, and each one splits three ways: ${esc(subNames.slice(0, 5).join(', '))} and ${subNames.length - 5} more. Each has a rule of its own that changes how you play it, not only bigger numbers.</p>
<div class="strip">${twelve.map((s) => `<a href="../wiki/${s.id}.html" style="--acc: ${esc(s.accent)}"><img src="../portraits/class/${esc(s.id)}.webp" alt="" loading="lazy"><b>${esc(s.name)}</b></a>`).join('')}</div>
<div class="pair">
  <div><h2>Every hit is yours to answer</h2>
  <p>Enemies show what is coming before it lands. Parry at the last moment and the boss staggers. Miss, and you learn the timing for next time. A boss fight gives you ${LIVES.n} lives and a grade from D to S at the end.</p>
  <p><a href="../wiki/bosses.html">How boss fights work</a></p></div>
  <img src="../art/boss_unmade.webp" alt="The Unmade, one of the bosses, in a ruined hall" loading="lazy">
</div>
<div class="pair">
  <img src="../art/hounds.webp" alt="Four adventurers around a tavern table with a map" loading="lazy">
  <div><h2>One world, other players in it</h2>
  <p>Meet people in Haven, party up for bosses, trade at the auction, wear the week's World Boss down together, and see where you stand on the <a href="../rankings/">Rankings</a>. Your hero is saved on the server, and the game is the same for everyone: nothing that makes you stronger is sold.</p></div>
</div>
<h2>Where the road goes</h2>
<p>Level 1 to 200 across ${D.regions.length} regions, each with its own town, enemies and gear set.</p>
<div class="pics">${D.regions.slice(0, 6).map(landPic).join('')}</div>
<p><a href="../wiki/world.html">All ${D.regions.length} regions</a></p>
${films.length > 1 ? `<h2>More to watch</h2>\n<div class="films">${films.slice(1).map((f) => `<div>${filmBox(f)}<h3>${esc(f.title)}</h3></div>`).join('\n')}</div>` : ''}
${films.length && site.filmsCredit ? `<p class="soft">All footage is real gameplay. ${esc(site.filmsCredit)}</p>` : ''}
${notes.length ? `<h2>Newest changes</h2>\n<ul class="news">${notes.slice(0, 5).map((n) => `<li>${esc(n.title || n.name || '')}${n.version ? ` <span class="soft">(${esc(n.version)})</span>` : ''}</li>`).join('')}</ul>` : ''}
</main>
<section class="close" style="--art: url('../art/${ART.close}.webp')">
  <h2>Start in a minute</h2>
  <p>No download and no payment. Open the game, sign in so your hero is saved, and pick a path. It runs in Chrome, Edge and Firefox on a computer with a keyboard and mouse.</p>
  <a class="cta" href="../">Play now, free</a>
  <p class="soft">Afterwish is in early development: one developer, updated often. Version ${esc(version)}.</p>
</section>`,
  }));

  // ---- the studio's page
  put('studio/index.html', page({
    site, depth: 1, current: 'studio', title: `${site.studio || 'STUNNED Games'}: games made to be played together`,
    desc: 'A small independent studio. Our first game is Afterwish, a free action MMO in your browser.',
    top: banner({ art: ART.studio, pos: '45%', title: site.studio || 'STUNNED Games', lede: 'A small independent studio making games that are fair to the people who play them.' }),
    body: `<h2>Our game</h2>
<div class="pair" style="margin-top: 1.2rem">
  <a href="../about/"><img src="../art/heroes_four.webp" alt="Afterwish: four heroes around a campfire"></a>
  <div><h3 style="margin-top: 0; font-size: 1.6rem"><a href="../about/">Afterwish</a></h3>
  <p>A free action MMO in your browser. Clear a field in one cast, parry bosses, climb to level 200, and play in one world with everyone else.</p>
  <a class="cta" href="../">Play</a><a class="cta quiet" href="../about/">About the game</a></div>
</div>
<h2>What we promise</h2>
<ul class="cards">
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
    site, depth: 1, current: 'rankings', title: 'Rankings | Afterwish',
    desc: 'Where every hero in Afterwish stands: Combat Power, highest floor, boss clears and level.',
    top: banner({ art: ART.rankings, pos: '40%', title: 'Rankings', lede: 'The first 50 heroes on the server world. Play online and your hero is listed as soon as it is saved.' }),
    body: `<p id="rk-pick" role="group" aria-label="Order by"><button type="button" class="cta quiet" data-by="cp" aria-pressed="true">Combat Power</button><button type="button" class="cta quiet" data-by="realm" aria-pressed="false">Highest floor</button><button type="button" class="cta quiet" data-by="boss" aria-pressed="false">Boss clears</button><button type="button" class="cta quiet" data-by="level" aria-pressed="false">Level</button></p>
<div id="rk-out" aria-live="polite"><p class="soft">Reading the Rankings…</p></div>
<noscript><p>The Rankings need JavaScript, or open them inside the game.</p></noscript>
<style>#rk-pick .cta { margin-top: 0; padding: 0.5rem 1.1rem; font-size: 1.02rem; cursor: pointer; font-family: inherit; } #rk-pick [aria-pressed="true"] { background: linear-gradient(#ffd067, #ea8d2c); color: #2b1a02; } #rk-out { max-width: 62rem; } #rk-out tr.top td { font-size: 1.12rem; } #rk-out tr.top td:first-child { color: var(--gold); font-weight: 700; }</style>
<script>
(() => {
  const SERVER = ${JSON.stringify(/^https:\/\//.test(site.server || '') ? site.server : '')}, CLS = ${JSON.stringify(clsNames)}, SPEC = ${JSON.stringify(specNames)}, BOSS = ${JSON.stringify(Object.fromEntries(Object.keys(BOSS_HALL).map((id) => [id, BOSS_HALL[id].name])))};
  const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
  const out = document.getElementById('rk-out'), esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const big = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'K' : String(n));
  async function load(by) {
    for (const b of document.querySelectorAll('#rk-pick button')) b.setAttribute('aria-pressed', b.dataset.by === by ? 'true' : 'false');
    if (!SERVER) { out.innerHTML = '<p class="soft">The Rankings are shown inside the game.</p>'; return; }
    try {
      const r = await fetch(SERVER + '/ladder?by=' + by), j = await r.json();
      if (!j.rows || !j.rows.length) { out.innerHTML = '<p>Nobody is listed yet. <a href="../">Be the first.</a></p>'; return; }
      const extraH = by === 'realm' ? '<th>Floor</th><th>Best time</th>' : by === 'boss' ? '<th>Strongest boss beaten</th><th>Best time</th>' : '';
      const extra = (x) => (by === 'realm' ? '<td class="n">' + (x.realm ? x.realm[0] : '–') + '</td><td class="n">' + (x.realm && x.realm[1] > 0 ? clock(x.realm[1]) : '–') + '</td>' : by === 'boss' ? '<td>' + (x.boss ? esc((BOSS[x.boss[2]] || x.boss[2]) + (x.boss[3] ? ' (Hard)' : '')) : '–') + '</td><td class="n">' + (x.boss ? clock(x.boss[1]) : '–') + '</td>' : '');
      out.innerHTML = '<div class="tbl"><table><tr><th>#</th><th>Hero</th><th>Class</th>' + extraH + '<th>Level</th><th>Combat Power</th></tr>' + j.rows.map((x) => '<tr' + (x.place <= 3 ? ' class="top"' : '') + '><td class="n">' + x.place + '</td><td><b>' + esc(x.name) + '</b></td><td>' + esc(SPEC[x.spec] || CLS[x.cls] || '') + '</td>' + extra(x) + '<td class="n">' + x.level + '</td><td class="n">' + (x.cp ? big(x.cp) : '–') + '</td></tr>').join('') + '</table></div>';
    } catch (e) { out.innerHTML = '<p>The server world could not be reached just now. The Rankings are also inside the game.</p>'; }
  }
  document.getElementById('rk-pick').addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) load(b.dataset.by); });
  load('cp');
})();
</script>`,
  }));

  // ---- the wiki
  const SECTIONS = [['index.html', 'Wiki home'], ['start.html', 'Start here'], ['classes.html', 'Classes'], ['stories.html', 'Class stories'], ['bosses.html', 'Bosses'], ['spirit.html', 'The Sleeping Blade'], ['starlit.html', 'Starlit maps'], ['world.html', 'World'], ['gear.html', 'Gear'], ['systems.html', 'Systems']];
  const sideNav = (path) => `<nav class="side" aria-label="Wiki">${SECTIONS.map(([href, label]) => `<a href="${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a>${href === 'classes.html' && (path === 'classes.html' || D.specs.some((s) => `${s.id}.html` === path)) ? twelve.map((s) => `<a class="sub" href="${s.id}.html"${`${s.id}.html` === path ? ' aria-current="page"' : ''}>${esc(s.name)}</a>`).join('') : href === 'stories.html' && /^stor(ies|y-)/.test(path) ? D.classes.filter((c) => ORIGINS[c.id]).map((c) => `<a class="sub" href="story-${c.id}.html"${`story-${c.id}.html` === path ? ' aria-current="page"' : ''}>${esc(c.name)}: ${esc(ORIGINS[c.id].name)}</a>`).join('') : ''}`).join('')}</nav>`;
  const wiki = (path, title, desc, top, body) => put(`wiki/${path}`, page({ site, depth: 1, current: 'wiki', title: `${title} | Afterwish wiki`, desc, top, side: sideNav(path), body }));
  const tile = (href, art, title, line) => `<a class="pic" href="${href}"><img src="../art/${art}.webp" alt="" loading="lazy"><div><h3>${title}</h3><p>${line}</p></div></a>`;
  wiki('index.html', 'Afterwish wiki', 'Classes, skills, bosses, regions and gear, written from the game\'s own data.',
    banner({ art: ART.wiki, title: 'Afterwish wiki', lede: `Written from the game's own data each time the game updates, so it is never out of date. Version ${esc(version)}.` }),
    `<div class="pics tallish">
  ${tile('start.html', ART.start, 'Start here', 'Your first hour in six steps.')}
  ${tile('classes.html', ART.classes, 'Classes', `${D.classes.length} classes, ${D.specs.length} subclasses, every skill.`)}
  ${tile('stories.html', 'keep_plaza', 'Class stories', 'A different first story for each class.')}
  ${tile('bosses.html', ART.bosses, 'Bosses', 'Lives, grades, and what each boss does.')}
  ${tile('spirit.html', ART.spirit, 'The Sleeping Blade', `A dungeon of ${FLOORS.n} floors, alone against the clock.`)}
  ${tile('starlit.html', ART.starlit, 'Starlit maps', 'Thicker packs and half again the EXP, for gear that shines.')}
  ${tile('world.html', ART.world, 'World', `${D.regions.length} regions and their levels.`)}
  ${tile('gear.html', ART.gear, 'Gear', 'Sets, rarities, potential and how to upgrade.')}
  ${tile('systems.html', ART.systems, 'Systems', `${D.systems.length} systems, one line each.`)}
</div>
<h2>The twelve paths</h2>
<div class="strip">${twelve.map((s) => `<a href="${s.id}.html" style="--acc: ${esc(s.accent)}"><img src="../portraits/class/${esc(s.id)}.webp" alt="" loading="lazy"><b>${esc(s.name)}</b></a>`).join('')}</div>`);
  wiki('start.html', 'Start here', 'Your first hour in Afterwish in six steps.',
    banner({ art: ART.start, pos: '55%', title: 'Start here', lede: 'Six things to know. The game teaches each one as you reach it, and every lesson can be skipped.' }),
    `<ol class="steps">
<li><h3>Move and fight</h3><p>Right-click to walk. Right-click an enemy to attack it. <kbd>Q</kbd> <kbd>W</kbd> <kbd>E</kbd> <kbd>R</kbd> are your skills, aimed at the cursor.</p></li>
<li><h3>Parry</h3><p>Press <kbd>Space</kbd> just before a blow lands. The enemy staggers and you take nothing. A red wind-up cannot be parried: step out of it.</p></li>
<li><h3>Follow the gold quest</h3><p>The quest list on the right always shows one next step. <b>Walk there</b> takes you to it.</p></li>
<li><h3>Your path at level 30</h3><p>You choose your subclass when you make your hero, and your instructor's trial at level 30 makes you one. <a href="classes.html">Compare the twelve.</a></p></li>
<li><h3>Wear what drops</h3><p>Open the bag with <kbd>Tab</kbd>. A green arrow means better than what you wear. Auto Assign puts your stat points where they help most.</p></li>
<li><h3>Fight the Warden</h3><p>The first boss waits near level 40. You have ${LIVES.n} lives. Read <a href="bosses.html">how boss fights work</a> first if you like.</p></li>
</ol>
<h2>Keys worth knowing</h2>
${table(['Key', 'Opens'], [['Tab', 'Bag and gear'], ['L', 'Skills'], ['J', 'Journal and quests'], ['M', 'Map'], ['H', 'Guide: where to level, what is next'], ['Esc', 'Closes any window']].map(([k, w]) => `<tr><td><kbd>${k}</kbd></td><td>${w}</td></tr>`))}`);
  wiki('classes.html', 'Classes', `All ${D.specs.length} subclasses of Afterwish and what makes each one different.`,
    banner({ art: ART.classes, pos: '30%', title: 'Classes', lede: `${D.classes.length} classes, three paths each. You choose your path when you make your hero; jobs come at levels ${JOB_LEVELS.join(', ')} and 200, each adding skills.` }),
    D.classes.map((c) => `<h2>${esc(c.name)}</h2><p>${esc(c.blurb)}</p>
<div class="heroes">${c.specs.map((id) => whoCard(D.specs.find((x) => x.id === id), `${id}.html`)).join('')}</div>`).join('\n'));
  for (const s of D.specs) {
    wiki(`${s.id}.html`, s.name, `${s.name}, a ${s.clsName} subclass in Afterwish: its rule and every skill.`,
      `<header class="banner who" style="--acc: ${esc(s.accent)}"><img src="../portraits/class/large/${esc(s.id)}.webp" alt=""><div>
  <span class="tag">${esc(s.clsName)} · ${esc(s.role)}</span><h1>${esc(s.name)}</h1>
  <p class="lede">${esc(s.blurb)}</p>
</div></header>`,
      `<div style="--acc: ${esc(s.accent)}">
${ratesOf(s, true)}
${s.perk ? `<div class="rule"><h2>Its rule: ${esc(s.perk.name)}</h2><p>${esc(s.perk.desc)}</p></div>` : ''}
<h2>Skills, in the order you get them</h2>
<div class="skills">
${s.kit.map((k) => skillRow(k, '../')).join('\n')}
</div>
<p style="margin-top: 2rem"><a href="classes.html">All classes</a></p>
</div>`);
  }
  // ---- (2.30.0) the class origins: a page each, told from the quests themselves. Ko Ko: "i want a story wiki for each
  // different class with different starting story quests". What people say is behind a fold, for those who would rather
  // hear it in the game; nothing goes further than the origin does.
  const ACC = { mender: '#5ab8a8', whalesinger: '#6ad8f0', soulstitcher: '#ff7a96', dawnwing: '#ffd070', warrior: '#ff6a4d', archer: '#ffb53a', rogue: '#b48cff', mage: '#6fd0ff' };
  const who = (id) => `${esc(NPCS[id].name)}${NPCS[id].role ? `, ${esc(NPCS[id].role.split(' · ')[0].replace(/^[A-Z]/, (ch) => ch.toLowerCase()))}` : ''}`;
  const whereIs = (id) => (NPCS[id].map ? MAPS[NPCS[id].map].name : 'Haven');
  const twistSays = (t) => !t ? '' : t.kind === 'parry' ? ` Turn ${t.n === 1 ? 'one of their blows' : `${t.n} of their blows`} aside with a parry.` : t.kind === 'riposte' ? ` Finish ${t.n === 1 ? 'one' : t.n} of them with the answer to a parry.` : t.kind === 'many' ? ` Catch ${t.k} of them with one skill${t.n > 1 ? `, ${t.n} times` : ''}.` : t.kind === 'streak' ? ` Put ${t.k} down in a row, each within ${t.gap} seconds of the last.` : t.kind === 'leader' ? ` Partway through, <b>${esc(t.name)}</b> comes${t.affix && AFFIXES[t.affix] ? ` (${esc(AFFIXES[t.affix].name)}: ${esc(AFFIXES[t.affix].desc.charAt(0).toLowerCase() + AFFIXES[t.affix].desc.slice(1))})` : ''}` : '';
  const goalSays = (q) => { const g = q.goal; return g.sign ? `Find and read <b>${esc(SIGNS[g.sign].title.replace(/^(The|A) /, (a) => a.toLowerCase()))}</b>, a glimmer on ${esc(MAPS[SIGNS[g.sign].map].name)}.` : g.gather ? `Bring back ${g.gather} × ${esc(g.item)}, carried by the ${esc(ENEMIES[g.enemy].name)}s of ${esc(MAPS[g.map].name)}.` : `Put down ${g.kill} ${g.enemy ? `${esc(ENEMIES[g.enemy].name)}s` : 'of whatever walks'} on ${esc(MAPS[g.map].name)}.${twistSays(q.twist)}`; };
  const paySays = (r, last, T) => [r.exp ? `${r.exp} of a level's experience` : '', r.gold ? `${r.gold} gold` : '', r.item ? `a piece of gear for your ${esc(r.slot === 'helm' ? 'head' : r.slot)}` : '', r.tickets ? `${r.tickets} ticket` : '', last && T ? `the title <b>${esc(T.name)}</b>` : ''].filter(Boolean).join(', ');
  const stories = D.classes.filter((c) => ORIGINS[c.id]);
  wiki('stories.html', 'Class stories', 'Each class of Afterwish begins with a story of its own: five quests in Haven that tell why you fight the way you do.',
    banner({ art: 'keep_plaza', pos: '40%', title: 'Class stories', lede: 'Every class begins with its own story: what you did in Haven before the road, and why you fight the way you do. Five quests each, the same pay in every class, and all four lead to the same place.' }),
    `<div class="heroes">${stories.map((c) => `<a class="who-card" href="story-${c.id}.html" style="--acc: ${ACC[c.id]}"><div class="face"><img src="../portraits/class/${c.id}.webp" alt="" loading="lazy"></div><div class="in"><h3>${esc(ORIGINS[c.id].name)}</h3><div class="role">${esc(c.name)}</div><p>${esc(ORIGINS[c.id].lede)}</p></div></a>`).join('')}</div>
<h2>How they work</h2>
<ul class="cards">
<li><b>Yours from the first minute.</b> The first quest is offered as soon as the opening ends, beside Elder Wren's. Look for <b>Your Own Story</b> in the quest list.</li>
<li><b>Levels 1 to 9.</b> Five quests, at levels 1, 3, 5, 7 and 9. The third teaches the skill your class's First Job tests at level 10.</li>
<li><b>The same pay for everyone.</b> Step for step, every class's story asks the same and pays the same. The last one earns a title only that class can wear.</li>
<li><b>Never too late.</b> A hero made before these existed can still play their class's story at any level.</li>
</ul>`);
  for (const c of stories) {
    const O = ORIGINS[c.id], T = TITLES.find((t) => t.id === O.title);
    wiki(`story-${c.id}.html`, `${O.name}: the ${c.name}'s story`, `${O.name}, the ${c.name}'s own first story in Afterwish: five quests in Haven, who gives them and what they pay.`,
      `<header class="banner who" style="--acc: ${ACC[c.id]}"><img src="../portraits/class/large/${c.id}.webp" alt=""><div>
  <span class="tag">${esc(c.name)} · levels 1 to 9</span><h1>${esc(O.name)}</h1>
  <p class="lede">${esc(O.lede)}</p>
</div></header>`,
      `<div style="--acc: ${ACC[c.id]}">
<div class="rule"><h2>Before the road</h2><p>${esc(O.about)}</p></div>
<h2>The people in it</h2>
${table(['Who', 'Where'], O.people.map((id) => `<tr><td><b>${who(id)}</b></td><td>${esc(whereIs(id))}</td></tr>`))}
<h2>The five quests</h2>
<ol class="tale">
${O.quests.map((id, i) => { const q = QUESTS[id]; return `<li><h3>${esc(q.name)}</h3><p class="from">Level ${q.level} · from ${esc(NPCS[q.giver].name)}, ${esc(whereIs(q.giver))}</p>
<p class="do">${goalSays(q)}</p><p class="pay">Pays: ${paySays(q.reward, i === O.quests.length - 1, T)}.</p>
<details><summary>What ${esc(NPCS[q.giver].name)} says</summary><blockquote><b>Asking</b>${esc(q.offer)}</blockquote><blockquote><b>Afterwards</b>${esc(q.done)}</blockquote></details></li>`; }).join('\n')}
</ol>
<div class="rule"><h2>Where it leads</h2><p>At level 10 Elder Wren tells you there is somebody by the well, come a long way to see you. By then you have a fair idea that somebody has been watching. That is the First Job, and from there every class walks the same road up the mountain.</p></div>
<p style="margin-top: 2rem"><a href="stories.html">All four stories</a> · <a href="classes.html">Classes</a></p>
</div>`);
  }
  const road = D.rooms.filter((r) => r.road), later = D.rooms.filter((r) => !r.road);
  const mechLine = { channel: 'Channels a great attack: hit it hard enough in time to break the cast.', ward: 'Raises wards: break them before you can hurt it again.', haven: 'Marks one safe circle: stand in it before the blast.' };
  wiki('bosses.html', 'Bosses', 'How boss fights work in Afterwish: lives, the Break, grades, and each boss.',
    banner({ art: ART.bosses, pos: '40%', title: 'Bosses', lede: `A boss has a room of its own. You get ${LIVES.n} lives for the fight, and a grade when it ends.` }),
    `<h2>How a fight works</h2>
<ul class="cards">
  <li><b>Wind-ups.</b> Every attack shows where it will land. Gold can be parried with <kbd>Space</kbd>. Red cannot: move.</li>
  <li><b>The Break.</b> Parries and heavy hits fill the bar under the boss's health. Fill it and the boss is stunned and takes more damage.</li>
  <li><b>Phases.</b> The health bar is marked where the fight changes. The boss tells you when it does.</li>
  <li><b>Its own mechanic.</b> Each boss has one thing only it does. The table says what.</li>
  <li><b>Grades.</b> ${GRADES.map((g) => g.g).join(', ')}. No lives lost and few heavy hits taken earns the best.</li>
</ul>
<h2>Four difficulties</h2>
<p>Every boss with a room can be fought on four. Press <kbd>K</kbd> for the Bosses window, or walk up to the boss's door and choose there. The story counts a win on any of them.</p>
${table(['Difficulty', 'Its health', 'Its damage', 'Opens', 'Gear for a win'], BOSS_DIFF_IDS.map((id) => { const B = BOSS_DIFF[id], P = LAIR_PAY[id]; return `<tr><td><b style="color: ${B.colour}">${esc(B.name)}</b></td><td class="n">×${B.hp}</td><td class="n">×${B.dmg}</td><td>${B.after ? `After a win on ${esc(BOSS_DIFF[B.after].name)}` : 'With the boss'}</td><td>${P.pieces[0] === P.pieces[1] ? P.pieces[0] : `${P.pieces[0]} or ${P.pieces[1]}`} ${P.pieces[1] > 1 ? 'pieces' : 'piece'}, once a ${P.every}</td></tr>`; }))}
<h2>The World Boss</h2>
<p>One boss a week that every player wears down together, at the Echo Ring in Haven from level ${WORLD.minLevel}. A strike lasts ${Math.floor(WORLD.secs / 60)}:${String(WORLD.secs % 60).padStart(2, '0')} at your own level. Every bar you break is 100 points, whatever your level, and ${WORLD.strikes} strikes a day count.</p>
${table(['Your points this week', 'Chest'], [...WORLD.tiers.map((t, i) => `<tr><td class="n">${t.toLocaleString('en-US')}</td><td>${WORLD.pay[i].shards} starglass shards${WORLD.pay[i].prism ? ', a Dull Prism' : ''}${WORLD.pay[i].glass ? ', a Wishglass (a Dull Prism below level 100)' : ''}</td></tr>`), `<tr><td>The pool is full</td><td>${WORLD.felled.shards} shards and ${WORLD.felled.prism} Dull Prisms, for everyone who gave ${WORLD.minShare} points</td></tr>`])}
<h2>The road's bosses</h2>
${table(['Boss', 'Level', 'Room', 'Its mechanic'], road.map((r) => `<tr><td><b>${esc(r.boss)}</b></td><td class="n">${r.level}</td><td>${esc(r.room)}</td><td>${r.mech ? `<b>${esc(r.mech)}.</b> ` : ''}${esc(mechLine[r.kind] || '')}</td></tr>`))}
<h2>Field bosses</h2>
<p>Great named enemies out on the side maps. Anyone on the map can join the fight.</p>
${table(['Boss', 'Region', 'Where'], D.fields.map((f) => `<tr><td><b>${esc(f.name)}</b></td><td>${esc(f.region)}</td><td>${esc(f.map)}</td></tr>`))}
<details><summary>Later bosses (names are spoilers)</summary>
${table(['Boss', 'Level', 'Room'], later.map((r) => `<tr><td>${esc(r.boss)}</td><td class="n">${r.level}</td><td>${esc(r.room)}</td></tr>`))}
</details>`);
  // (2.110.2) the Sleeping Blade, floor by floor (sim/floors.js); it told of the five halls it was before 2.107.0. Every number below is read from the game's own rules
  const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, twists = [2, 3, 4, 6, 7, 8].map((n) => floorTwist(n));
  wiki('spirit.html', 'The Sleeping Blade', `The Sleeping Blade in Afterwish: a dungeon of ${FLOORS.n} floors, played alone against the clock.`,
    banner({ art: ART.spirit, pos: '40%', title: 'The Sleeping Blade', lede: `A dungeon of ${FLOORS.n} floors, played alone. ${mmss(FLOORS.limit)} on the clock, from level ${FLOORS.minLevel}.` }),
    `<h2>How a floor works</h2>
<ul class="cards">
  <li><b>The way in.</b> The black crack in the west of Haven, or the <b>Blade</b> button under More.</li>
  <li><b>Rooms.</b> A room is empty until you walk in. Then its enemies come up in clumps. A floor is the same every time, so you can learn it.</li>
  <li><b>The gauge.</b> Every enemy you beat fills it, and a strong one counts for ${FLOORS.elite}. There are more than you need, so you can leave a room or two out.</li>
  <li><b>The boss.</b> At 100% the blade takes you to whoever waits at the end.</li>
  <li><b>The clock.</b> It starts at the first room and stops when the boss falls. If it runs out, the floor is lost. You also have ${FLOORS.lives} lives.</li>
  <li><b>Always alone.</b> The Rankings list every hero by their highest floor, then by their best time on it.</li>
</ul>
<h2>Stars</h2>
${table(['Stars', 'Finish within'], [[3, FLOORS.stars[1]], [2, FLOORS.stars[0]], [1, FLOORS.limit]].map(([s, k]) => `<tr><td class="n">${'★'.repeat(s)}</td><td class="n">${mmss(k)}</td></tr>`))}
<p>Stars from every floor add up to prizes, from ${PRIZES[0].at} stars to all ${FLOORS.n * 3}.</p>
<h2>Floors and walls</h2>
<p>Floor 1 is level ${floorLevel(1)} and floor ${FLOORS.rise} is level ${floorLevel(FLOORS.rise)}. The floors past it stay at ${FLOORS.to} and keep getting tougher. A floor never grows with you: come back stronger and it goes faster. Every fifth floor has a tougher boss, and every tenth a much tougher one. At those walls a parry fills the boss's Break twice as fast.</p>
${table(['Floors', 'Level'], [1, 10, 20, 30, 40, 50, 60].map((n) => `<tr><td class="n">${n}</td><td class="n">${floorLevel(n)}</td></tr>`))}
<h2>What you may find</h2>
<ul class="cards">
${twists.map((T) => `  <li><b>${esc(T.name)}.</b> ${esc(T.say)}</li>`).join('\n')}
</ul>
<h2>What it pays</h2>
${table(['Floor', 'With ★', 'With ★★', 'With ★★★'], [1, 10, 20, 40, 60, 80].map((n) => `<tr><td class="n">${n}</td>${[1, 2, 3].map((s) => { const y = floorPay(n, s); return `<td>${y.sand} Recasting Sand${y.starfire ? `, ${y.starfire} Starfire` : ''}</td>`; }).join('')}</tr>`))}
<p>The first ${FLOORS.daily} clears a day pay in full. After that a clear pays a third, and still counts for your stars and your best time.</p>`);
  wiki('world.html', 'World', `The ${D.regions.length} regions of Afterwish and the levels of each.`,
    banner({ art: ART.world, pos: '45%', title: 'World', lede: `${D.regions.length} regions. Each has a town, roads to level on, and a gear set of its own.` }),
    `<div class="pics tallish">${D.regions.map((r) => `<div class="pic"><img src="../art/${esc(r.art)}.webp" alt="" loading="lazy"><div>${r.band ? `<span class="lv">Levels ${r.band[0]} to ${r.band[1]}</span>` : ''}<h3>${esc(r.name)}</h3><p>${esc(r.land)}</p><p class="soft">${esc(r.maps.filter((m) => !m.boss).map((m) => m.name).join(', '))}</p></div></div>`).join('\n')}</div>`);
  wiki('starlit.html', 'Starlit maps', 'The Starlit maps of Afterwish: what Starlight is, what each map asks, and what they pay.',
    banner({ art: ART.starlit, pos: '45%', title: 'Starlit maps', lede: `${STARLIT_IDS.length} places in the Far Lands where the star\'s light still falls.` }),
    `<h2>Starlight</h2>
<p>Every upgrade on what you wear is one Starlight. Five pieces at +6 are 30. It is under your Combat Power in the Inventory.</p>
<h2>The maps</h2>
${table(['Map', 'Levels', 'Starlight asked', 'What lies there'], STARLIT_IDS.map((id) => `<tr><td><b>${esc(GAME_MAPS[id].name)}</b></td><td class="n">${GAME_MAPS[id].level} to ${GAME_MAPS[id].level + GAME_MAPS[id].levelSpan}</td><td class="n">${GAME_MAPS[id].starlit}</td><td>${esc(GAME_MAPS[id].blurb)}</td></tr>`))}
<h2>With enough, and without</h2>
${table(['Starlight, where 40 is asked', 'Your damage', 'Damage you take', 'EXP'], starlitSteps(40).map((r, i) => `<tr><td class="n">${r.from}${i ? '' : ' or more'}</td><td class="n">${Math.round(r.dealt * 100)}%</td><td class="n">${Math.round(r.taken * 100)}%</td><td class="n">${r.exp > 1 ? `×${r.exp}` : '×1'}</td></tr>`))}
<p>More enemies stand on a Starlit map than anywhere else on the road (${STARLIT.spawns} camps, where other maps of the Far Lands have 18). Nothing in the story needs one.</p>`);
  wiki('gear.html', 'Gear', 'Gear in Afterwish: slots, sets by level, rarities, potential and prisms.',
    banner({ art: ART.gear, pos: '35%', title: 'Gear', lede: `${GEAR_SLOTS.length} slots: ${esc(GEAR_SLOTS.map((s) => (s === 'chest' ? 'armor' : s)).join(', '))}. A set is the same strength for every class.` }),
    `<h2>Sets by level</h2>
${table(['From level', 'Set', 'Found in'], D.sets.map((s) => `<tr><td class="n">${s.tier}</td><td><b>${esc(s.name)}</b></td><td>${esc(s.area)}</td></tr>`))}
<h2>Where gear comes from</h2>
<ul class="cards">
  <li><b>Bosses</b> give the best of each level: one or two pieces the first time you beat each one in a day.</li>
  <li><b>Bastian</b>, the smith in your Wishkeep, makes it from Ore. His trade\'s level decides how high.</li>
  <li><b>Crake</b>, in Haven, trades it for the Boss Hall\'s fragments and coins. Eternal gear comes only from him.</li>
  <li><b>Quests</b> and ordinary enemies give the rest, to carry you between bosses.</li>
</ul>
<h2>The anvil</h2>
<p>Each pass adds one level to a piece and makes all its stats stronger. To +10 it always lands. Past that it can fail, and the odds are shown first. Every upgrade is also one <a href="starlit.html">Starlight</a>.</p>
<h2>Rarities</h2>
<p>A piece's level is what makes it strong. Its rarity is how good its flames are: bonus stats, six stars at the most. Recasting Sand and Starfire roll them again.</p>
${table(['Rarity'], RARITIES.map((r) => `<tr><td><span class="dot" style="background: ${esc(r.color)}"></span>${esc(r.name)}</td></tr>`))}
<h2>Potential</h2>
<p>Gear can carry up to three potential lines. Their grade decides how strong the lines can be.</p>
${table(['Grade'], POT_GRADES.filter(Boolean).map((g) => `<tr><td><span class="dot" style="background: ${esc(g.color)}"></span>${esc(g.name)}</td></tr>`))}
<h3>Prisms reroll the lines</h3>
${table(['Prism', 'Comes from'], Object.values(CUBES).map((c) => `<tr><td><span class="dot" style="background: ${esc(c.color)}"></span>${esc(c.name)}</td><td>${esc(c.from)}</td></tr>`))}
<h2>Your stats</h2>
<p>Each level gives five stat points. To level 10 they place themselves; after that, Auto Assign puts them in your class's main stat. Gear adds to the same stats, and a set gives every class the same strength.</p>`);
  wiki('systems.html', 'Systems', 'Every system in Afterwish in one line each.',
    banner({ art: ART.systems, pos: '30%', title: 'Systems', lede: 'Each of these has a short lesson in the game the first time you meet it. You can skip any of them and replay it from the guide (<kbd>H</kbd>).' }),
    table(['System', 'What it is'], D.systems.map((s) => `<tr><td><b>${esc(s.name)}</b></td><td>${esc(s.about)}</td></tr>`)));
  return { pages: 9 /* (2.59.0) the Starlit maps */ + D.specs.length + 3 + 1 + stories.length, data: D }; // (2.21.0) and the Spirit Realm's page; (2.30.0) and the class stories: their index and a page each
}

if (process.argv[1] && process.argv[1].endsWith('site.mjs')) {
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
  const r = writeSite({ version });
  console.log(`site: ${r.pages} pages (${r.data.specs.length} subclasses, ${r.data.rooms.length} boss rooms, ${r.data.regions.length} regions)`);
}
