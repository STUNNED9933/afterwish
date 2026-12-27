// (2.72.0) The timing of a cancel, drawn under the hero (sim/cancel.js): On while the tutorial teaches it, and for as long as you like in Settings. It only reads what the world tells: 'swing' and 'castStart' (a wind-up begins),
// 'blow' (it landed) and 'cancel' (what was pressed, and how it was timed).
export const cancels = { clean: 0, run: 0, best: 0, by: {}, last: null }; // what this player has done since the page opened; the tutorial watches it

export function noteCancel(ev) {
  const C = cancels;
  C.last = ev;
  if (ev.grade === 'clean') { C.clean++; C.run++; C.best = Math.max(C.best, C.run); const k = ev.from + '>' + ev.to; C.by[k] = (C.by[k] || 0) + 1; if (ev.from !== 'aa' && ev.to === 'aa') C.by['skill>aa'] = (C.by['skill>aa'] || 0) + 1; }
  else if (ev.to !== 'move') C.run = 0;
}

/**
 * (2.76.0) Ko Ko: "the bar below the player is also not very helpful, it should not have the white bar, instead it should change the whole bar to indicate something is different". So the bar is one thing at a
 * time: blue and filling (a blow or a cast on its way), all gold (press another skill NOW; it drains as the moment goes), green (it was cancelled), grey (missed), red (too soon).
 */
export function createCancelBar() {
  const el = document.createElement('div');
  el.id = 'cancel-bar'; el.className = 'hidden'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="cb-track"><i></i></div><div class="cb-say"></div><div class="cb-run"></div>';
  document.body.appendChild(el);
  const fill = el.querySelector('.cb-track i'), say = el.querySelector('.cb-say'), run = el.querySelector('.cb-run');
  let on = false, s = 'idle', t = 0, len = 1, sayT = 0;
  const to = (k, secs = 0.45) => { s = k; t = 0; len = Math.max(0.05, secs); el.dataset.s = k; fill.style.width = k === 'now' ? '100%' : '0%'; };
  const words = (text, cls) => { say.textContent = text; say.className = 'cb-say ' + cls; void say.offsetWidth; say.classList.add('pop'); sayT = 1.1; };
  return {
    get on() { return on; }, get state() { return s; },
    set(v) { on = !!v; el.classList.toggle('hidden', !on); if (!on) to('idle'); },
    event(ev) {
      if (!on) return;
      if (ev.type === 'swing') to('wait', ev.dur || 0.1);
      else if (ev.type === 'castStart') to('wait', ev.secs || 0.1);
      else if (ev.type === 'blow') { if (s !== 'clean' || t > 0.12) to('now', ev.win || 0.2); }
      else if (ev.type === 'cancel') {
        if (ev.to === 'move') return; // (a step is only a step)
        to(ev.grade);
        if (ev.grade === 'clean') words(ev.saved >= 0.05 ? `${ev.saved.toFixed(1)} s saved` : 'Cancelled', 'clean'); else words(ev.grade === 'late' ? 'Late' : 'Early', ev.grade);
        run.textContent = cancels.run > 1 ? `${cancels.run} in a row` : '';
      }
    },
    /** Each frame: under the hero's feet. */
    tick(dt, px) {
      if (!on) return;
      if (px) el.style.transform = `translate(${Math.round(px.x - 85)}px, ${Math.round(px.y)}px)`;
      if (sayT > 0 && (sayT -= dt) <= 0) say.className = 'cb-say';
      t += dt;
      if (s === 'wait') { fill.style.width = `${Math.min(100, (t / len) * 100)}%`; if (t > len + 0.15) to('idle'); }
      else if (s === 'now') { fill.style.width = `${Math.max(0, 100 - (t / len) * 100)}%`; if (t > len) to('idle'); }
      else if (s !== 'idle' && t > len) to('idle');
    },
  };
}
