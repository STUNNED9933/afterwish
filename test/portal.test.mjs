// (1.74.12) A portal takes you only while you stand in it: a recoil, dash, cast or swing there does not send you on.
// (1.74.13) A recoil that slides you into one disarms it until you step out and back in.
// (1.74.14) Waystones and crossings follow the same rule (World.standOn).
import './helpers/legacy-skills.mjs'; // (skills rework) the old way of opening skills, for checks written before the tree
import { World } from '../src/sim/world.js';
import { CONFIG } from '../src/config.js';
let pass = 0, fail = 0;
const ok = (c, name, extra = '') => { if (c) pass++; else { fail++; console.log('FAIL ' + name + (extra ? '  ' + extra : '')); } };
const run = (w, secs, each = null) => { for (let i = 0; i < Math.round(secs * 60); i++) { if (each) each(); w.step(CONFIG.TICK); w.events.length = 0; } };
const make = () => { const w = new World({ seed: 7, mode: 'explore', cls: 'rogue', save: { v: 2, level: 60 } }); w.command({ type: 'chooseSpec', id: 'corsair' }); run(w, 0.2); if (w.map.id !== 'greenwood') w.goMap('greenwood', w.map.id); run(w, 0.5); w.enemies.length = 0; return w; };
const into = (w) => { const g = w.map.portals.find((o) => o.to === 'town') || w.map.portals[0]; const p = w.player; p.x = p.px = g.x; p.z = p.pz = g.z; w.portalArmed = true; w.portalT = 0; return g; };
{ // standing: it takes you, as before
  const w = make(), from = w.map.id; into(w); run(w, CONFIG.PORTAL_TIME + 0.3);
  ok(w.map.id !== from, 'standing in a portal for its moment takes you on', `still on ${w.map.id}`);
}
{ // dashing through it, or casting, or swinging: it waits
  const w = make(), from = w.map.id, p = w.player; into(w);
  run(w, CONFIG.PORTAL_TIME + 0.5, () => { p.dash = { t: 0, dur: 9, sx: p.x, sz: p.z, ex: p.x, ez: p.z, hit: new Set(), dmg: 0, refunded: true, slot: 'e', width: 0 }; });
  ok(w.map.id === from, 'while a dash is carrying you through a portal, it does not take you', `went to ${w.map.id}`);
  run(w, 0.5, () => { p.dash = null; p.castLock = 0.2; });
  ok(w.map.id === from, 'nor casting while you stand in it');
  run(w, 0.5, () => { p.castLock = 0; p.atkWind = 0.2; });
  ok(w.map.id === from, 'nor swinging at an enemy from inside it');
  run(w, CONFIG.PORTAL_TIME + 0.3, () => { p.atkWind = 0; p.castLock = 0; p.dash = null; });
  ok(w.map.id !== from, 'once you stop and stand, it takes you', `still on ${w.map.id}`);
  ok(w.portalBusy({ dash: null, castLock: 0, atkWind: 0 }) === false && w.portalBusy({ castLock: 0.1 }) === true, 'portalBusy: idle is free, a cast is busy');
}
{ // (1.74.13) slid in by a recoil and left standing there: it does not take you until you step out and back in
  const w = make(), from = w.map.id, p = w.player, g = into(w);
  run(w, 0.3, () => { p.dash = { t: 0, dur: 9, sx: p.x, sz: p.z, ex: p.x, ez: p.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 }; });
  p.dash = null; run(w, CONFIG.PORTAL_TIME + 1);
  ok(w.map.id === from, 'slid into a portal by a recoil and left standing, you stay', `went to ${w.map.id}`);
  p.x = p.px = g.x + g.r + 3; run(w, 0.2); p.x = p.px = g.x; run(w, CONFIG.PORTAL_TIME + 0.3);
  ok(w.map.id !== from, 'step out and back in, and it takes you', `still on ${w.map.id}`);
  const v = make(), f2 = v.map.id, q = v.player; into(v);
  run(v, 0.3, () => { q.dash = { t: 0, dur: 9, sx: q.x, sz: q.z, ex: q.x, ez: q.z, hit: new Set(), dmg: 0, refunded: true, slot: 'e', width: 0 }; });
  q.dash = null; run(v, CONFIG.PORTAL_TIME + 0.3);
  ok(v.map.id !== f2, 'a dash you aimed yourself into a portal still takes you once you stand', `still on ${v.map.id}`);
}
{ // (2.15.2) slid in by a recoil and then simply standing there, idle: after a second and a half it arms again and takes you
  const w = make(), from = w.map.id, p = w.player; into(w);
  run(w, 0.3, () => { p.dash = { t: 0, dur: 9, sx: p.x, sz: p.z, ex: p.x, ez: p.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 }; });
  p.dash = null; run(w, 1.5 + CONFIG.PORTAL_TIME + 0.4);
  ok(w.map.id !== from, 'left standing still on it after a recoil, it takes you after a moment (the journey bot stood there forever)', `still on ${w.map.id}`);
}
{ // (1.74.14) a waystone's window: the same rule
  const w = make(), p = w.player, st = (w.map.waystones || [])[0];
  if (!st) ok(false, 'greenwood has a waystone to test with');
  else {
    const on = () => { p.x = p.px = st.x; p.z = p.pz = st.z; w.stoneArmed = true; w.stoneT = 0; };
    const opened = (secs, each) => { let n = 0; for (let i = 0; i < Math.round(secs * 60); i++) { if (each) each(); w.step(CONFIG.TICK); n += w.events.filter((e) => e.type === 'waystone').length; w.events.length = 0; } return n; };
    on(); ok(opened(CONFIG.PORTAL_TIME + 0.3) === 1, 'standing on a waystone opens its window');
    p.x = p.px = st.x + st.r + 3; opened(0.2); on();
    ok(opened(CONFIG.PORTAL_TIME + 0.5, () => { p.castLock = 0.2; }) === 0, 'casting on a waystone does not open it mid-fight');
    p.castLock = 0; p.x = p.px = st.x + st.r + 3; opened(0.2); on();
    opened(0.3, () => { p.dash = { t: 0, dur: 9, sx: p.x, sz: p.z, ex: p.x, ez: p.z, hit: new Set(), dmg: 0, refunded: true, slot: 'recoil', width: 0 }; });
    p.dash = null;
    ok(opened(CONFIG.PORTAL_TIME + 0.5) === 0, 'slid onto a waystone by a recoil and left standing, its window stays shut');
  }
}
console.log(`portal: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
