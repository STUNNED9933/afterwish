// (2.111.4) What a dream does to the screen (ui/dream.js, src/lives/). Ko Ko, of the Shadowdancer's second one: "could be more cinematic, with screen effects". All of it is one
// layer over the picture and a tint on the canvas: a clock that strikes, a light that follows the dancer, the colour going out of the room, smoke at the edges.
const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const face = () => `<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96" fill="none" stroke="currentColor" stroke-width="1.6"/><circle r="70" fill="none" stroke="currentColor" stroke-width="0.8"/>${Array.from({ length: 60 }, (_, i) => `<line x1="0" y1="-96" x2="0" y2="${i % 5 ? -92.500 : -88}" stroke="currentColor" stroke-width="${i % 5 ? 0.7 : 1.8}" transform="rotate(${i * 6})"/>`).join('')}${NUM.map((n, i) => `<g transform="rotate(${i * 30}) translate(0 -79)"><text text-anchor="middle" dominant-baseline="central" font-size="13" fill="currentColor">${n}</text></g>`).join('')}<g class="dx-min"><path d="M-2.400 14 L-1.200 -66 L0 -76 L1.200 -66 L2.400 14Z" fill="currentColor"/></g><g class="dx-hour"><path d="M-3.200 12 L-2.600 -40 L0 -52 L2.600 -40 L3.200 12Z" fill="currentColor"/></g><circle r="5" fill="currentColor"/></svg>`;
export function makeDreamFx({ spot, calm = () => false }) {
  const el = document.createElement('div'); el.id = 'dream-fx'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="dx-spot"></div><div class="dx-smoke"></div><div class="dx-warm"></div><div class="dx-clock"></div><div class="dx-flash"></div>';
  const $ = (c) => el.querySelector(c), S = { spot: 0, spotTo: 0, r: 0.3, rTo: 0.3, smoke: 0, smokeTo: 0, warm: 0, warmTo: 0 }; let on = false, off = null;
  const again = (n, c) => { n.classList.remove(c); void n.offsetWidth; n.classList.add(c); };
  return {
    start() { on = true; if (!el.isConnected) document.body.appendChild(el); Object.assign(S, { spot: 0, spotTo: 0, smoke: 0, smokeTo: 0, warm: 0, warmTo: 0 }); },
    stop() { on = false; clearTimeout(off); el.remove(); document.body.classList.remove('dream-still', 'dream-strike'); $('.dx-clock').innerHTML = ''; },
    /** Everybody stopped: the colour goes with them. */
    still(yes) { document.body.classList.toggle('dream-still', !!yes); },
    /** The light on whoever is dancing: `k` how dark the rest is (0 none), `r` how wide (part of the screen's height). */
    spot(k, r = 0.3) { S.spotTo = k; S.rTo = r; },
    smoke(k) { S.smokeTo = k; }, warm(k) { S.warmTo = k; },
    /** The clock says midnight: its hands come round, it strikes, and the room is as it was. */
    midnight() { if (!on) return; const c = $('.dx-clock'); c.innerHTML = face(); again(c, 'go'); if (!calm()) { again($('.dx-flash'), 'go'); document.body.classList.remove('dream-strike'); void document.body.offsetWidth; document.body.classList.add('dream-strike'); } clearTimeout(off); off = setTimeout(() => { c.classList.remove('go'); c.innerHTML = ''; document.body.classList.remove('dream-strike'); }, 2600); },
    flash() { if (on && !calm()) again($('.dx-flash'), 'go'); },
    tick(dt) {
      if (!on) return; const k = 1 - Math.exp(-2.4 * dt); for (const [a, b] of [['spot', 'spotTo'], ['r', 'rTo'], ['smoke', 'smokeTo'], ['warm', 'warmTo']]) S[a] += (S[b] - S[a]) * k;
      const L = $('.dx-spot'); L.style.opacity = S.spot.toFixed(3); if (S.spot > 0.01) { const p = spot(); if (p) L.style.background = `radial-gradient(ellipse ${(S.r * 150).toFixed(1)}vh ${(S.r * 112).toFixed(1)}vh at ${p.x.toFixed(0)}px ${p.y.toFixed(0)}px, rgba(255, 226, 170, 0.16) 0%, rgba(255, 214, 150, 0.06) 42%, rgba(6, 3, 16, 0.55) 74%, rgba(4, 2, 12, 0.9) 100%)`; }
      $('.dx-smoke').style.opacity = S.smoke.toFixed(3); $('.dx-warm').style.opacity = S.warm.toFixed(3);
    },
  };
}
