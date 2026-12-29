// (2.76.0) Animation cancelling, taught where the path's teacher lives. Ko Ko, 27 Dec 2026, after two tries at it: "make the tutorials be less wordy, and more action oriented"; the bar "should not have the
// white bar, instead it should change the whole bar to indicate something is different"; "usually it is done with 2 separate skills used closely together like riven e q"; "i want players to get a visual on how
// their damage changed"; "i don't want to use practice yard as the UI is very ugly". So: nothing opens it but the player; nothing is on the screen but the hero, three straw men and this; the skills are the
// hero's own (a quick one, and the two slowest they have); they cast them slowly once, then on the beat, and both are drawn as they happened: the same damage, and how long it took to land.
// What is on the beat is the game's own judgement (sim/cancel.js), a little kinder here (world.practice.easy).

/** Pure: the hero's own skills for it: a quick one, and the slowest two. `list`: [{ slot, cast }] in the bar's order. */
export function lessonSkills(list) {
  const quick = list.find((s) => s.slot === 'q' && !(s.cast > 0)) || list.find((s) => !(s.cast > 0)) || list[0];
  const rest = list.filter((s) => s !== quick).sort((a, b) => b.cast - a.cast);
  const out = [quick, rest[0], rest[1] || (rest[0] && quick)].filter(Boolean); // (a path with one slow skill hides it between two quick ones)
  return out.map((s) => s.slot);
}
/** Pure: what a hero has for it: skills that stand still and strike (one that carries them off, or is laid down to wait, shows nothing here). */
export function lessonList(w) {
  return ['q', 'z', 'x', 'w', 'c', 'b1', 'b2'].filter((s) => w.kit[s] && !w.kit[s].passive && !w.kit[s].toggle && (w.kit[s].type !== 'sig' || ['rend', 'hang', 'needles', 'scissor', 'powder', 'whirl', 'upfall', 'stars', 'tie', 'volcano', 'prism', 'flash', 'forb', 'backdraft', 'brand', 'snap', 'well', 'updraft', 'briar', 'flush', 'dline'].includes(w.kit[s].sig) /* (2.81.0) the Berserker's W: cast like any other */) && typeof w.kit[s].dmg === 'function' && w.abilityUnlocked(s)).map((slot) => ({ slot, cast: w.castTimeOf(slot) })).filter((s) => s.slot === 'q' || s.cast > 0);
}
/** Pure: a try's line for the graph: [[seconds, damage]...] as an SVG path over `w` by `h`, `secs` and `most` across and up. */
export function linePath(pts, w, h, secs, most) {
  const X = (t) => Math.round(Math.min(1, t / secs) * w * 10) / 10, Y = (d) => Math.round((h - Math.min(1, d / Math.max(1, most)) * h) * 10) / 10;
  let y = Y(0), out = `M0 ${y}`;
  for (const [t, d] of pts) { out += `H${X(t)}`; const y2 = Y(d); if (y2 !== y) out += `V${y2}`; y = y2; }
  return out;
}
export const PAGES = [{ n: 2, need: 1, slow: true }, { n: 2, need: 3 }, { n: 3, need: 2 }];

export function createCancelLesson({ skillOf, world, leave, keepBar, barKept, sound }) {
  const el = document.createElement('section');
  el.id = 'cancel-lesson'; el.className = 'hidden'; el.setAttribute('aria-label', 'Lesson: animation cancelling');
  document.body.appendChild(el);
  let on = false, page = 0, seq = [], mine = [], got = 0, wait = 0, plain = null, best = null, run = null, state = 'idle', st = 0, len = 1, home = { x: 0, z: 0 };
  const q = (c) => el.querySelector(c), S = (slot) => skillOf(slot) || { name: slot, key: slot, icon: '' };
  const chip = (slot, i) => { const s = S(slot); return `<span class="cl-skill" data-i="${i}"><img alt="" src="${s.icon}" draggable="false"><kbd>${s.key}</kbd></span>`; };
  const LINE = [() => `First the slow way: <kbd>${S(seq[0]).key}</kbd>, wait, then <kbd>${S(seq[1]).key}</kbd>.`, () => `Now <kbd>${S(seq[0]).key}</kbd>, and <kbd>${S(seq[1]).key}</kbd> as soon as it hits, while the bar is gold.`, () => 'Three in a row: press each one as the last one hits.'];

  function draw() {
    const P = PAGES[page];
    if (!P) {
      const a = plain ? plain.took : 0, b = best ? best.took : 0;
      el.innerHTML = `<div class="cl-in"><h2><span>${a.toFixed(1)} s</span><i></i><b>${b.toFixed(1)} s</b></h2>${graph()}<p>The same two skills${b > 0 && a / b >= 1.5 ? `, about ${Math.round(a / b)} times as fast` : ''}. <b>Any skill pressed as another one hits comes out at once.</b> Slow ones gain the most.</p>
        <label class="cl-keep"><input type="checkbox"${barKept() ? ' checked' : ''}> Show the timing bar while I play</label><p class="cl-where">Switch it on or off later: <kbd>Esc</kbd>, Settings, <b>Combat</b>.</p><div class="cl-end"><button type="button" class="ghost" data-more>Again</button><button type="button" class="primary" data-done>Done</button></div></div>`;
      q('.cl-keep input').addEventListener('change', (e) => keepBar(e.target.checked)); q('[data-more]').addEventListener('click', () => go(1)); q('[data-done]').addEventListener('click', () => leave());
      return;
    }
    el.innerHTML = `<div class="cl-in"><button type="button" class="link-btn cl-leave">Leave</button><p class="cl-line">${LINE[page]()}</p>
      <div class="cl-row">${seq.map(chip).join('<b class="cl-arrow" aria-hidden="true"></b>')}</div>
      <div class="cl-bar" data-s="idle"><i></i><span></span></div>${page ? graph() : ''}
      <div class="cl-got">${page ? Array.from({ length: P.need }, (_, i) => `<i class="${i < got ? 'on' : ''}"></i>`).join('') : ''}</div></div>`;
    q('.cl-leave').addEventListener('click', () => leave()); light(0);
  }
  const graph = () => `<b class="cl-axis">Damage</b><svg class="cl-graph" viewBox="0 0 560 120" preserveAspectRatio="none" role="img" aria-label="Damage over time: one at a time, and cancelled">${lines()}</svg><div class="cl-key"><span class="a">One at a time${plain ? ` <b>${plain.took.toFixed(1)} s</b>` : ''}</span><span class="b">Cancelled${best ? ` <b>${best.took.toFixed(1)} s</b>` : ''}</span></div>`;
  function lines() {
    const most = Math.max(1, plain ? plain.dmg : 0, best ? best.dmg : 0), secs = Math.max(1.2, (plain ? plain.took : 1) * 1.15 + 0.25), L = (R) => linePath([...R.pts, [secs, R.dmg]], 560, 112, secs, most * 1.06);
    return `${plain ? `<path class="a" d="${L(plain)}"/>` : ''}${best ? `<path class="b" d="${L(best)}"/>` : ''}`;
  }
  const light = (i) => el.querySelectorAll('.cl-skill').forEach((s, k) => { s.classList.toggle('lit', k === i); s.classList.toggle('past', k < i); });
  function bar(s, text = '') { state = s; const b = q('.cl-bar'); if (!b) return; b.dataset.s = s; b.querySelector('span').textContent = text; }
  function go(p) {
    page = p; got = 0; run = null; wait = 0; if (p === 0 || !mine.length) mine = lessonSkills(list()); if (PAGES[p]) seq = mine.slice(0, PAGES[p].n); const w = world(); if (w && w.practice) w.practice.easy = p === 1 ? 0.14 : 0.08;
    draw();
  }
  const list = () => lessonList(world());
  const total = () => world().enemies.reduce((a, e) => a + Math.max(0, e.maxHp - e.hp), 0);
  /** A try is over: every skill of it has landed, or one was missed. */
  function end(ok) {
    const R = run; run = null; if (!R) return;
    light(0);
    if (!ok) return;
    const P = PAGES[page], took = R.last - R.t0;
    R.took = Math.max(0.05, took);
    { const p = world().player; p.x = p.px = home.x; p.z = p.pz = home.z; p.moveTarget = null; } // (back to the mark)
    if (P.slow) { if (R.clean) { bar('late', 'Too quick! Once more, slowly'); return; } { const idle = Math.max(0, (R.b || 0) - (R.a || 0) - 0.13); if (R.b && idle > 0) { R.pts = R.pts.map(([t, d]) => [t > R.b - R.t0 ? t - idle : t, d]); R.took = Math.max(0.05, R.took - idle); } } plain = R; sound('ui'); wait = 1.1; return; } // (how long they stood thinking between the two is not counted: this is the best that waiting can do)
    if (R.clean < seq.length - 1) return;
    if (page === 1) { if (!best || R.took < best.took) best = R; }
    got++; sound('good');
    const g = q('.cl-graph'); if (g && page === 1) { g.innerHTML = lines(); q('.cl-key').outerHTML = graph().split('</svg>')[1]; } el.querySelectorAll('.cl-got i').forEach((d, i) => d.classList.toggle('on', i < got));
    if (got >= P.need) wait = 0.9;
  }
  return {
    get on() { return on; }, get page() { return page; }, get skills() { return seq; },
    start() { on = true; plain = best = null; mine = []; { const p = world().player; home = { x: p.x, z: p.z }; } el.classList.remove('hidden'); document.body.classList.add('lesson-on'); go(0); },
    stop() { on = false; el.classList.add('hidden'); el.textContent = ''; document.body.classList.remove('lesson-on'); },
    event(ev) {
      if (!on || !PAGES[page] || wait > 0) return;
      const w = world(), now = w.time;
      if (ev.type === 'castStart') { st = 0; len = Math.max(0.05, ev.secs); bar('wait', PAGES[page].slow ? S(ev.slot).name : 'Wait'); if (!run && ev.slot === seq[0]) begin(now); else if (run && run.i === 1 && ev.slot === seq[1]) run.b = now; }
      else if (ev.type === 'cancel') { if (ev.grade === 'clean' && run && ev.to === seq[run.i]) run.clean++; else if (ev.grade !== 'clean' && !PAGES[page].slow && seq.includes(ev.to)) bar(ev.grade, ev.grade === 'late' ? 'A little sooner' : 'Wait for the gold'); }
      else if (ev.type === 'blow' && ev.k !== 'aa') {
        if (!run) { if (ev.k !== seq[0]) return; begin(now); }
        if (ev.k !== seq[run.i]) { if (ev.k === seq[0]) { run = null; begin(now); } else return; }
        run.i++; run.last = now; if (run.i === 1) run.a = now; light(run.i);
        if (run.clean && run.i > 1) bar('clean', 'Clean!');
        else { st = 0; len = ev.win || 0.2; if (run.i < seq.length) bar(PAGES[page].slow ? 'idle' : 'now', PAGES[page].slow ? '' : S(seq[run.i]).key); }
        if (run.i >= seq.length) run.tail = 0.55; // (the last blow's damage, still on its way)
      }
    },
    tick(dt) {
      if (!on) return;
      if (wait > 0) { if ((wait -= dt) <= 0) go(page + 1); return; }
      if (!PAGES[page]) return;
      const w = world(), b = q('.cl-bar i'); st += dt; if (w.player.stats) w.player.stats.crit = 0; w.player.autoAttack = false; w.player.targetId = null; // (the two tries are to be compared: no lucky blows, and no swings of its own between)
      if (state === 'wait') { b.style.width = `${Math.min(100, (st / len) * 100)}%`; }
      else if (state === 'now') { b.style.width = `${Math.max(0, 100 - (st / len) * 100)}%`; if (st > len) { bar('late', ''); } }
      else b.style.width = '100%';
      if (run) {
        const d = Math.max(0, total() - run.d0); if (d !== run.dmg) { run.dmg = d; run.pts.push([w.time - run.t0, d]); }
        if (run.tail != null) { if ((run.tail -= dt) <= 0) end(true); } else if (w.time - run.t0 > 5) { run = null; light(0); bar('idle'); }
      }
    },
  };
  function begin(now) { run = { i: 0, t0: now, last: now, d0: total(), dmg: 0, pts: [], clean: 0, tail: null }; }
}
