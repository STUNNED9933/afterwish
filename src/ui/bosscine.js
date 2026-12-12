// (1.83) Boss fights, more like a film while you fight them. Ko Ko, 12 December 2026: "can you make boss fights more
// cinematic (like in combat)". Nothing here takes control, adds a pause or slows the game (P1, P13): you play straight
// through every moment.
//
//   its entrance  the first time you meet a boss: bars slide in, the view swings toward it and pulls back to show you
//                 both, and its name and title come up in the lower left over a drum and horns (meeting it again:
//                 only its name, quickly)
//   the fight     the view leans a little toward the boss (more the farther it is) so you both stay in frame, and
//                 pulls back and darkens at the edges while it winds up a big blow (P8: the whole danger shows)
//   its turns     a new phase, its rage, half its health gone: a flash, the view punches in and settles, a chord
//   a stagger     a gold rim and a small punch: the moment to hit hard
//   its fall      bars, a flash, the view swings onto where it fell and settles slowly, its name and "falls"
//
// "Calm" (Settings, and the default when the system asks for less motion): its name and the music only; the camera
// stays where it is and no bars come in.
import { ENEMIES } from '../sim/defs.js';

export const CINE = {
  near: 30, // a boss this near you, in a fight, is your fight
  lean: 0.3, leanMax: 3.5, // the fight's lean toward it: this share of the distance, at most this many metres
  far: 6, farSpan: 16, farZoom: 0.12, // and it pulls back up to 12% as the boss gets 6 to 22 m away
  big: 1.2, bigZoom: 0.06, // a wind-up this long is a big blow: pulled back 6% more, the edges darkened
};

export function makeBossCine({ renderer, hud, sfx, settings }) {
  const el = document.getElementById('cine');
  const name = el ? el.querySelector('.cc-name') : null;
  const sub = el ? el.querySelector('.cc-sub') : null;
  const card = el ? el.querySelector('.cine-card') : null;
  const S = { ox: 0, oz: 0, zoom: 1 };
  const seen = new Set(), met = new Set(), halved = new Set(), known = new Map();
  let now = 0, barsTill = 0, cardTill = 0, focus = null, focusTill = 0, punchK = 0, punchAt = 0, punchDur = 1, lastTurn = -99, dim = false;
  // the card goes when its own animation ends (a busy page can start it late; the clock below is only a backstop)
  if (card) card.addEventListener('animationend', (ev) => { if (ev.animationName === 'cineCard') { cardTill = 0; el.classList.remove('card'); } });
  const calm = () => settings.bossCine === 'calm' || (settings.bossCine !== 'full' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const cls = (c, on) => el && el.classList.toggle(c, on);

  function bars(secs) {
    if (calm()) return;
    barsTill = Math.max(barsTill, now + secs);
    cls('bars', true);
  }
  function showCard(title, line, secs, fall = false) {
    if (!el || !card) return;
    name.textContent = title;
    sub.textContent = line || '';
    card.classList.toggle('fall', fall);
    card.style.setProperty('--card-dur', `${secs}s`);
    cls('card', false);
    void card.offsetWidth; // (the animation starts again)
    cls('card', true);
    cardTill = now + secs + 2;
  }
  function punch(k, secs) {
    if (calm()) return;
    punchK = k;
    punchAt = now;
    punchDur = secs;
  }
  function look(x, z, k, cap, zoom, secs) {
    if (calm()) return;
    focus = { x, z, k, cap, zoom };
    focusTill = now + secs;
  }
  function glow() {
    if (calm() || !el) return;
    cls('glow', false);
    void el.offsetWidth;
    cls('glow', true);
  }
  const info = (e) => {
    const D = ENEMIES[e.type] || e.def || {};
    return { name: D.name || (e.def && e.def.name) || 'The boss', title: D.title || '' };
  };

  /** Its entrance: in full the first time you meet one of its kind, quickly after that. */
  function entrance(e) {
    const I = info(e);
    if (!met.has(e.type)) {
      met.add(e.type);
      bars(2.9);
      look(e.x, e.z, 0.5, 6, 1.1, 1.8);
      showCard(I.name, I.title, 2.8);
      if (sfx.cine) sfx.cine('intro');
    } else {
      showCard(I.name, I.title, 1.6);
      if (sfx.cine) sfx.cine('again');
    }
  }
  /** A turn in the fight: a new phase, its rage (heavy), or half its health gone. */
  function turn(heavy) {
    lastTurn = now;
    hud.screenFlash(heavy ? 0.5 : 0.28);
    punch(heavy ? 0.1 : 0.06, heavy ? 0.8 : 0.6);
    if (heavy) bars(1.6);
    if (sfx.cine) sfx.cine(heavy ? 'phase' : 'turn');
  }

  return {
    CINE,
    /** Every event, from main.js's handleEvent. */
    event(ev, world) {
      const me = world && world.player;
      if (ev.type === 'mapChange') { focus = null; barsTill = 0; return; }
      if (!me) return;
      const near = (x, z) => Math.hypot(x - me.x, z - me.z) < CINE.near + 6;
      if (ev.type === 'bossPhase' || ev.type === 'enrage') {
        const e = world.enemyById ? world.enemyById(ev.id) : null;
        if (e && !near(e.x, e.z)) return;
        turn(true);
      } else if (ev.type === 'stagger') {
        const e = world.enemyById ? world.enemyById(ev.id) : null;
        if (!e || !e.def || !e.def.boss || !near(e.x, e.z)) return;
        glow();
        punch(0.05, 0.5);
        if (sfx.cine) sfx.cine('stagger');
      } else if (ev.type === 'death' && ev.boss) {
        if (!near(ev.x, ev.z)) return;
        const I = known.get(ev.id) || info({ type: ev.enemyType });
        hud.screenFlash(calm() ? 0.3 : 0.6);
        bars(3.4);
        look(ev.x, ev.z, 0.8, 7, 0.92, 2.2);
        punch(0.12, 2.4);
        showCard(I.name, 'falls', 3.2, true);
        if (sfx.cine) sfx.cine('fall');
      }
    },
    /** Every frame: which boss is your fight, the camera's lean and breath, the bars and the card running out. */
    frame(world, dt) {
      now += dt;
      const me = world && world.player;
      let boss = null, bd = CINE.near;
      if (me && !me.dead && world.enemies) {
        for (const e of world.enemies) {
          if (!e.def || !e.def.boss || e.dead || !(e.hp > 0) || e.state === 'waiting' || e.state === 'spawn') continue;
          if (!(e.aggro || e.state === 'windup' || e.state === 'chase' || e.state === 'charge')) continue;
          const d = Math.hypot(e.x - me.x, e.z - me.z);
          if (d < bd) { bd = d; boss = e; }
        }
      }
      if (boss) {
        if (!known.has(boss.id)) known.set(boss.id, info(boss));
        if (!seen.has(boss.id)) { seen.add(boss.id); entrance(boss); }
        if (boss.maxHp > 0 && boss.hp < boss.maxHp * 0.5 && !halved.has(boss.id)) {
          halved.add(boss.id);
          if (now - lastTurn > 4) turn(false);
        }
      }
      // the camera: a lean toward your boss (or onto a moment's spot), a breath out for big blows, a punch on the turns
      let tx = 0, tz = 0, tzoom = 1, big = false;
      if (boss && !calm()) {
        const dx = boss.x - me.x, dz = boss.z - me.z, d = Math.hypot(dx, dz) || 1, L = Math.min(d * CINE.lean, CINE.leanMax);
        tx = (dx / d) * L;
        tz = (dz / d) * L;
        tzoom = 1 + Math.max(0, Math.min(1, (d - CINE.far) / CINE.farSpan)) * CINE.farZoom;
        big = boss.state === 'windup' && (boss.dur || 0) >= CINE.big;
        if (big) tzoom += CINE.bigZoom;
      }
      const moment = focus && now < focusTill && me;
      if (moment) {
        const dx = focus.x - me.x, dz = focus.z - me.z, d = Math.hypot(dx, dz) || 1, L = Math.min(d * focus.k, focus.cap);
        tx = (dx / d) * L;
        tz = (dz / d) * L;
        tzoom = focus.zoom;
      } else focus = null;
      const a = 1 - Math.exp(-dt * (moment ? 2.6 : 1.6));
      S.ox += (tx - S.ox) * a;
      S.oz += (tz - S.oz) * a;
      S.zoom += (tzoom - S.zoom) * (1 - Math.exp(-dt * (big ? 3 : 2)));
      const pk = punchK && now - punchAt < punchDur ? punchK * (1 - (now - punchAt) / punchDur) ** 2 : 0;
      if (!pk) punchK = 0;
      const quiet = Math.abs(S.ox) + Math.abs(S.oz) < 0.01 && Math.abs(S.zoom - 1) < 0.001 && !pk;
      renderer.cine = quiet ? null : { ox: S.ox, oz: S.oz, zoom: S.zoom * (1 - pk) };
      if (big !== dim) { dim = big; cls('dim', big); }
      if (barsTill && now >= barsTill) { barsTill = 0; cls('bars', false); }
      if (cardTill && now >= cardTill) { cardTill = 0; cls('card', false); }
    },
  };
}
