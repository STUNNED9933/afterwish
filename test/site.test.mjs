// (2.20.0) The website beside the game (tools/site.mjs): the game's page, the studio's page, the Rankings and the wiki,
// written from the game's data. What is checked: every page is whole, every picture it shows exists, every subclass
// and skill is there, and the story's own bosses are not named. Run with: node test/site.test.mjs
import './helpers/legacy-skills.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeSite, siteData } from '../tools/site.mjs';
import { SPECS } from '../src/sim/talents.js';
import { ENEMIES } from '../src/sim/defs.js';
import { MAPS } from '../src/sim/maps.js';

let pass = 0, failed = 0;
function check(name, ok, info = '') { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } }
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-site-'));
const r = writeSite({ out, version: '9.9.9' });
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); } })(out);
const html = Object.fromEntries(files.map((f) => [path.relative(out, f), fs.readFileSync(f, 'utf8')]));
check('the pages are written', files.length === r.pages && !!html['about/index.html'] && !!html['studio/index.html'] && !!html['rankings/index.html'] && !!html['wiki/index.html'], `${files.length} of ${r.pages}`);
check('no page has a hole in it', Object.entries(html).every(([, h]) => !/undefined|\[object |NaN|>null</.test(h)), Object.entries(html).filter(([, h]) => /undefined|\[object |NaN|>null</.test(h)).map(([k]) => k).join());
check('every page has a title, a description and the way back to the game', Object.values(html).every((h) => /<title>[^<]{8,}<\/title>/.test(h) && /<meta name="description" content="[^"]{20,}"/.test(h) && /class="play" href="(\.\.\/)+"/.test(h)));
// every picture a page shows is one the game ships
const have = (dir, ext) => new Set(fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(ext)).map((f) => f.slice(0, -ext.length)) : []);
const icons = have('assets/icons', '.webp'), iconsDist = have('dist/icons', '.webp'), art = have('dist/art', '.webp');
const used = (rx) => [...new Set(Object.values(html).flatMap((h) => [...h.matchAll(rx)].map((m) => m[1])))];
if (iconsDist.size) check('every skill icon exists', used(/icons\/([a-z0-9_]+)\.webp/g).every((i) => iconsDist.has(i) || icons.has(i)), used(/icons\/([a-z0-9_]+)\.webp/g).filter((i) => !iconsDist.has(i) && !icons.has(i)).join());
if (art.size) check('every painting exists', used(/art\/([a-z0-9_]+)\.webp/g).every((i) => art.has(i)), used(/art\/([a-z0-9_]+)\.webp/g).filter((i) => !art.has(i)).join());
// the classes
const D = siteData();
check('every subclass has its page, with its rule and at least twelve skills', Object.keys(SPECS).every((id) => html[`wiki/${id}.html`] && html[`wiki/${id}.html`].includes(SPECS[id].name) && (html[`wiki/${id}.html`].match(/class="skill"/g) || []).length >= 12), Object.keys(SPECS).filter((id) => !html[`wiki/${id}.html`] || (html[`wiki/${id}.html`].match(/class="skill"/g) || []).length < 12).join());
check('a skill is listed once, under its own name', D.specs.every((s) => new Set(s.kit.map((k) => k.slot)).size === s.kit.length && s.kit.every((k) => k.name && k.desc)));
// no spoilers: the story's own bosses are named nowhere on the site
const hidden = ['starwell', 'tear', 'lastmoment', 'holding', 'throne'].map((id) => ENEMIES[MAPS[id].boss].name);
const road = ['boss', 'boss2', 'boss3'].map((b) => ENEMIES[b].name);
const named = (n) => new RegExp(`<td>(<b>)?${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(</b>)?</td>`);
check('the story\'s own bosses are not listed', hidden.every((n) => !named(n).test(html['wiki/bosses.html'])), hidden.filter((n) => named(n).test(html['wiki/bosses.html'])).join());
check('the road\'s bosses are, with what each one does', road.every((n) => html['wiki/bosses.html'].includes(`<b>${n}</b>`)));
check('(2.110.2) the Sleeping Blade has its page, from the game\'s own numbers, and the Rankings its boards', /Sleeping Blade/.test(html['wiki/spirit.html'] || '') && /5:00/.test(html['wiki/spirit.html']) && /A dungeon of 100 floors/.test(html['wiki/spirit.html']) && /data-by="realm"/.test(html['rankings/index.html']) && /data-by="boss"/.test(html['rankings/index.html']));
check('later bosses sit behind a fold', /<details><summary>Later bosses/.test(html['wiki/bosses.html']));
check('the Rankings page asks the server world, and says so when it cannot', /\/ladder\?by=/.test(html['rankings/index.html']) && /could not be reached/.test(html['rankings/index.html']));
check('nothing is escaped twice or left raw', Object.values(html).every((h) => !/&amp;(amp|lt|gt|quot);/.test(h)));
console.log(`${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
