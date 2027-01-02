// (2.114.0) The locals' own battles (sim/battles.js): they fight, and it counts; it is not enough; and then the hero does what all of them could not.  node test/battle.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { BATTLES, BATTLE_IDS, battleSnap, buildBattleMap } from '../src/sim/battles.js';
import { QUESTS } from '../src/sim/story.js';
import { ENEMIES } from '../src/sim/defs.js';
import { realmHero } from '../src/sim/realmhero.js';
import { fight } from '../tools/battlefit.mjs';
import { existsSync, readFileSync } from 'node:fs';
let bad = 0, n = 0; const ok = (c, what, got = '') => { n++; if (!c) { bad++; console.log('FAIL', what, got); } }; const T = CONFIG.TICK;
const words = readFileSync(new URL('../src/ui/battle.js', import.meta.url), 'utf8');
for (const id of BATTLE_IDS) {
  const B = BATTLES[id], ids = new Set(B.band.map((b) => b.id));
  ok(QUESTS[B.quest] && QUESTS[B.quest].goal.battle === id && (QUESTS[B.quest].level === B.level || (B.lacuna && QUESTS[B.quest].ch2)) /* (2.124.0: Lacuna's quests are all written for 100, and its lands are for 176 and up) */, `${id}: a quest leads to it, at its level`);
  ok(ENEMIES[B.big.type] && B.foes.every((t) => ENEMIES[t] && !ENEMIES[t].boss), `${id}: enemies that exist`); ok(B.band.filter((b) => b.lead).length === 1, `${id}: one of them leads`);
  for (const b of B.band) ok(existsSync(new URL(`../assets/portraits/bt_${b.id}.webp`, import.meta.url)), `${id}: ${b.name} has a face to speak with`);
  const said = [...B.watch.filter((s) => s.say).map((s) => s.say), ...B.barks.map((b) => b.slice(1)), B.big.say, B.big.after, ...(B.broke || []), B.other && B.other.say].filter(Boolean); for (const [who, text] of said) { ok(!who || ids.has(who), `${id}: a speaker who is there`, who); ok(text.length <= 130 && !/[—–]/.test(text), `${id}: short enough to read in a fight, no dashes`, text); }
  ok(B.watch.at(-1).end && B.watch.at(-1).t <= 36 && B.watch.every((s, i) => !i || s.t >= B.watch[i - 1].t), `${id}: the scene ends, and is no longer than 36 seconds`);
  ok(!said.some(([, t]) => /\b(is|are|'s) (down|dead|dying|killed)\b|\w's (down|dead|dying|gone)!/.test(t) && !/^It's down/.test(t)), `${id}: (2.125.0) nobody is spoken of as fallen: they are hurt, and on one knee`, said.filter(([, t]) => /'s (down|dead)/.test(t)).join());
  const talk = B.watch.filter((s) => s.say); for (let i = 0; i < talk.length; i++) { const until = (talk[i + 1] || B.watch.at(-1)).t, need = 1 + talk[i].say[1].length / 24; ok(until - talk[i].t >= Math.min(need, 5.2) * 0.62, `${id}: time to read "${talk[i].say[1].slice(0, 30)}"`, (until - talk[i].t).toFixed(1)); }
  ok(new RegExp(`\\b${id}: \\(n\\) =>`).test(words), `${id}: what they say afterwards`);

  // nobody lifts a hand for them: they are good at it, they hurt what they hit, and it is not enough
  let felled = 0, hurt = 0, least = 1; const solo = fight(id, 'warrior', 5, { hands: false, max: 75, each: (w) => { for (const ev of w.events) if (ev.type === 'damage' && ev.troop) hurt += ev.amount; felled = Math.max(felled, w.delve.theirs); for (const f of w.delve.band) if (!f.down) least = Math.min(least, f.hp / f.maxHp); } });
  ok(solo.watch && (B.band.length < 3 ? B.watch.some((x) => x.spent) : solo.watch.down.length >= 2), `${id}: some of them are down when it is your turn`, JSON.stringify(solo.watch)); ok(hurt > 0 && solo.all[1] >= 3, `${id}: their blows take health, and fell some`, `${hurt} ${solo.all}`); ok(!solo.won && solo.all[1] < solo.total * 0.55, `${id}: they cannot do it without you`, JSON.stringify(solo.all)); ok(least > 0.05, `${id}: nobody is beaten but where the story says so`, least);
  { const first = B.watch.find((x) => x.wave), then = B.watch.filter((x) => x.wave)[1], said = B.watch.find((x) => x.say && x.t > B.watch.find((y) => y.go > 5).t + 3); let left = null, met = null; fight(id, 'warrior', 5, { hands: false, max: 20, each: (w) => { const c = w.delve.clock; if (met == null && w.events.some((ev) => ev.type === 'bandHit' && (!ev.ranged || B.band.length === 1))) met = c; if (left == null && c >= said.t) left = w.delve.theirs; } }); ok(left === first.wave[0] && said.t < then.t, `${id}: the first lot is beaten, all of it, when somebody says so`, `${left} of ${first.wave[0]}`); const word = B.watch.find((x) => x.go > 5).t; ok(met > word - 1.3 && met < word + 2.4, `${id}: and they meet as the captain gives the word`, met); }
  // and with you: every class, in everyday gear, an average player's hands
  for (const cls of ['warrior', 'archer', 'rogue', 'mage', 'mender']) { const r = fight(id, cls, 3, B.lacuna ? { spec: { warrior: 'samurai', archer: 'windrunner', rogue: 'corsair', mage: 'pyromancer', mender: 'dawnwing' }[cls] } : {}) /* (2.124.0: nobody is 176 without a path) */; ok(r.won && r.falls <= 1, `${id}, ${cls}: held`, JSON.stringify(r).slice(0, 200)); ok(r.all[0] >= r.all[1] * 2, `${id}, ${cls}: you do far more than all of them together`, `${r.mine} ${r.theirs}`); ok(r.theirs >= 1, `${id}, ${cls}: and they do something`, r.theirs); ok(r.secs > 15 && r.secs < 110, `${id}, ${cls}: between a quarter of a minute and two`, r.secs); }
  // skipped: the same fight
  const sk = fight(id, 'warrior', 3, { skip: true }); ok(sk.won && sk.watch.secs < 0.2 && sk.watch.down.length === solo.watch.down.length, `${id}: Esc goes straight to your turn, with the same people down`, JSON.stringify(sk.watch));
  { const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', level: B.level, seed: 4 }), realm: {} }); w.realm = { exp: 1, cd: 1, log: [], tot: {} }; w.enterBattle(id); w.command({ type: 'battle', do: 'ready' }); for (let i = 0; i < 90; i++) w.step(T); w.command({ type: 'battle', do: 'skip' }); w.step(T); const on = w.enemies.filter((e) => e.war && !e.dead && !e.drum).length, second = B.watch.filter((x) => x.wave)[1].wave[0]; ok(w.delve.theirs === B.watch[0].wave[0] && on === second + (B.drums ? 0 : on - second), `${id}: skipped a moment in: the first lot is theirs, and gone`, `${w.delve.theirs} ${on}`); }
  // the same every time
  const a = fight(id, 'mage', 7), b = fight(id, 'mage', 7); ok(JSON.stringify(a) === JSON.stringify(b), `${id}: the same hands, the same battle`);

  // through the quest: not before it is taken; done by winning; and home again
  const w = new World({ seed: 4, mode: 'explore', cls: 'warrior', save: realmHero({ cls: 'warrior', level: B.level + 1, seed: 4 }) }), p = w.player; w.step(T); delete p.quests[B.quest]; w.command({ type: 'battle', do: 'enter', id }); w.step(T); ok(!w.delve, `${id}: not before somebody asks you`);
  p.quests[B.quest] = { s: 'active', n: 0 }; w.command({ type: 'battle', do: 'enter', id }); w.step(T); ok(w.delve && w.delve.battle === id && w.map.battle === id, `${id}: in`); const from = w.delve && w.delve.from;
  w.command({ type: 'battle', do: 'ready' }); const x0 = p.x; w.command({ type: 'move', x: 9, z: 9 }); for (let i = 0; i < 60; i++) w.step(T); ok(Math.abs(p.x - x0) < 0.3, `${id}: you only watch, at first`, p.x);
  const S = JSON.parse(JSON.stringify(battleSnap(w.delve))); ok(S.band.length === B.band.length && S.battle === id && buildBattleMap(S).battle === id && JSON.stringify(S).length < 1400, `${id}: another screen can show it`, JSON.stringify(S).length);
  w.command({ type: 'battle', do: 'skip' }); w.step(T); ok(w.delve.state === 'fight', `${id}: your turn`, w.delve.state); w.battleEnd(false); w.step(T); ok(p.quests[B.quest].s === 'active', `${id}: lost, the quest waits`); w.command({ type: 'battle', do: 'again' }); w.step(T); w.step(T); ok(w.delve && w.delve.state === 'fight' && !w.delve.won, `${id}: and again, without the scene`, w.delve && w.delve.state);
  w.battleEnd(true); w.step(T); ok(p.quests[B.quest].s === 'ready' && w.delve.band.every((f) => !f.down), `${id}: won: the quest is ready, and everybody gets up`, p.quests[B.quest].s); w.command({ type: 'battle', do: 'gather' }); w.step(T); ok(w.delve.band.every((f) => Math.hypot(f.x - p.x, f.z - p.z) < 7.5 && f.z < p.z), `${id}: gathered for the talk, their faces to the picture`); w.command({ type: 'battle', do: 'leave' }); w.step(T); ok(!w.delve && w.map.id === from, `${id}: home`, w.map.id);
  w.command({ type: 'battle', do: 'skip' }); w.command({ type: 'battle', do: 'again' }); w.step(T); ok(!w.delve, `${id}: and nothing to skip there`);
}
console.log(`${n - bad} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
