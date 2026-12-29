// (2.94.0) A dream of the life before this one (src/sim/lives.js), played: a small world of its own, some people in it, and one thing to do at a time. The director: it runs a story (a generator, src/lives/), and gives it the few things a story needs.
import { NPCS } from '../sim/story.js';
import { PEOPLE as BODIES, CREATURES } from '../render/creatures.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Pure: the place made ready in world `w`: its people standing, what is in the way of the ring cleared, nobody else about. */
export function dreamPlace(w, T) {
  const P = T.PLACE, people = Object.entries(T.PEOPLE); for (const [id, n] of people) { const { at: _at, ...N } = n; NPCS[id] = { ...N, map: 'dream', idle: '', greet: '' }; /* (no place of their own in the waking world: they stood about in Haven) */ if (BODIES && n.body) BODIES[id] = n.body; }
  (P.crowd || []).forEach(([body, x, z, idle], i) => { const id = `lx_${i}`; NPCS[id] = { name: '', role: '', map: 'dream', look: { robe: 0x6a5a44, trim: 0xb8a888, hair: 0x4a3a2a, scale: 1 }, idle: '', greet: '' }; BODIES[id] = { ...BODIES[body], ...(idle ? { idle } : {}) }; people.push([id, { name: '', at: [x, z] }]); });
  for (const [id, b] of Object.entries(T.BODIES || {})) CREATURES[id] = b;
  w.loadMap(P.map); const keep = [...w.obstacles.filter((o) => P.keep.includes(o.kind) && Math.hypot(o.x, o.z) - (o.r || 1) > P.clear), ...(P.houses || []).map(([x, z], i) => ({ kind: 'house', shape: 'box', x, z, hw: 2.6, hd: 2.2, rot: Math.atan2(z, x) + Math.PI / 2, height: 3 + (i % 2) * 0.8, r: 3.4 })), ...(P.trees || []).map(([x, z, s], i) => ({ kind: 'tree', shape: 'circle', x, z, r: 0.5 * s, scale: s, turn: i * 1.7 }))]; const L = [...keep, ...people.map(([id, n]) => ({ kind: 'npc', shape: 'circle', id, name: n.name, x: n.at[0], z: n.at[1], r: 0.5 })), ...((P.dress && P.dress.ribs) || []).map(([x, z]) => ({ kind: 'rib', shape: 'circle', x, z, r: 1.1 }))];
  if (P.dress && P.dress.wall) { const { z, gap } = P.dress.wall; for (const s of [-1, 1]) L.push({ kind: 'rib', shape: 'box', x: s * (gap + 15), z, hw: 15, hd: 2.6, rot: 0, r: 15.3 }); }
  w.map = { ...w.map, ...(P.look ? { look: P.look } : {}), name: P.name, safe: false, opening: true, dream: true, obstacles: L, portals: [], merchant: null, waygate: null }; w.obstacles = L; w.enemies.length = 0; w.camps = []; w.merchant = null; /* (he had set up his stall beside the baby) */ w.happening = null; w.openingLock = true; const p = w.player; [p.x, p.z] = P.start; p.px = p.x; p.pz = p.z; p.facing = 0; p.pet = null; p.moveTarget = null; return w;
}
/** Pure: what a story may ask of the world it is in. */
export function dreamHands(w, ui) {
  const hits = new Map(), was = w.hitEnemy.bind(w), mine = []; let parries = 0; w.hitEnemy = (e, dmg, o) => { hits.set(e.id, (hits.get(e.id) || 0) + 1); return was(e, dmg, o); }; const tell = w.emit.bind(w); w.emit = (type, ...r) => { if (type === 'parry') parries++; return tell(type, ...r); };
  const put = (e, x, z) => { e.x = e.px = x; e.z = e.pz = z; e.home = null; e.homeX = x; e.homeZ = z; e.noLoot = true; e.drop = 0; mine.push(e); return e; }, tough = (e, n) => { e.hp = e.maxHp = Math.max(1, Math.round((w.player.stats.ad || 100) * 5 * n)); };
  return {
    w, rnd: () => w.rng(), near: (x, z, r) => Math.hypot(w.player.x - x, w.player.z - z) <= r, struck: (e) => hits.get(e.id) || 0, parried: () => parries,
    straw(x, z) { const e = put(w.spawnEnemy('training_dummy', { x, z, level: w.player.level }), x, z); e.hp = e.maxHp = 1e12; return e; },
    foe(type, x, z, { name, body = null, hits: n = 5, floor = 0 } = {}) { const at = w.clampToArena(x, z, 1), e = put(w.spawnEnemy(type, { x: at.x, z: at.z, level: w.player.level }), at.x, at.z); tough(e, n); e.def = { ...e.def, name: name || e.def.name }; if (name) e.name = name; e.aggro = true; e.dmgMult = (e.dmgMult || 1) * 0.25; e.named = body; e.state = 'chase'; e.t = 0; const ev = w.events; for (let i = ev.length - 1; i >= 0; i--) if (ev[i].type === 'spawn' && ev[i].id === e.id) ev.splice(i, 1); // (a person walks up: no hole of light opens for them)
      if (floor) e.floorHp = Math.round(e.maxHp * floor); return e; },
    down: (e) => e.dead || e.hp <= (e.floorHp || 0) * 1.01, hold(e, s) { e.state = 'stunned'; e.stunT = s; }, raise(e, k) { e.hp = Math.round(e.maxHp * k); e.stunT = 0; e.state = 'chase'; }, fall(e) { e.floorHp = 0; w.delayed.push({ t: 0.9, kind: 'openingFall', id: e.id }); },
    sweep() { const p = w.player; p.spin = null; if (p.spec === 'leymage') p.reso = 0; /* (nobody can be heard over five stars) */ for (const e of mine) if (!e.dead) { e.dead = true; e.gone = true; e.hp = 0; } mine.length = 0; }, place(x, z) { const p = w.player; p.x = p.px = x; p.z = p.pz = z; p.moveTarget = null; p.spin = null; },
    move(id, x, z) { const o = w.obstacles.find((q) => q.kind === 'npc' && q.id === id); if (o) { o.x = x; o.z = z; ui.moved && ui.moved(id, x, z); } }, shout: (id, t) => ui.shout && ui.shout(id, t), show: (name, on) => ui.show && ui.show(name, on), me: (t) => ui.shout && ui.shout('me', t), at(id) { const o = w.obstacles.find((q) => q.kind === 'npc' && q.id === id); return o ? [o.x, o.z] : null; }, dusk() { for (const o of w.obstacles) if (o.kind === 'npc' && o.id.startsWith('lx_')) this.move(o.id, o.x * 6, o.z * 6); /* (everybody has gone home) */ ui.dusk && ui.dusk(true); }, dawn: () => ui.dusk && ui.dusk(false),
    // what a story waits for
    say: (lines) => ({ say: lines }), dark: (lines) => ({ dark: lines }), goal: (text, o) => ({ goal: text, ...o }),
  };
}
export function createDream({ world, say, hands, keyOf, sound, leave, ready = () => true }) {
  const el = document.createElement('section'); el.id = 'dream'; el.className = 'hidden'; el.setAttribute('aria-label', 'A dream'); document.body.appendChild(el); let on = false, gen = null, cur = null, T = null, busy = false, life = null, ended = false, timers = [];
  const wait = (ms, f) => { const t = setTimeout(() => { if (on) f(); }, ms); timers.push(t); }, frame = (h) => { el.innerHTML = `<button type="button" class="link-btn dr-leave">${ended ? '' : 'Wake up'}</button>${h}`; const b = el.querySelector('.dr-leave'); if (b) b.addEventListener('click', () => leave(false)); };
  function dark(lines, then, title) { // black, a line at a time; a click hurries it
    el.classList.add('dark'); frame(`<div class="dr-dark">${title ? `<small>${esc(title.small)}</small><h2>${esc(title.big)}</h2>` : ''}<p></p></div>`); const p = el.querySelector('.dr-dark p'); let i = 0, t = null; const next = () => { clearTimeout(t); if (!on) return; if (i >= lines.length) { el.removeEventListener('click', hurry); el.classList.remove('dark'); frame(''); then(); return; } p.textContent = lines[i++]; p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); t = setTimeout(next, 1700 + p.textContent.length * 42); timers.push(t); }, hurry = (e) => { if (!e.target.closest('.dr-leave')) next(); }; el.addEventListener('click', hurry); next();
  }
  function step() {
    if (!on) return; const r = gen.next(); cur = null; if (r.done) { finish(); return; } const S = r.value;
    if (S.say) { frame(''); busy = true; say(S.say, () => { busy = false; step(); }); } else if (S.dark) { busy = true; dark(S.dark, () => { busy = false; step(); }, S.title); } else { cur = S; draw(); sound('goal'); }
  }
  const draw = () => { const k = cur.key ? `<kbd>${esc(keyOf(cur.key))}</kbd>` : ''; frame(`<div class="dr-goal"><b>${esc(cur.goal)} ${k}</b>${cur.hint ? `<span>${esc(cur.hint)}</span>` : ''}${cur.count ? '<i class="dr-n"></i>' : ''}${cur.bar ? '<i class="dr-bar"><u></u></i>' : ''}</div>`); };
  function finish() { ended = true; el.classList.add('dark'); el.innerHTML = `<div class="dr-dark"><small>${esc(T.END)}</small><h2>${esc(T.TITLE.big)}</h2><p class="in">There is more of this, another night.</p><button type="button" class="primary" data-up>Get up</button></div>`; el.querySelector('[data-up]').addEventListener('click', () => leave(true)); el.querySelector('[data-up]').focus(); sound('end'); }
  return {
    get on() { return on; }, get goal() { return cur && cur.goal; }, get ring() { return cur && cur.ring; }, get at() { return cur && cur.at; }, get spots() { return cur && cur.spots ? cur.spots() : cur && cur.at ? [cur.at] : []; }, get life() { return life; }, get busy() { return busy; },
    start(file, L, ui) { T = file; life = L; on = true; ended = false; busy = false; el.classList.remove('hidden'); document.body.classList.add('dreaming'); gen = T.story(hands(world(), ui)); const first = gen.next(); busy = true; el.classList.add('dark'); el.innerHTML = ''; const go = () => (ready() ? dark(first.value.dark || [], () => { busy = false; step(); }, T.TITLE) : wait(120, go)); wait(250, go); /* (its name is not said behind the loading screen) */ },
    tick(dt) { if (!on || !cur || busy) return; if (cur.count) { const n = el.querySelector('.dr-n'), [a, b] = cur.count(); if (n) n.textContent = `${Math.min(a, b)} of ${b}`; } if (cur.bar) { const u = el.querySelector('.dr-bar u'); if (u) u.style.width = `${Math.round(Math.max(0, Math.min(1, cur.bar())) * 100)}%`; } if (cur.until(dt)) { cur = null; sound('good'); frame(''); busy = true; wait(450, () => { busy = false; step(); }); } },
    stop() { on = false; cur = null; gen = null; for (const t of timers) clearTimeout(t); timers = []; el.classList.add('hidden'); el.classList.remove('dark'); el.innerHTML = ''; document.body.classList.remove('dreaming'); },
  };
}
