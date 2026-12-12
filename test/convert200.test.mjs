// The plan for the one conversion (src/sim/convert200.js) and its dry run (tools/convert/dryrun.mjs). Nothing in the
// game uses either: these checks keep the plan honest (it does what the redesign doc says) until Ko Ko has read the
// report and said yes.
//   node test/convert200.test.mjs
import fs from 'node:fs';
import { convert200, previewToday, levelAfter, legacyFor, wishPointsOf, WISH_PER_LEVEL, LEGACY, CAP_200 } from '../src/sim/convert200.js';
import { examples, report, markdown } from '../tools/convert/dryrun.mjs';
import { World } from '../src/sim/world.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra !== '' ? '  ' + extra : '')); } };

// ---- nothing in the game uses it
{
  const used = [];
  const walk = (dir) => { for (const f of fs.readdirSync(dir, { withFileTypes: true })) { const p = `${dir}/${f.name}`; if (f.isDirectory()) walk(p); else if (/\.(js|mjs)$/.test(f.name) && f.name !== 'convert200.js' && /convert200/.test(fs.readFileSync(p, 'utf8'))) used.push(p); } };
  walk(new URL('../src', import.meta.url).pathname);
  walk(new URL('../game-server', import.meta.url).pathname.replace(/\/$/, ''));
  ok(used.filter((p) => !/node_modules/.test(p)).length === 0, 'nothing in the game or the server imports the conversion: no save is touched', used.join());
}

// ---- levels
ok(levelAfter({ level: 62, wish: 0 }).level === 62 && levelAfter({ level: 99 }).level === 99, 'a hero below 100 keeps its level');
ok(levelAfter({ level: 100 }).level === 100, 'a hero at 100 with nothing past it stays 100');
ok(levelAfter({ level: 100, beyond: 30 }).level === 130 && levelAfter({ level: 100, beyond: 30 }).from === 'beyond', 'a hero with 30 Beyond levels is level 130 (as the doc says)');
ok(WISH_PER_LEVEL === 20 && levelAfter({ level: 100, wish: 1000 }).level === 150 && levelAfter({ level: 100, wish: 2000 }).level === 200 && levelAfter({ level: 100, wish: 19 }).level === 100, '20 Wishborne levels are one level: 1,000 is level 150, 2,000 is 200');
ok(levelAfter({ level: 100, wish: 190 }).level === 109 && Math.abs(levelAfter({ level: 100, wish: 190 }).carry - 0.5) < 1e-9, 'what does not make a whole level is a share of the next bar');
ok(levelAfter({ level: 100, wish: 700, beyond: 35 }).level === 135 && levelAfter({ level: 100, wish: 900, beyond: 35 }).level === 145 && levelAfter({ level: 100, wish: 900, beyond: 35 }).from === 'wishborne', 'the greater of the two counts');
ok(levelAfter({ level: 100, wish: 99999, beyond: 500 }).level === CAP_200, 'never above 200');

// ---- the Starborn Legacy
ok(JSON.stringify(legacyFor(0)) === '{"rank":0,"sand":0,"wards":0,"favours":0}' && legacyFor(10).sand === 200 && legacyFor(10).wards === 1 && legacyFor(24).favours === 0 && legacyFor(25).favours === 1, 'by Starborn rank: 20 Sand a rank, a Ward every 10, a Favour every 25');
ok(legacyFor(100).sand === 2000 && legacyFor(100).wards === 10 && legacyFor(100).favours === 4 && legacyFor(999).sand === LEGACY.sandMax, 'at most 2,000 Sand, 10 Wards and 4 Favours');

// ---- one save, converted
{
  const save = {
    v: 2, cls: 'warrior', level: 100, gold: 777, wish: 700, wishExp: 5, wishPts: 20, wishStats: { might: 480, vigor: 200 }, beyond: 35, beyondExp: 9,
    equipped: { weapon: { slot: 'weapon', rarity: 5, ilvl: 100, plus: 4, stats: {} }, helm: { slot: 'helm', rarity: 6, ilvl: 100, plus: 12, stats: {} }, ring: { slot: 'ring', rarity: 7, ilvl: 100, plus: 3, eternal: true, stats: {} } },
    misc: { sand: 7, glass: 1 }, glows: ['dawn', 'thrice'], quests: { road: { s: 'done', n: 1 } }, nightmareKills: { boss: 2 },
    rebirth: { n: 4, marks: 12, perks: { starborn: 50, study: 15, pockets: 6 }, ember: 85, deepMax: 7, essence: 400, ng: 1, memories: { chest: { slot: 'chest', rarity: 6 }, boots: { slot: 'boots', rarity: 4 } }, recalled: { boots: true } },
  };
  const frozen = JSON.stringify(save);
  const { after, receipt } = convert200(save);
  ok(JSON.stringify(save) === frozen, 'the save handed in is not changed');
  ok(after.level === 135 && receipt.level.becomes === 135 && receipt.level.from === 'beyond' && receipt.level.wishborne === 700, 'level 100, Wishborne 700, Beyond 35: level 135');
  ok(!('rebirth' in after) && !('wish' in after) && !('beyond' in after) && !('wishStats' in after) && after.lives === 4, 'rebirth, Wishborne and Beyond are gone from the save; the number of lives is kept (a title)');
  ok(wishPointsOf(save) === 700 && receipt.statPoints.become === 35 && receipt.statPoints.worthInWishPoints === 700 && after.statPoints.might + after.statPoints.vigor === 35 && after.statPoints.might > after.statPoints.vigor, '35 stat points, worth the 700 Wish points it had, put where they were');
  ok(receipt.lost.damageAndHealthPct === 100 && receipt.lost.expPct === 150 && receipt.lost.ember === 85 && receipt.lost.starmarksUnspent === 12 && receipt.lost.newGamePlus === 1, 'what goes: Starborn +100%, Quick Study +150%, Ember, unspent Starmarks, New Game+');
  ok(receipt.legacy.sand === 1000 && receipt.legacy.wards === 5 && receipt.legacy.favours === 2 && after.misc.sand === 1007 && after.misc.ward === 5 && after.misc.glass === 1, 'the Legacy for Starborn 50: 1,000 Sand, 5 Wards, 2 Favours, added to what it had');
  ok(after.equipped.weapon.plus === 10 && after.equipped.helm.plus === 12 && after.equipped.ring.plus === 3 && receipt.legacy.gearRaised.length === 1 && receipt.legacy.gearRaised[0].slot === 'weapon', 'worn gear below +10 is raised to it; a piece past +10 and an Eternal are left alone');
  ok(after.bagLegacy === 24 && receipt.kept.bagSlots === 24 && after.deepOpen === 7, 'Deep Pockets stay as 24 bag slots; the Deep stays open to Depth 7');
  ok(receipt.memoriesRefunded.n === 1 && receipt.memoriesRefunded.essence === 300 && after.essence === 700, 'the remembered Immortal not yet recalled is refunded (300 Essence); the one already recalled is not');
  ok(after.gold === 777 && after.glows.length === 2 && after.quests.road.s === 'done' && after.nightmareKills.boss === 2, 'gold, glows, quests and Nightmare records are untouched');
  // a hero never reborn: no Legacy, nothing lost
  const plain = convert200({ v: 2, cls: 'mage', level: 100, wish: 40, wishStats: { might: 40 }, equipped: { weapon: { slot: 'weapon', rarity: 4, plus: 2, stats: {} } } });
  ok(plain.receipt.legacy === null && plain.after.equipped.weapon.plus === 2 && plain.after.level === 102 && plain.receipt.lost.damageAndHealthPct === 0, 'never reborn: nothing is lost, no Legacy, gear as it was');
  const low = convert200({ v: 2, cls: 'rogue', level: 41 });
  ok(low.after.level === 41 && low.receipt.statPoints.become === 0 && low.receipt.rebirths === 0, 'a hero on the road is not changed at all');
}

// ---- the dry run on the example heroes: it loads every one in today's game, before and after
{
  const ex = examples(), rows = report(ex);
  ok(ex.length === 6 && rows.every((r) => !r.err && r.before.cp > 0 && r.after.cp > 0), 'six example heroes, each weighed before and after', rows.filter((r) => r.err).map((r) => r.err).join());
  ok(rows[0].after.cp === rows[0].before.cp && rows[0].receipt.level.becomes === 62, 'the first-life hero is exactly as it was');
  ok(rows[5].receipt.level.becomes === 200 && rows[5].receipt.lost.damageAndHealthPct === 200 && rows[5].after.cp < rows[5].before.cp, 'the hero with everything is level 200, and weaker without Starborn');
  const md = markdown(rows);
  ok(/\| Hero \|/.test(md) && md.split('\n').length >= 10 && /6 heroes: 5 would change level, 4 have been reborn/.test(md), 'the report is a table and a count');
  // previewToday gives a save today's game loads
  const pv = previewToday(ex[4].save);
  const w = new World({ seed: 1, mode: 'explore', cls: 'warrior', save: pv.today });
  ok(w.player.level === 100 && !Object.keys(w.player.rebirth.perks || {}).length, 'the "after" hero loads in the game as it is today, with no perks');
}

console.log(`convert200: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
