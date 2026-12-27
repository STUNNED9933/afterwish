// (2.72.0) The timing of a cancel, drawn under the hero (sim/cancel.js): the wind-up fills, the blow lands on the white line, the gold stretch is where another action cuts the rest away, and the
// mark shows where yours fell. On while the tutorial teaches it, and for as long as you like in Settings. It only reads what the world tells: 'swing' and 'castStart' (a wind-up begins),
// 'blow' (it landed) and 'cancel' (what was pressed, and how it was timed).
export const cancels = { clean: 0, run: 0, best: 0, by: {}, last: null }; // what this player has done since the page opened; the tutorial watches it
const PRE = 0.32, POST = 0.62, W = 220; // seconds drawn before the line and after it; px
const X = (s) => Math.max(0, Math.min(W, ((s + PRE) / (PRE + POST)) * W));
const NAME = { aa: 'attack', move: 'walk' };
const nameOf = (k) => NAME[k] || k.toUpperCase();

export function noteCancel(ev) {
  const C = cancels;
  C.last = ev;
  if (ev.grade === 'clean') { C.clean++; C.run++; C.best = Math.max(C.best, C.run); const k = ev.from + '>' + ev.to; C.by[k] = (C.by[k] || 0) + 1; if (ev.from !== 'aa' && ev.to === 'aa') C.by['skill>aa'] = (C.by['skill>aa'] || 0) + 1; }
  else if (ev.to !== 'move') C.run = 0;
}

export function createCancelBar() {
  const el = document.createElement('div');
  el.id = 'cancel-bar'; el.className = 'hidden'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<div class="cb-track"><i class="cb-wind"></i><i class="cb-win"></i><i class="cb-fill"></i><i class="cb-line"></i><i class="cb-mark"></i></div><div class="cb-say"></div><div class="cb-run"></div>';
  document.body.appendChild(el);
  const q = (c) => el.querySelector(c), wind = q('.cb-wind'), win = q('.cb-win'), fill = q('.cb-fill'), mark = q('.cb-mark'), say = q('.cb-say'), run = q('.cb-run');
  let on = false, at = null, landed = false, w = 0.2, pre = 0.15, hold = 0, sayT = 0; // at: seconds from the blow (below 0: still winding up)
  const words = (text, cls) => { say.textContent = text; say.className = 'cb-say ' + cls; void say.offsetWidth; say.classList.add('pop'); sayT = 1.1; };
  return {
    get on() { return on; },
    set(v) { on = !!v; el.classList.toggle('hidden', !on); if (!on) { at = null; hold = 0; } },
    event(ev) {
      if (!on) return;
      if (ev.type === 'swing' || ev.type === 'castStart') {
        pre = Math.min(PRE, (ev.type === 'swing' ? ev.dur : ev.secs) || 0.1); at = -((ev.type === 'swing' ? ev.dur : ev.secs) || 0.1); landed = false; hold = 0;
        wind.style.left = X(-pre) + 'px'; wind.style.width = X(0) - X(-pre) + 'px'; mark.className = 'cb-mark';
      } else if (ev.type === 'blow') {
        if (landed || at == null) wind.style.width = '0px'; // (a skill with no wind-up of its own)
        at = 0; landed = true; hold = 0; w = ev.win || 0.2; mark.className = 'cb-mark';
        win.style.left = X(0) + 'px'; win.style.width = X(w) - X(0) + 'px';
      } else if (ev.type === 'cancel') {
        const s = Math.round(Math.abs(ev.ms) / 10) / 100;
        mark.style.left = X(ev.ms / 1000) + 'px'; mark.className = 'cb-mark on ' + ev.grade;
        if (ev.grade === 'clean') words(`Clean: ${nameOf(ev.from)}, ${nameOf(ev.to)}` + (ev.saved >= 0.03 ? `  -${ev.saved.toFixed(2)} s` : ''), 'clean');
        else if (ev.grade === 'late') words(`Late by ${Math.max(0.01, s - w).toFixed(2)} s`, 'late');
        else words(ev.ms < 0 ? `Early by ${Math.max(0.01, s).toFixed(2)} s` : 'Pressed twice', 'early');
        hold = 0.12;
        run.textContent = cancels.run > 1 ? `${cancels.run} in a row` : '';
      }
    },
    /** Each frame: under the hero's feet. */
    tick(dt, px) {
      if (!on) return;
      if (px) el.style.transform = `translate(${Math.round(px.x - W / 2)}px, ${Math.round(px.y)}px)`;
      if (sayT > 0 && (sayT -= dt) <= 0) say.className = 'cb-say';
      if (hold > 0) { hold -= dt; return; }
      if (at == null) { fill.style.width = '0px'; return; }
      at += dt;
      if (!landed && at > 0.12) at = null; // (the swing was thrown away)
      else if (!landed && at > 0) at = 0;
      if (at != null && at > POST) at = null;
      fill.style.width = at == null ? '0px' : X(at) + 'px';
      fill.classList.toggle('in', landed && at != null && at <= w);
    },
  };
}
