// Deadeye must leave as soon as its visible draw completes, even with cast times enabled.
import './helpers/atnothing.mjs';
import './helpers/legacy-skills.mjs';
import assert from 'node:assert/strict';
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';

const w = new World({ seed: 7, mode: 'explore', cls: 'archer', castTimes: true, save: { v: 2, level: 60 } });
w.command({ type: 'chooseSpec', id: 'sharpshooter' });
for (let i = 0; i < 4; i++) w.step(CONFIG.TICK);
const p = w.player, slot = Object.keys(w.kit).find((k) => w.kit[k]?.type === 'deadeye');
assert.ok(slot, 'Sharpshooter has Deadeye');
assert.ok(w.abilityUnlocked(slot), 'Deadeye is unlocked');
const baseDamage = w.abilityDamage(slot, true);
const oldCastTime = w.castTimeOf(slot, true);
assert.ok(oldCastTime > 0, 'the old generic cast time gave a damage credit');
assert.ok(w.abilityDamage(slot) > baseDamage, 'removing the duplicate cast does not remove its damage credit');
p.cd[slot] = 0; p.castLock = 0;
w.command({ type: 'cast', slot, x: p.x + 10, z: p.z, free: true });
let firedAt = null, startedAt = null;
for (let i = 0; i < 120; i++) {
  w.events.length = 0; w.step(CONFIG.TICK);
  if (w.events.some((e) => e.type === 'cast' && e.fx === 'aim')) startedAt = w.time;
  if (w.events.some((e) => e.type === 'cast' && e.fx === 'deadeye')) { firedAt = w.time; break; }
}
assert.ok(startedAt !== null && firedAt !== null, 'draw starts and the shot fires');
assert.ok(startedAt <= 5 * CONFIG.TICK, `draw starts immediately: ${startedAt}`);
assert.ok(firedAt - startedAt <= w.kit[slot].channel + 2 * CONFIG.TICK, `shot fires when draw ends: ${firedAt - startedAt}`);
console.log('archer release: passed');
