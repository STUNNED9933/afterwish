// (2.30.0) Class origins (story.js `or_*`, docs/design/class-origins.md): a different first story for each class.
// Ko Ko: "players who try a new class has different starting story quests ... (though the total reward at the end would
// amount to the same and will converge into the same main story)".
//   node test/origins.test.mjs
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
import { QUESTS, NPCS, SIGNS, QUEST_CATS, questOpensAt } from '../src/sim/story.js';
import { MAPS } from '../src/sim/maps.js';
import { TITLES } from '../src/sim/titles.js';
import { twistNeed } from '../src/sim/questtwist.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const step = (w, n = 1) => { for (let i = 0; i < n; i++) w.step(CONFIG.TICK); };

const CLASSES = ['warrior', 'archer', 'rogue', 'mage', ...(CONFIG.MENDER ? ['mender'] : [])], LETTER = { mender: 'h', warrior: 'w', archer: 'a', rogue: 'r', mage: 'm' };
const line = (cls) => [1, 2, 3, 4, 5].map((i) => `or_${LETTER[cls]}${i}`);
const TITLE = { warrior: 'duskwatch', archer: 'potfiller', rogue: 'quietfeet', mage: 'smallwants', mender: 'duskbell' };
const MASTER = { warrior: 'm_warrior', archer: 'm_archer', rogue: 'm_rogue', mage: 'm_mage', mender: 'm_mender' };

// ---- the shape: five each, in a chain, at levels 1, 3, 5, 7 and 9, each kept to its class
{
  const all = Object.keys(QUESTS).filter((id) => QUESTS[id].origin);
  ok(all.length === 5 * CLASSES.length && CLASSES.every((c) => line(c).every((id) => QUESTS[id] && QUESTS[id].origin === c && QUESTS[id].cls === c)), 'twenty origin quests: five for each class, each kept to its class', String(all.length));
  ok(CLASSES.every((c) => line(c).map((id) => QUESTS[id].level).join() === '1,3,5,7,9'), 'at levels 1, 3, 5, 7 and 9');
  ok(CLASSES.every((c) => line(c).every((id, i) => (i === 0 ? !QUESTS[id].after : QUESTS[id].after === line(c)[i - 1]))), 'each step follows the one before it');
  ok(all.every((id) => QUESTS[id].cat === 'origin') && QUEST_CATS.origin && QUEST_CATS.origin.name === 'Your Own Story', 'in a category of their own: Your Own Story');
  ok(all.every((id) => questOpensAt(QUESTS[id]) <= QUESTS[id].level && questOpensAt(QUESTS[id]) >= QUESTS[id].level - 1), 'offered no more than a level early');
  ok(all.every((id) => NPCS[QUESTS[id].giver] && !NPCS[QUESTS[id].giver].masterCls && QUESTS[id].giver !== 'wren'), 'given by people of Haven and its road (not Wren: hers is the story everyone shares; not the masters: they come at level 10)');
  ok(new Set(all.map((id) => QUESTS[id].name)).size === 5 * CLASSES.length && all.every((id) => Object.values(QUESTS).filter((q) => q.name === QUESTS[id].name).length === 1), 'every name is its own');
}

// ---- the same goal and the same pay, step for step, in every class
{
  const shape = (q) => { const g = q.goal; return g.sign ? 'sign' : g.gather ? `gather ${g.gather} @${g.chance} in ${g.map} from ${g.enemy}` : `kill ${g.kill} ${g.enemy || 'any'} in ${g.map}`; };
  for (let i = 0; i < 5; i++) {
    const qs = CLASSES.map((c) => QUESTS[line(c)[i]]);
    ok(new Set(qs.map(shape)).size === 1, `step ${i + 1}: the same kind and size of goal in all four`, qs.map(shape).join(' | '));
    ok(new Set(qs.map((q) => JSON.stringify(q.reward))).size === 1, `step ${i + 1}: the same pay in all four`, qs.map((q) => JSON.stringify(q.reward)).join(' | '));
    ok(new Set(qs.map((q) => (q.twist ? twistNeed(q) > 0 : false))).size === 1, `step ${i + 1}: a twist in all four or in none`);
  }
  const total = (c, k) => line(c).reduce((s, id) => s + (QUESTS[id].reward[k] || 0), 0);
  ok(['exp', 'gold', 'tickets', 'item'].every((k) => new Set(CLASSES.map((c) => total(c, k).toFixed(3))).size === 1), 'and so the same in total', CLASSES.map((c) => `${c} ${total(c, 'exp').toFixed(1)} exp ${total(c, 'gold')} gold`).join(', '));
  ok(Math.abs(total('warrior', 'exp') - 2.6) < 1e-9 && total('warrior', 'gold') === 340, 'a line pays 2.6 levels\' share of experience and 340 gold at its own levels', `${total('warrior', 'exp')} ${total('warrior', 'gold')}`);
  // worked out by the game, at the same level: the very same numbers
  const paid = CLASSES.map((c) => { const w = new World({ seed: 3, cls: c, mode: 'explore' }); w.player.level = 9; return line(c).map((id) => { const r = w.questReward(id); return `${r.exp}/${r.gold}/${r.tickets}/${r.item}/${r.slot}`; }).join(' '); });
  ok(new Set(paid).size === 1, 'the game pays the four lines the very same at the same level', paid.join(' || '));
  // the third step teaches what that class's First Job tests at level 10
  ok(CLASSES.every((c) => QUESTS[line(c)[2]].twist.kind === QUESTS['job1_' + c].twist.kind), "step 3's twist is the one that class's First Job tests", CLASSES.map((c) => `${QUESTS[line(c)[2]].twist.kind}/${QUESTS['job1_' + c].twist.kind}`).join(' '));
  ok(CLASSES.every((c) => { const t = QUESTS[line(c)[4]].twist; return t.kind === 'leader' && t.name && t.affix; }) && new Set(CLASSES.map((c) => QUESTS[line(c)[4]].twist.name)).size === CLASSES.length, 'step 5: a named Husk of its own in each');
}

// ---- the fourth step reads a trace of the class's master; the glimmers stand for everyone and name nobody
{
  const signs = CLASSES.map((c) => QUESTS[line(c)[3]].goal.sign);
  ok(new Set(signs).size === CLASSES.length && signs.every((s) => SIGNS[s] && ['greenwood', 'thistledown'].includes(SIGNS[s].map)), 'four glimmers of their own, on the first two maps', signs.join(' '));
  const names = ['Ysolde', 'Kestrel', 'Sable', 'Halvard', 'Maren', 'heir', 'Highness'];
  ok(signs.every((s) => names.every((n) => !SIGNS[s].text.includes(n))), 'no glimmer names a master or gives the story away');
  const text = CLASSES.map((c) => line(c).map((id) => QUESTS[id].offer + QUESTS[id].done).join(' ')).join(' ');
  const told = [/\bMaren\b/, /\bAsterfell\b/, /\bVotum\b/, /\bheir\b/i, /\bHighness\b/, /\bthe wish\b/i, /\bUnmade\b/, /\bqueen\b/i, /\bstar fell\b/i].filter((re) => re.test(text));
  ok(!told.length, 'no origin tells the main story\'s secrets', told.join(' '));
  ok(CLASSES.every((c) => /well|roof/.test(QUESTS[line(c)[4]].done)), 'each ends by sending the hero toward whoever has come to the well');
}

// ---- only your own class's is offered, from the first minute, beside Wren's
for (const c of CLASSES) {
  const w = new World({ seed: 12, cls: c, mode: 'explore' });
  ok(w.questOpen(line(c)[0]) && w.questOpen('road'), `${c}: a new hero is offered their own first quest, and Wren's`);
  ok(CLASSES.filter((o) => o !== c).every((o) => line(o).every((id) => !w.questOpen(id))), `${c}: and nobody else's`);
  ok(!w.questOpen(line(c)[1]), `${c}: the second only after the first`);
  ok(w.npcMarker(QUESTS[line(c)[0]].giver) === 'available', `${c}: its giver shows the mark`);
}

// ---- played through, each class: taken, done, handed in; then the title, and the shared story still ahead
function near(w, id) { const o = w.obstacles.find((x) => x.id === id) || w.map.obstacles.find((x) => x.id === id); if (!o) return false; w.player.x = w.player.px = o.x + 1.6; w.player.z = w.player.pz = o.z; step(w); return true; }
function goTo(w, map) { if (w.map.id !== map) { w.loadMap(map, w.map.id); step(w); } }
const HOME = (id) => NPCS[id].map || 'town';
for (const c of CLASSES) {
  const w = new World({ seed: 21, cls: c, mode: 'explore' }), p = w.player;
  let good = true, why = '';
  for (const id of line(c)) {
    const q = QUESTS[id], g = q.goal;
    p.level = Math.max(p.level, q.level);
    if (g.map && !p.visited.includes(g.map)) p.visited.push(g.map);
    if (g.sign && !p.visited.includes(SIGNS[g.sign].map)) p.visited.push(SIGNS[g.sign].map);
    if (!p.visited.includes(HOME(q.giver))) p.visited.push(HOME(q.giver));
    if (!w.questOpen(id)) { good = false; why = `${id} not offered at level ${p.level}`; break; }
    goTo(w, HOME(q.giver));
    if (!near(w, q.giver)) { good = false; why = `${q.giver} is not on ${w.map.id}`; break; }
    w.command({ type: 'acceptQuest', id }); step(w);
    if (w.questState(id) !== 'active') { good = false; why = `${id} not taken`; break; }
    const st = p.quests[id];
    if (g.sign) { goTo(w, SIGNS[g.sign].map); w.readSign(g.sign); }
    else {
      goTo(w, g.map);
      for (let i = 0; i < 30000 && w.questState(id) === 'active'; i++) {
        p.hp = p.maxHp; p.x = p.px = 0; p.z = p.pz = 0;
        if (q.twist && q.twist.kind !== 'leader' && q.twist.kind !== 'streak' && st.n >= w.questNeed(q) - 1) st.t = twistNeed(q); // (the twists have their own test: test/questtwist.test.mjs)
        const lead = w.enemies.find((e) => !e.dead && e.qLead === id);
        const e = lead || w.enemies.find((x) => !x.dead && (!g.enemy || x.type === g.enemy) && !x.qLead && !x.qThief);
        if (e) w.hitEnemy(e, 1e12);
        step(w);
      }
    }
    if (w.questState(id) !== 'ready') { good = false; why = `${id} not finished: ${JSON.stringify(st)}`; break; }
    goTo(w, HOME(q.giver)); near(w, q.giver);
    const gold0 = p.gold;
    w.command({ type: 'claimQuest', id }); step(w);
    if (w.questState(id) !== 'done' || !(p.gold > gold0)) { good = false; why = `${id} not handed in`; break; }
  }
  ok(good, `${c}: the whole line can be played, start to finish`, why);
  const T = TITLES.find((t) => t.id === TITLE[c]);
  ok(T && T.ok(p) && TITLES.filter((t) => Object.values(TITLE).includes(t.id) && t.ok(p)).length === 1, `${c}: its title is earned, and only its own`);
  ok(!TITLES.find((t) => t.id === TITLE[c]).ok(new World({ seed: 2, cls: c, mode: 'explore' }).player), `${c}: and not before`);
  ok(NPCS[MASTER[c]] && NPCS[MASTER[c]].masterCls === c && QUESTS.calling && QUESTS.calling.goal.job === 1 && !w.questState('calling'), `${c}: Someone by the Well is still ahead, with the class's master`);
  // an old save, well past it, is still offered its own past
  const old = new World({ seed: 4, cls: c, mode: 'explore' }); old.player.level = 150;
  ok(old.questOpen(line(c)[0]) && !old.questOutgrown(line(c)[0]), `${c}: a hero made before this, at level 150, can still take it`);
}

console.log(`origins: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
