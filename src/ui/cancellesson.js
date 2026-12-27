// (2.75.0) Animation cancelling, taught in a place of its own. Ko Ko, 27 Dec 2026, of the tutorial that opened by itself in Haven: "it should be optional and be different from other tutorials with its own
// dedicated environment with enemies to practice on ... the tutorial is just confusing and has way too much text, and no images". So: nothing opens it but the player; it is played in the Practice Yard, on
// straw men; and it is pictures. A race of two swordsmen first (the same time, one more blow), then one big bar: the sword stands where the blow lands, the key stands in the gold, and the thing to press is lit
// when it is time to press it. Five words a page. What counts as clean is the game's own judgement (sim/cancel.js), a little kinder until the last page (world.practice.easy).
import { cancels } from './cancelbar.js';

const MOUSE = '<svg viewBox="0 0 48 64" aria-hidden="true"><rect x="5" y="4" width="38" height="56" rx="19" fill="#10141f" stroke="currentColor" stroke-width="3.5"/><path class="rb" d="M25.5 5.6V27H41.2V23A17.4 17.4 0 0 0 25.5 5.6Z"/><path d="M24 5V28M6 28H42" stroke="currentColor" stroke-width="3" fill="none"/></svg>';
const SWORD = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M33 4L16 21l3 3L36 7l1-4zM13 20l7 7-3 3-3-3-6 7-3-3 7-6-3-3z" fill="currentColor"/></svg>';
export const NEED = [0, 3, 3, 4];
const PRE = 0.34, POST = 0.56; // seconds drawn before the blow and after it

/** Pure: what stands lit now. stage: 1 attack then Q, 2 Q then attack, 3 both in turn; `landed`: what landed last ('aa', a key, or null); `inWin`: its gold is running. Returns { mouse, key, gold }. */
export function litNow(stage, landed, inWin) {
  const q = stage === 1 ? landed === 'aa' && inWin : stage === 2 ? !(landed && landed !== 'aa' && inWin) : landed === 'aa' && inWin;
  const mouse = stage === 1 ? !(landed === 'aa' && inWin) : stage === 2 ? !!(landed && landed !== 'aa' && inWin) : !(landed === 'aa' && inWin);
  return { mouse, key: q, gold: !!inWin };
}

export function createCancelLesson({ keyName, world, leave, keepBar, barKept, sound }) {
  const el = document.createElement('section');
  el.id = 'cancel-lesson'; el.className = 'hidden'; el.setAttribute('aria-label', 'Lesson: hit faster');
  document.body.appendChild(el);
  let on = false, stage = 0, at = null, landed = null, win = 0.2, hold = 0, base = 0, t = 0, moved = 0;
  const q = (c) => el.querySelector(c), key = () => String(keyName()).toUpperCase(), X = (s) => Math.max(0, Math.min(100, ((s + PRE) / (PRE + POST)) * 100));
  const count = () => (stage === 1 ? cancels.by[`aa>q`] || 0 : stage === 2 ? cancels.by['skill>aa'] || 0 : 0) - base;
  const HEAD = ['Same time. One more blow.', 'Hit, then', 'then hit', 'Now keep it going'];

  const top = (title) => `<header><h2>${title}</h2><ol class="cl-pips">${[0, 1, 2, 3].map((i) => `<li class="${i < stage ? 'past' : i === stage ? 'now' : ''}"></li>`).join('')}</ol><button type="button" class="link-btn cl-leave">Leave</button></header>`;
  function draw() {
    const K = `<kbd class="cl-kbd">${key()}</kbd>`, M = `<span class="cl-m">${MOUSE}</span>`;
    if (stage === 0) {
      const lane = (name, n, cls) => `<div class="cl-lane ${cls}"><b>${name}</b><div>${Array.from({ length: n }, (_, i) => `<i style="--i:${i};--n:${n}"><em>${i % 2 ? `<kbd>${key()}</kbd>` : SWORD}</em><u></u></i>`).join('')}<s></s></div></div>`;
      el.innerHTML = `<div class="cl-in">${top(HEAD[0])}${lane('Waiting', 4, 'slow')}${lane('Cutting in', 5, 'fast')}<p>The grey is your hero putting the weapon away. Cut in, and it is skipped.</p><button type="button" class="primary cl-next">Try it</button></div>`;
    } else if (stage <= 3) {
      const h = stage === 1 ? `Hit, then ${K}` : stage === 2 ? `${K}, then hit` : `Hit, ${K}, hit, ${K}`;
      el.innerHTML = `<div class="cl-in">${top(h)}<div class="cl-play"><div class="cl-ask" data-k="mouse">${M}</div>
        <div class="cl-bar"><div class="cl-marks"><span class="cl-hit">${stage === 2 ? K : SWORD}</span><span class="cl-now">${stage === 2 ? M : stage === 1 ? K : '<b>NOW</b>'}</span></div><div class="cl-track"><i class="w"></i><i class="g"></i><i class="p"></i><i class="l"></i><i class="m"></i></div><div class="cl-say"></div></div>
        <div class="cl-ask" data-k="key">${K}</div></div>
        <div class="cl-got">${Array.from({ length: NEED[stage] }, () => '<i></i>').join('')}</div></div>`;
      q('.l').style.left = `${X(0)}%`; q('.cl-hit').style.left = `${X(0)}%`; gold();
    } else {
      el.innerHTML = `<div class="cl-in">${top('You have it')}<div class="cl-star" aria-hidden="true"></div><p>Works with every skill. It pays most on slow, heavy hitters like the Berserker.</p><label class="cl-keep"><input type="checkbox"${barKept() ? ' checked' : ''}> Keep the timing bar under my hero</label><div class="cl-end"><button type="button" class="ghost cl-more">Practise more</button><button type="button" class="primary cl-done">Done</button></div></div>`;
      q('.cl-keep input').addEventListener('change', (e) => keepBar(e.target.checked));
      q('.cl-more').addEventListener('click', () => go(3)); q('.cl-done').addEventListener('click', () => leave());
    }
    q('.cl-leave').addEventListener('click', () => leave());
    const nx = q('.cl-next'); if (nx) nx.addEventListener('click', () => { sound('ui'); go(1); });
  }
  function gold() { const g = q('.g'); if (g) { g.style.left = `${X(0)}%`; g.style.width = `${X(win) - X(0)}%`; q('.cl-now').style.left = `${(X(0) + X(win)) / 2 + 1}%`; } }
  function go(s) {
    stage = s; at = null; landed = null; hold = 0; cancels.run = 0;
    base = 0; base = count(); const w = world(); if (w && w.practice) w.practice.easy = s < 3 ? 0.16 : 0.06; // (kinder than a fight, and nearly the real thing on the last page)
    draw();
  }
  const say = (text, cls) => { const s = q('.cl-say'); if (!s) return; s.textContent = text; s.className = `cl-say ${cls}`; void s.offsetWidth; s.classList.add('pop'); };
  function got() {
    const n = stage === 3 ? cancels.run : count(), dots = el.querySelectorAll('.cl-got i');
    dots.forEach((d, i) => d.classList.toggle('on', i < n));
    if (n >= NEED[stage]) { sound('good'); moved = 0.7; }
  }
  return {
    get on() { return on; },
    get stage() { return stage; },
    start() { on = true; el.classList.remove('hidden'); document.body.classList.add('lesson-on'); go(0); },
    stop() { on = false; el.classList.add('hidden'); el.textContent = ''; document.body.classList.remove('lesson-on'); },
    event(ev) {
      if (!on || stage < 1 || stage > 3) return;
      if (ev.type === 'swing' || ev.type === 'castStart') { const d = (ev.type === 'swing' ? ev.dur : ev.secs) || 0.1; at = -d; landed = null; const w = q('.w'); w.style.left = `${X(-Math.min(PRE, d))}%`; w.style.width = `${X(0) - X(-Math.min(PRE, d))}%`; q('.m').className = 'm'; }
      else if (ev.type === 'blow') { at = 0; landed = ev.k; win = ev.win || 0.2; gold(); }
      else if (ev.type === 'cancel') {
        const m = q('.m'); m.style.left = `${X(ev.ms / 1000)}%`; m.className = `m on ${ev.grade}`; hold = 0.16;
        const right = stage === 3 || (stage === 1 ? ev.from === 'aa' && ev.to === 'q' : ev.from !== 'aa' && ev.to === 'aa');
        if (ev.grade === 'clean') { if (right) say('Clean!', 'clean'); got(); } else { say(ev.grade === 'late' ? 'A little sooner' : 'Wait for the gold', ev.grade); if (stage === 3) got(); }
      }
    },
    tick(dt) {
      if (!on) return;
      if (moved > 0 && (moved -= dt) <= 0) { go(stage + 1); return; }
      if (stage < 1 || stage > 3) return;
      if (hold > 0) hold -= dt; else if (at != null) { at += dt; if (landed == null && at > 0) at = at > 0.12 ? null : 0.0001; if (at != null && at > POST) { at = null; landed = null; } }
      const p = q('.p'); p.style.width = at == null ? '0%' : `${X(at)}%`;
      const L = litNow(stage, landed, landed != null && at != null && at <= win);
      q('[data-k="mouse"]').classList.toggle('lit', L.mouse); q('[data-k="key"]').classList.toggle('lit', L.key); q('.cl-bar').classList.toggle('in', L.gold);
    },
  };
}
