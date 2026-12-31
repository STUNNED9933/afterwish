// (2.4) Guided tutorials, on screen. Ko Ko, 15 Dec 2026: "Every system in the game should have a quest to guide players
// through. It would be even better if the guide is on screen rather than just plain dialogue, pulsing glow highlighting
// what players need to click and darkening the rest of the screen, if it fits. A option to skip tutorial is also
// necessary. Keep track of which tutorials players have already seen so making new characters won't have to force them
// to redo same tutorial (option to skip seen tutorials)".
//
// A tutorial is a short list of steps. Each step lights one thing on screen (the rest darkened, the thing ringed with
// a pulsing glow) and says what to do with it, in a card beside it. A step ends when the player does it (clicks the
// thing, or `until` comes true), or with Next where there is nothing to do. Skip ends the tutorial at any step. A
// tutorial seen (finished or skipped) is remembered for the account; with "Skip tutorials I've seen" on (the default),
// another character never sees it again. The darkening is only a picture: clicks go through to the game as ever.
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * env: { seen(id) -> bool, markSeen(id), skipSeen() -> bool, paused() -> bool (a loading screen, say: wait),
 * where() -> the page now (the window and tab open), goTo(page) (opens it again) }.
 *
 * (2.15.4) Ko Ko: "tutorials should have a way to return to previous step so players can read again. each tutorial
 * should have a fixed page to prevent bugs (e.g returning to previous step should take players to the previous page if
 * relevant)". Each step keeps the page it was first shown on (or its own `page`); Back goes to the step before and
 * opens that step's page again. A step gone back to is read, not redone: it has Next, whatever it asked the first time.
 * Steps: { target: selector string, or () => Element|null; title, text (HTML); until: () => bool (the step is done);
 * click: true (done when the target is clicked); next: true (a Next button); pad: px around the target;
 * (2.6.3) text may be a function; lost: { target, text } (the target gone: how to get it back); each(): called a few
 * times a second while the step plays; stay: true (2.74.0: a page to read, up until Next is pressed: what it lights going away, a talk opened over it, does not put it away) }.
 */
export function createTutor(env) {
  const root = document.createElement('div');
  root.id = 'tutor';
  root.className = 'hidden';
  root.innerHTML = `<div class="tu-hole" aria-hidden="true"></div><div class="tu-card" role="dialog" aria-live="polite">
      <div class="tu-top"><span class="tu-n"></span><span class="tu-dots" aria-hidden="true"></span><button type="button" class="tu-skip">Skip tutorial</button></div>
      <p class="tu-guard">In a tutorial: enemies leave you be</p>
      <h4 class="tu-title"></h4><div class="tu-text"></div><div class="tu-do hidden"></div>
      <div class="tu-foot"><button type="button" class="tu-back ghost">Back</button><button type="button" class="tu-go ghost hidden"></button><button type="button" class="tu-next primary">Next</button></div></div>`;
  document.body.appendChild(root);
  const hole = root.querySelector('.tu-hole'), card = root.querySelector('.tu-card');
  let run = null; // { id, steps, i, done }
  const queue = [];

  /**
   * (2.77.2) Behind another window, so not to be lit: Ko Ko's "Better gear" told him to open the Inventory again while it was open, and ringed the Inventory
   * button through it ("please try not to leave players in the dark ... with the incorrect things to press circled").
   */
  function covered(el, r) {
    const x = Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), y = Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2));
    if (r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) return false; // (off the screen: it is scrolled to)
    const top = document.elementsFromPoint(x, y).find((e) => !root.contains(e) && !chip.contains(e));
    if (!top || el.contains(top) || top.contains(el)) return false;
    const win = top.closest('section.screen, dialog, [role="dialog"], .menu-card, #inventory');
    return !!win && !win.contains(el);
  }
  const behind = (t) => { const el = !t ? null : typeof t === 'function' ? t() : document.querySelector(t); return el && el.isConnected ? el : null; }; // what a step is about, even with a window over it
  function find(t) {
    if (!t) return null;
    const el = typeof t === 'function' ? t() : document.querySelector(t);
    if (!el || !el.isConnected) return null;
    const tray = el.closest && el.closest('#dock-more'); // (2.39.1) a button in the tray: open it to show it
    if (tray && tray.classList.contains('shut') && document.body.dataset.mode === 'play') { tray.classList.remove('shut'); document.getElementById('btn-more').setAttribute('aria-expanded', 'true'); }
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return null;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return null;
    // (2.15.0) never light a button that cannot be pressed (Auto Assign on a job tab with no points, a locked tab):
    // the step's `lost` (or its own target function) says what to do first. Ko Ko: "make sure every button they
    // recommend to click is clickable"
    if (el.disabled || (el.closest && el.closest('[disabled], .shut, .locked'))) return null;
    if (covered(el, r)) return null;
    return el;
  }
  function show(i, back = false) {
    const S = run.steps[i];
    run.pages = run.pages || [];
    run.top = Math.max(run.top ?? 0, i);
    const pg = run.pages[i] || (S.page ? env.where && env.where(S.page) : null);
    if ((back || run.pages[i]) && pg && env.goTo && !run.read) env.goTo(pg); // shown before (gone back to, or on again after Back): the page it was on
    else if (S.page && env.goTo && !run.read) env.goTo(env.where ? env.where(S.page) : S.page);
    if (!run.pages[i] && env.where) run.pages[i] = env.where(S.page);
    run.i = i;
    run.el = null;
    run.seen = false;
    run.eachAt = 0;
    root.querySelector('.tu-n').textContent = run.name || 'Tutorial';
    root.querySelector('.tu-dots').innerHTML = run.steps.length > 1 ? run.steps.map((_, k) => `<i class="${k < i ? 'past' : k === i ? 'now' : ''}"></i>`).join('') : '';
    root.querySelector('.tu-top').setAttribute('aria-label', `Step ${i + 1} of ${run.steps.length}`);
    root.querySelector('.tu-title').textContent = S.title || '';
    run.text = null; setText(S);
    const nx = root.querySelector('.tu-next'); delete nx.dataset.help;
    const reread = i < run.top || !!run.read; // gone back to, or only being read (2.52.0): nothing to do on it
    nx.textContent = i === run.steps.length - 1 && (reread || (!S.until && !S.click)) ? 'Got it' : 'Next';
    nx.classList.toggle('hidden', !reread && !S.next && !(!S.until && !S.click));
    root.querySelector('.tu-skip').textContent = run.must ? 'Later' : 'Skip tutorial';
    root.querySelector('.tu-back').classList.toggle('hidden', i === 0);
    { const go = root.querySelector('.tu-go'); go.classList.toggle('hidden', !S.go); go.textContent = S.go || ''; } // (2.77.4) somewhere of its own to try it (env.go)
    // (2.56.0) what to press, on a line of its own. Ko Ko, 25 December 2026: the tutorials' text "could be less bland, and more easy to read ... players may not notice them"
    const doing = root.querySelector('.tu-do');
    doing.innerHTML = S.do ? `<span>${typeof S.do === 'function' ? S.do() : S.do}</span>` : '';
    doing.classList.toggle('hidden', !S.do); doing.classList.toggle('said', reread);
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
    if (env.onStep) env.onStep(run.id, S, reread); // (2.15.4) read, or do: Divine Providence holds you still only to read
    if (S.before && !run.read) S.before(); // (2.53.0) after onStep: a walk sent while Divine Providence still held the hero went nowhere
  }
  // (2.6.3) a step's text can be worked out as it plays (`text: () => html`: where to go, from where you are now), and a
  // step whose lit thing is gone (its window closed: Ko Ko, "the tutorial highlights still have a lot of bugs ... if the
  // player clicks out") says how to get it back (`lost: { target, text }`) and lights that instead
  function setText(S, lost) {
    const lt = lost && S.lost ? S.lost.text : null, t = lt != null ? (typeof lt === 'function' ? lt() : lt) : typeof S.text === 'function' ? S.text() : S.text || '';
    if (run.text === t) return;
    run.text = t;
    root.querySelector('.tu-text').innerHTML = t;
    const doing = root.querySelector('.tu-do'); // (what to press is for the step as it was meant: with its window gone, the words say how to get it back)
    if (S.do && doing.innerHTML) doing.classList.toggle('hidden', lt != null);
  }
  function finish(skipped) {
    if (!run) return;
    const id = run.id, onEnd = run.onEnd;
    env.markSeen(id);
    run = null;
    root.classList.add('hidden');
    if (env.onStop) env.onStop(id);
    if (onEnd) onEnd(skipped);
    next();
  }
  /** The next to play: a held one whose window is open again first, else the queue. */
  function next() {
    if (run) return;
    if (queue.length) { const q = queue.shift(); start(q.id, q.steps, q.opts); }
  }
  // (2.15.0) A tutorial whose window was closed (or its tab changed) is held, not ended: Ko Ko, "make it persistent until
  // the player chooses to skip tutorial". It waits on a small card ("open Inventory, Potential to carry on", Skip), and
  // carries on from the same step when its window is back. Others may play meanwhile.
  root.querySelector('.tu-go').addEventListener('click', () => { if (!run) return; const id = run.id; finish(false); if (env.go) env.go(id); });
  const held = [];
  const chip = document.createElement('div');
  chip.id = 'tutor-held';
  chip.className = 'hidden';
  document.body.appendChild(chip);
  function hold() {
    const r = run;
    run = null;
    root.classList.add('hidden');
    if (env.onStop) env.onStop(r.id);
    if (!held.some((h) => h.id === r.id)) held.push(r);
    drawHeld();
    next();
  }
  function resume(i, free = false) {
    run = held.splice(i, 1)[0];
    run.free = free;
    drawHeld();
    root.classList.remove('hidden');
    if (env.onStart) env.onStart(run.id, run);
    const S = run.steps[run.i]; // (a step that asks for a press on something not there would never end: read it instead)
    if (free && S.click && !find(S.target)) run.top = Math.max(run.top ?? 0, run.i + 1);
    show(run.i);
  }
  let drawn = '';
  const awayFrom = (h) => !!(h.must && h.steps[h.i].quitIf && h.steps[h.i].quitIf()); // (2.77.4) one that belongs to a place says nothing anywhere else
  function drawHeld() {
    const L = held.filter((h) => !awayFrom(h)); drawn = L.map((h) => h.id).join();
    chip.classList.toggle('hidden', !L.length);
    chip.innerHTML = L.map((h) => `<div class="th-row"><span><b>${esc(h.name || 'Tutorial')}</b> ${h.later ? 'waits for you' : `waits: ${esc(h.where ? `open ${h.where} to carry on` : 'open its window again to carry on')}`}</span><button type="button" class="th-on" data-th-on="${esc(h.id)}">Carry on</button>${h.must ? '' : `<button type="button" class="link-btn" data-th-skip="${esc(h.id)}">Skip tutorial</button>`}</div>`).join('');
  }
  chip.addEventListener('click', (e) => {
    const c = e.target.closest('[data-th-on]');
    if (c) { const i = held.findIndex((h) => h.id === c.dataset.thOn); if (i >= 0 && !run) { const m = held[i].must; held[i].later = false; resume(i, !m); } return; }
    const b = e.target.closest('[data-th-skip]'); if (!b) return;
    const i = held.findIndex((h) => h.id === b.dataset.thSkip);
    if (i >= 0) { const h = held.splice(i, 1)[0]; env.markSeen(h.id); if (h.onEnd) h.onEnd(true); drawHeld(); }
  });
  function advance() {
    if (!run) return;
    if (run.i + 1 >= run.steps.length) return finish(false);
    show(run.i + 1);
  }
  root.querySelector('.tu-next').addEventListener('click', () => { const S = run && run.steps[run.i]; if (S && S.help && !(run.i < (run.top ?? 0)) && !run.read && root.querySelector('.tu-next').dataset.help) { run.since = run.bareSince = performance.now(); root.querySelector('.tu-next').classList.add('hidden'); S.help(); } else advance(); }); // (2.77.4) `help`: the game does it for them, if they would rather
  root.querySelector('.tu-back').addEventListener('click', () => { if (run && run.i > 0) show(run.i - 1, true); });
  root.querySelector('.tu-skip').addEventListener('click', () => { if (run && run.must && !run.read) { run.later = true; hold(); } else finish(true); }); // (2.77.4) `must`: put off, not skipped
  // a click on the lit thing ends a click step (after the click has done its work)
  document.addEventListener('click', (e) => {
    if (!run) return;
    const S = run.steps[run.i];
    const at = run.i; // (once: a step done by its click and by its `until` together moves on one step, not two)
    if (S.click && !run.read && run.i >= (run.top ?? 0) && run.el && run.el.contains(e.target)) setTimeout(() => { if (run && run.i === at) advance(); }, 0);
  }, true);

  /**
   * (2.77.0) Where the card goes: below the thing lit, above it, to its right or left, or beside the window it is in: whichever hides the fewest of that window's words. The first quest's card
   * said "Read what it is" while it lay on the quest. Worked out again only when the thing, the card or the screen has changed (it reads the whole window).
   */
  let spotKey = '', spotAt = null;
  function spot(el, r, pad, vw, vh) {
    card.style.width = '';
    const cw = card.offsetWidth || 340, ch = card.offsetHeight || 160, key = [run.i, r.left, r.top, r.right, r.bottom, cw, ch, vw, vh].map(Math.round).join() + (performance.now() / 700 | 0);
    if (key === spotKey) return spotAt;
    const clampX = (x, w = cw) => Math.min(vw - w - 12, Math.max(12, x)), clampY = (y, h = ch) => Math.min(vh - h - 12, Math.max(12, y)), mid = clampX(r.left + r.width / 2 - cw / 2), g = pad + 14;
    const all = [];
    if (r.bottom + g + ch <= vh - 12) all.push({ x: mid, y: r.bottom + g });
    if (r.top - g - ch >= 12) all.push({ x: mid, y: r.top - g - ch });
    if (r.right + g + cw < vw) all.push({ x: r.right + g, y: clampY(r.top) });
    if (r.left - g - cw > 12) all.push({ x: r.left - g - cw, y: clampY(r.top) });
    const win = el.closest('.menu-card, .mp-card') || el.closest('section, dialog, [role="dialog"]'), wr = win && win.getBoundingClientRect();
    if (wr && wr.width < vw - 24) for (const [x0, room] of [[wr.right + 10, vw - wr.right - 22], [12, wr.left - 22]]) if (room >= 290) { const w = Math.min(cw, room), h = ch * cw / w; all.push({ x: x0 === 12 ? 12 + room - w : x0, y: clampY(r.top + r.height / 2 - h / 2, h), w: w < cw ? Math.floor(w) : 0, h, far: 1 }); }
    if (!all.length) all.push({ x: r.right + g + cw < vw ? r.right + g : clampX(r.left - g - cw), y: clampY(r.top) });
    if (all.length > 1 && win) {
      const words = []; for (const e of win.querySelectorAll('p, h1, h2, h3, h4, b, span, li, button, small, label, td')) { if (el.contains(e) || words.length > 400) continue; const q = e.getBoundingClientRect(); if (q.width && q.height && q.height < 260 && e.textContent.trim()) words.push(q); }
      const hides = (c) => { const w = c.w || cw, h = c.h || ch; let n = c.far ? 900 : 0; for (const q of words) n += Math.max(0, Math.min(c.x + w, q.right) - Math.max(c.x, q.left)) * Math.max(0, Math.min(c.y + h, q.bottom) - Math.max(c.y, q.top)); return n; };
      for (const c of all) c.n = hides(c);
      all.sort((a, b) => a.n - b.n);
    }
    spotKey = key; spotAt = all[0]; return spotAt;
  }
  function place() {
    const S = run.steps[run.i];
    let el = find(S.target), lost = false;
    if (!el && S.lost) { const alt = find(S.lost.target); if (alt || !S.target || run.seen || typeof S.lost.text === 'function') { el = alt; lost = true; } }
    if (el && !lost) { run.seen = run.everSeen = true; run.inWin = !!(el.closest && el.closest('section, dialog, [role="dialog"]')); }
    run.el = el;
    if (lost || S.lost || typeof S.text === 'function') setText(S, lost && (!run.read || typeof S.lost.text === 'function'));
    root.classList.toggle('tu-clear', !!S.clear); // (2.72.0) a step played in the fight itself: nothing dimmed, the card off to the side
    if (typeof S.do === 'function') { const doing = root.querySelector('.tu-do'), h = `<span>${S.do()}</span>`; if (run.doing !== h) { run.doing = h; doing.innerHTML = h; } } // (2.72.0) a count that moves
    const pad = S.pad ?? 8, vw = innerWidth, vh = innerHeight;
    if (el) {
      // out of sight in a window that scrolls: brought into view, once a step
      let r = el.getBoundingClientRect();
      if (run.scrolled !== run.i && (r.top < 0 || r.bottom > vh)) { run.scrolled = run.i; el.scrollIntoView({ block: 'center', behavior: 'smooth' }); r = el.getBoundingClientRect(); }
      Object.assign(hole.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
      hole.classList.remove('none');
      const sp = spot(el, r, pad, vw, vh);
      card.style.width = sp.w ? `${sp.w}px` : ''; card.style.left = `${sp.x}px`; card.style.top = `${sp.y}px`;
    } else {
      card.style.width = ''; hole.classList.add('none'); // nothing to light (a window still to open): the card waits in the middle, the screen dim
      const bar = document.getElementById('ability-wrap'), br = bar && bar.getBoundingClientRect(), floor = br && br.height && br.top > vh * 0.4 ? br.top : vh - 10; // (2.84.2) never on the skill bar (Ko Ko: "the tutorial text stuck on top the skill UI")
      card.style.left = `${(vw - (card.offsetWidth || 340)) / 2}px`; card.style.top = `${Math.max(12, Math.min(vh * 0.62, floor - (card.offsetHeight || 160) - 14))}px`;
      // (2.78.0) over an open window it stands beside it: the job's lesson lay on the skills it was about
      const win = document.querySelector('.screen:not(.hidden) .menu-card'), wr = win && win.getBoundingClientRect();
      if (wr && wr.width) { const right = vw - wr.right - 22, left = wr.left - 22, room = Math.max(right, left); if (room >= 270) { const w = Math.min(340, room); card.style.width = `${w}px`; card.style.left = `${right >= left ? wr.right + 10 : wr.left - 10 - w}px`; } }
    }
  }
  function frame() {
    requestAnimationFrame(frame);
    if (held.length) chip.classList.toggle('in-fight', !!(env.fighting && env.fighting())); // (2.77.4) not over a boss fight: it lay across the hit count
    if (held.length && held.filter((h) => !awayFrom(h)).map((h) => h.id).join() !== drawn) drawHeld();
    if (!run && held.length && !(env.paused && env.paused())) {
      // a held tutorial's window is open again: on from the same step
      const i = held.findIndex((h) => { const S = h.steps[h.i]; return !h.later && !(S.quitIf && S.quitIf()) && (!S.target || find(S.target)); });
      if (i >= 0) resume(i);
    }
    if (!run) return;
    const paused = env.paused && env.paused();
    root.classList.toggle('hidden', !!paused);
    if (paused) return;
    const S = run.steps[run.i];
    const reread = run.i < (run.top ?? 0) || !!run.read;
    // (2.51.3) Ko Ko: "while i was reading the tutorial after the boss fight, it disappeared half way after i click back and i can't return". The first page lights the
    // fight's result, which had closed by itself: Back held the tutorial for a window that never opens again. A page gone back to is read, so it plays with nothing lit;
    // and a held one can be carried on with from its card (run.free), its window there or not.
    const loose = reread || run.free;
    if (S.quitIf && !loose && (run.everSeen || run.must) && S.quitIf()) return hold(); // (2.15.0) held, not ended
    // (2.39.1) its window closed under it (Esc, or another opened over it): held too. The Cash Shop's tour had no `quitIf`, and stayed over every other window,
    // the screen dimmed, until it was skipped. A step that says how to get back (`lost`) or that waits for something (`until`) is left alone.
    // (2.76.0) ...a WINDOW closed under it: only those are put by. A light on the screen itself that goes out (the combo's count, ten seconds after the last kill) used to put the tutorial by too, and it
    // came back, and held the hero still, every time the count did. Ko Ko: "everytime a combo orb spawns, the game freezes"
    if (S.target && !loose && !S.stay && run.inWin && !S.lost && !S.until && run.everSeen && (typeof S.target === 'string' || S.next) && !find(S.target)) {
      if (!run.goneAt) run.goneAt = performance.now();
      if (performance.now() - run.goneAt > 700) { run.goneAt = 0; return hold(); }
    } else run.goneAt = 0;
    if (!reread && S.skipIf && S.skipIf()) return advance(); // (2.6.3) already done another way: on to the next step // (2.6.3) a window's tour, and the window closed: it ends (Tutorials, in Help, plays it again)
    if (!reread && S.until && S.until()) return advance();
    // (2.77.2) being read (from the Tutorials page, or gone back to) and done all the same: on it goes. It stayed on "Open it: Tab" with the Inventory open.
    if (reread && S.until) { const now = !!S.until(); if (run.untilAt !== run.i) { run.untilAt = run.i; run.untilWas = now; } else if (now && !run.untilWas) return advance(); }
    // (2.56.0) never a page with no way on: with nothing lit for five seconds, or forty at the same thing, Next is there. (Played again from the Tutorials page, a lesson can ask for what
    // is already done or cannot be: a quest to take with none on offer, a better piece with none in the bag.)
    if (!reread) {
      const now = performance.now(), here = `${run.id}|${run.i}`;
      if (run.hereAt !== here) { run.hereAt = here; run.since = now; run.bareSince = now; }
      if (run.el) run.bareSince = now;
      if ((now - run.bareSince > 5000 && !S.each) || now - run.since > 40000) { const nx = root.querySelector('.tu-next'); nx.classList.remove('hidden'); if (S.help) { nx.dataset.help = '1'; nx.textContent = 'Take me there'; } }
    }
    // (2.77.2) Ko Ko: "tutorial open while in well stone tab, so can't press L or open skills tab with mouse (need to close with esc first)". A step about something on the
    // screen itself waits, out of sight, while any window is open, and is back when it closes.
    const at = find(S.target) || (S.lost ? find(S.lost.target) : null) || behind(S.target) || (S.lost ? behind(S.lost.target) : null);
    const away = !!at && !!env.windowOpen && env.windowOpen() && !!at.closest('#hud, #quest-track, #minimap, #skillbar, #kin-chip, #rank-panel, #guide-switch, #fish-hud, #combo-count');
    root.classList.toggle('hidden', away); if (away) { run.since = performance.now(); return; }
    if (S.each && !run.read && (run.eachAt = (run.eachAt || 0) + 1) % 20 === 1) S.each(); // (2.6.3) a third of a second: e.g. walk on once a new map is in
    place();
  }
  requestAnimationFrame(frame);

  function start(id, steps, opts = {}) {
    run = { id, steps, i: 0, name: opts.name, onEnd: opts.onEnd, soft: !!opts.soft, where: opts.where, must: !!opts.must, replay: !!opts.force, read: !!opts.read };
    root.classList.remove('hidden');
    if (env.onStart) env.onStart(id, run);
    show(0);
  }
  return {
    /**
     * Play tutorial `id` (steps as above). Already seen and "skip seen" on: not played (false). Another playing: it
     * waits its turn. opts: { name (shown at the top), force (play even if seen), onEnd(skipped) }.
     */
    play(id, steps, opts = {}) {
      if (!opts.force && env.seen(id) && env.skipSeen()) return false;
      // (2.6.3) a system's own tutorial, started by its quest (or a job advancement), ends a first-minutes lesson still
      // playing (soft): the lesson has said its part, and the system is in front of the player now
      if (run && opts.preempt && run.soft && run.id !== id) finish(false);
      { const i = held.findIndex((h) => h.id === id && h.later); if (i >= 0 && !run) { held[i].later = false; resume(i, false); return true; } } // (2.77.4) put off, and come round again
      if (held.some((h) => h.id === id)) return true; // (2.15.0) already waiting on its window
      if (run) { if (run.id !== id && !queue.some((q) => q.id === id)) queue.push({ id, steps, opts }); return true; }
      start(id, steps, opts);
      return true;
    },
    get active() { return run ? run.id : null; },
    get replaying() { return !!(run && run.replay); },
    get step() { return run ? run.i : -1; },
    /** End the one playing (as if skipped), and any waiting. */
    cancel() { queue.length = 0; held.length = 0; drawHeld(); if (run) finish(true); },
    get held() { return held.map((h) => h.id); },
    skip() { if (run) finish(true); },
    /** (2.77.4) The one playing was not for this hero: put away, and not counted as seen. */
    drop() { if (!run) return; const id = run.id, onEnd = run.onEnd; run = null; root.classList.add('hidden'); if (env.onStop) env.onStop(id); if (onEnd) onEnd(true); next(); },
    /** (2.77.4) And whatever waits that is not theirs. */
    letGo(not) { for (const L of [queue, held]) for (let i = L.length - 1; i >= 0; i--) if (not(L[i].id)) L.splice(i, 1); drawHeld(); },
    /** (2.68.0) The player went and did what lesson `id` is about: it is over, playing or waiting. */
    done(id) { const i = held.findIndex((h) => h.id === id); if (i >= 0) { held.splice(i, 1); env.markSeen(id); drawHeld(); } else if (run && run.id === id) finish(false); },
  };
}
