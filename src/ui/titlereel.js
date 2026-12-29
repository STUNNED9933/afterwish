// (2.51.0) The opening page's frame: slides, one at a time. Ko Ko, 25 December 2026: "I would the video to be scrollable (slide by slide), with different videos
// or even posters for the game." The arrows, the wheel, a drag or swipe, the left and right keys and the marks under it all turn it by one; left alone, a film
// goes on when it has played and a poster after a few seconds. Only the film on show and the next one are ever loaded.
//
// (2.50.0, before it) as large as the window allows, in a gilt frame, its own light falling on the street round it: a 32 by 18 copy of the picture, blurred.

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const POSTER_SECS = 7;

/** A film: `film` in assets/art (its first picture beside it, .webp); `shots`: [from second, name, line]. A poster: `poster`, with its words. */
export const SLIDES = [
  { film: 'reel_bosses', shots: [
    [0, 'The Unmade', 'Turn the pale blows aside. Walk out of the red ones.'],
    [3.4, 'What Looks Back', 'Somebody drew a circle and asked. This answered.'],
    [5.87, 'The Ash Mother', 'First of the grey wolves.'],
    [8.33, 'Fiat', 'It speaks, and it is done.'],
  ] },
  { poster: 'paths', name: 'Fifteen paths', line: 'Five classes, three ways to go with each. Every one of them can be yours.' },
  { film: 'reel_skies', shots: [
    [0, 'Thousand Shadows', 'The Shadowdancer, and everyone she has ever been.'],
    [2.1, 'Last Broadside', 'The Corsair still has a ship. It sank years ago.'],
    [4.5, 'Red Horizon', 'The Berserker splits the sky.'],
  ] },
  { poster: 'story', name: 'Nineteen years ago, a wish was granted', line: 'Nothing on this mountain has been able to die since. Find out who asked.' },
  { film: 'reel_haven', shots: [[0, 'Haven', 'Come home and dance about it.']] },
];
const PATHS = ['berserker', 'windrunner', 'frostbinder', 'shadowdancer', 'grovekeeper', 'corsair', 'samurai'];
const POSTERS = {
  paths: () => `<div class="tp-paths">${PATHS.map((p) => `<i style="background-image:url(portraits/class/large/${p}.webp)"></i>`).join('')}</div>`,
  story: () => '<div class="tp-land" style="background-image:url(art/land_zenith.webp)"></div>',
};
const LIGHT = { paths: 'portraits/class/large/shadowdancer.webp', story: 'art/land_zenith.webp' };

/** el: the frame's place on the page. opts: { slides, away(): put away?, setAway(bool), calm: less motion asked for }. Returns { stop() }. */
export function createReel(el, opts = {}) {
  const S = opts.slides || SLIDES, N = S.length, calm = !!opts.calm;
  const curl = '<svg class="tr-curl" viewBox="0 0 64 64" aria-hidden="true"><path d="M3 61V3h58M3 3c13 6 22 14 27 25M61 3C46 5 37 11 35 21c-1 8 8 12 12 6 3-5-3-9-6-5M3 61C5 46 11 37 21 35c8-1 12 8 6 12-5 3-9-3-5-6"/></svg>';
  const ico = (d, c = '') => `<svg viewBox="0 0 16 16" aria-hidden="true"><path class="${c}" d="${d}"/></svg>`;
  el.innerHTML = `<canvas class="tr-glow" width="32" height="18" aria-hidden="true"></canvas><div class="tr-frame">${curl.repeat(4)}<svg class="tr-star" viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0 -46 C6 -10 10 -6 46 0 C10 6 6 10 0 46 C-6 10 -10 6 -46 0 C-10 -6 -6 -10 0 -46 Z"/></svg>
    <div class="tr-pic" tabindex="0" aria-roledescription="slides" aria-label="The game, in films and posters">
      ${S.map((s, i) => `<section class="tr-slide" data-i="${i}" aria-label="${esc(s.name || s.shots[0][1])}">${s.film ? `<video muted playsinline preload="none" poster="art/${s.film}.webp"></video>` : `<div class="tr-poster">${POSTERS[s.poster]()}</div>`}<div class="tr-cap"><b></b><span></span></div></section>`).join('')}
      <button type="button" class="tr-turn prev" data-turn="-1" aria-label="The slide before">${ico('M10 3L5 8l5 5')}</button><button type="button" class="tr-turn next" data-turn="1" aria-label="The next slide">${ico('M6 3l5 5-5 5')}</button>
      <div class="tr-held" aria-hidden="true"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><path d="M40 31l32 19-32 19z"/></svg><b>Paused</b></div>
      <div class="tr-ctl"><button type="button" data-tr="pause" aria-label="Pause or play"><svg viewBox="0 0 16 16"><path class="p" d="M5 3v10M11 3v10"/><path class="q" d="M5 3l8 5-8 5z"/></svg></button><button type="button" data-tr="min" aria-label="Put it away" title="Put it away">${ico('M4 4l8 8M12 4l-8 8')}</button></div>
      <div class="tr-marks">${S.map((s, i) => `<button type="button" data-go="${i}" aria-label="${esc(s.name || s.shots[0][1])}"><i></i></button>`).join('')}</div>
    </div></div><button type="button" class="tr-open" data-tr="open">${ico('M5 3l8 5-8 5z')}Watch the game played</button>`;
  const pic = el.querySelector('.tr-pic'), slides = [...el.querySelectorAll('.tr-slide')], marks = [...el.querySelectorAll('.tr-marks i')], glow = el.querySelector('.tr-glow').getContext('2d');
  const vid = (i) => slides[i].querySelector('video'), wrap = (i) => ((i % N) + N) % N;
  let cur = -1, t = 0, last = 0, lit = 0, raf = 0, paused = calm, shot = -1, drag = null, turnedAt = 0;

  const say = (name, line) => { const c = slides[cur].querySelector('.tr-cap'); c.querySelector('b').textContent = name; c.querySelector('span').textContent = line; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); };
  const load = (i) => { const v = vid(i); if (v && !v.src) { v.muted = true; v.src = `art/${S[i].film}.mp4`; v.preload = 'auto'; } };
  const lightFrom = (src) => { try { glow.drawImage(src, 0, 0, 32, 18); } catch { /* not ready */ } };
  const place = (dx = 0, slide = true) => slides.forEach((s, i) => {
    let k = wrap(i - cur); if (k > N / 2) k -= N;
    s.classList.toggle('moving', slide && Math.abs(k) <= 1); // (a slide going round the back does not cross the picture)
    s.style.transform = `translate3d(calc(${k * 100}% + ${dx}px), 0, 0)`; s.style.visibility = Math.abs(k) <= 1 ? 'visible' : 'hidden';
    s.toggleAttribute('inert', k !== 0);
  });
  const play = () => { const v = cur >= 0 && vid(cur); el.classList.toggle('paused', paused); if (!v) return; load(cur); if (paused || el.classList.contains('away')) v.pause(); else v.play().catch(() => {}); };
  function go(i, how = true) {
    i = wrap(i);
    if (i === cur) { place(0, how); return; }
    if (cur >= 0 && vid(cur)) vid(cur).pause();
    cur = i; t = 0; shot = -1; turnedAt = performance.now();
    place(0, how);
    slides.forEach((s, k) => s.classList.toggle('on', k === cur));
    const s = S[cur], v = vid(cur);
    if (v) { load(cur); try { v.currentTime = 0; } catch { /* not loaded yet */ } } else { say(s.name, s.line); const im = new Image(); im.onload = () => { if (cur === i) lightFrom(im); }; im.src = LIGHT[s.poster]; }
    if (v) { const im = new Image(); im.onload = () => { if (cur === i && v.readyState < 2) lightFrom(im); }; im.src = `art/${s.film}.webp`; }
    play();
  }
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (cur < 0 || el.classList.contains('away') || document.hidden) return;
    const s = S[cur], v = vid(cur);
    let k = 0;
    if (v) {
      const n = v.currentTime, D = v.duration || 0;
      let j = 0; while (j + 1 < s.shots.length && s.shots[j + 1][0] <= n + 0.02) j++;
      if (j !== shot) { shot = j; say(s.shots[j][1], s.shots[j][2]); }
      k = D ? n / D : 0;
      if (now - lit > 120 && v.readyState >= 2) { lit = now; lightFrom(v); }
      if (D && n > D * 0.5) load(wrap(cur + 1));
      if (v.ended && !paused && !drag) go(cur + 1);
    } else {
      if (!paused && !drag) t += dt;
      k = Math.min(1, t / POSTER_SECS);
      if (t > POSTER_SECS * 0.4) load(wrap(cur + 1));
      if (t >= POSTER_SECS && !drag) go(cur + 1);
    }
    marks.forEach((m, i) => { m.style.transform = `scaleX(${i === cur ? k : 0})`; m.parentElement.classList.toggle('now', i === cur); });
  };
  const put = () => { el.classList.toggle('away', !!opts.away()); play(); };

  // --- turning it: arrows, marks, the wheel, a drag or a swipe, the keys
  pic.addEventListener('wheel', (e) => {
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(d) < 4) return;
    e.preventDefault();
    if (performance.now() - turnedAt > 620) go(cur + (d > 0 ? 1 : -1)); // (one notch, or one long push of a trackpad, is one slide)
  }, { passive: false });
  pic.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); e.stopPropagation(); go(cur + d); } });
  pic.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('button')) return; drag = { x: e.clientX, dx: 0, id: e.pointerId }; });
  pic.addEventListener('pointermove', (e) => { if (!drag || e.pointerId !== drag.id) return; drag.dx = e.clientX - drag.x; if (Math.abs(drag.dx) > 6 && !drag.held) { drag.held = true; try { pic.setPointerCapture(drag.id); } catch { /* gone */ } } if (drag.held) place(drag.dx, false); });
  const drop = () => { if (!drag) return; const { dx, held } = drag; drag = null; if (!held) return; const turn = Math.abs(dx) > pic.clientWidth * 0.12; void pic.offsetWidth; if (turn) go(cur + (dx < 0 ? 1 : -1)); else place(0, true); pic.dataset.dragged = '1'; setTimeout(() => delete pic.dataset.dragged, 50); };
  pic.addEventListener('pointerup', drop); pic.addEventListener('pointercancel', drop); pic.addEventListener('lostpointercapture', drop);
  el.onclick = (e) => {
    if (pic.dataset.dragged) return;
    const turn = e.target.closest('[data-turn]'), mark = e.target.closest('[data-go]'), b = e.target.closest('[data-tr]');
    if (turn) return go(cur + +turn.dataset.turn);
    if (mark) return go(+mark.dataset.go);
    if (!b && !e.target.closest('.tr-slide')) return;
    const k = b ? b.dataset.tr : 'pause';
    if (k === 'pause') { paused = !paused; return play(); }
    opts.setAway(k === 'min'); put();
  };
  go(0, false);
  el.classList.toggle('away', !!opts.away());
  play();
  raf = requestAnimationFrame((n) => { last = n; tick(n); });
  return { stop() { cancelAnimationFrame(raf); el.replaceChildren(); el.onclick = null; }, go, get at() { return cur; } };
}
