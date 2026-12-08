// (1.37) Recorded music for the whole game. Ko Ko, 9 December 2026: "New menu music is good and can be kept. Game
// music throughout the game should follow this quality, current ones do not cut it (without licensing issues). the
// current code generated music is not good enough."
//
// Every piece is by Scott Buckley (www.scottbuckley.com.au), released under CC BY 4.0, as the opening page's
// 'Chronicle' is: one composer, so the game sounds like one game. Whose each is, and from where: ASSETS.md; the
// credits (sim/story.js) name them all. The files are assets/music/<file>.mp3, a few minutes of each, faded at both
// ends so they loop softly.
//
// RECORDED maps a song's id (music/songs.js: what `tune()` in main.js chooses for a map or a boss) to its recording.
// A song with no recording here, or whose file fails to load, is played on sampled notes as before.
export const PIECES = {
  title: { title: 'Chronicle' },
  'echoes-of-home': { title: 'Echoes Of Home' },
  'world-of-magic': { title: 'World of Magic' },
  'into-the-wilds': { title: 'Into The Wilds' },
  'katabasis-i': { title: 'Katabasis I' },
  'shadows-and-dust': { title: 'Shadows and Dust' },
  'path-through-the-mountains': { title: 'Path Through The Mountains' },
  'song-of-the-forge': { title: 'Song Of The Forge' },
  'memories-of-stone': { title: 'Memories Of Stone' },
  'first-snow': { title: 'First Snow' },
  'beyond-these-walls': { title: 'Beyond These Walls' },
  'signal-to-noise': { title: 'Signal to Noise' },
  'clear-skies': { title: 'Clear Skies' },
  'adrift-among-infinite-stars': { title: 'Adrift Among Infinite Stars' },
  'hymn-to-the-dawn': { title: 'Hymn to the Dawn' },
  'at-the-end-of-all-things': { title: 'At The End Of All Things' },
  'a-dragons-lullaby': { title: "A Dragon's Lullaby" },
  decoherence: { title: 'Decoherence' },
  sanctuary: { title: 'Sanctuary' },
  'fate-and-fortune': { title: 'Fate and Fortune' },
  'the-fury': { title: 'Monomyth - The Fury' },
  'eyes-in-the-void': { title: 'Eyes In The Void' },
  'the-summoning': { title: 'The Summoning' },
  'victor-lux': { title: 'Victor Lux' },
  'rites-of-passage': { title: 'Rites of Passage' },
  'soldier-of-fortune': { title: 'Soldier of Fortune' },
};

export const RECORDED = {
  // the town and the road
  haven: 'echoes-of-home',
  greenwood: 'world-of-magic', l_glade: 'world-of-magic',
  l_hounds: 'into-the-wilds', l_sunmere: 'into-the-wilds',
  fen: 'katabasis-i', drowned: 'shadows-and-dust',
  ridge: 'path-through-the-mountains',
  keep: 'memories-of-stone', l_tower: 'memories-of-stone',
  frost: 'first-snow',
  dunes: 'beyond-these-walls',
  hollow: 'signal-to-noise', rootdeep: 'signal-to-noise',
  spire: 'clear-skies', skyroad: 'clear-skies', zenith: 'clear-skies',
  maw: 'song-of-the-forge', deepash: 'song-of-the-forge',
  sanctum: 'adrift-among-infinite-stars', choir: 'adrift-among-infinite-stars',
  asterfell: 'hymn-to-the-dawn',
  starwell: 'at-the-end-of-all-things', quiet: 'at-the-end-of-all-things',
  pale: 'a-dragons-lullaby',
  seam: 'decoherence',
  answers: 'sanctuary', wants: 'sanctuary',
  // the fights
  ordeal: 'fate-and-fortune',
  l_fight: 'the-fury',
  stillness: 'eyes-in-the-void',
  l_vesper: 'the-summoning',
  granted: 'victor-lux',
  primordial: 'rites-of-passage',
  arena: 'soldier-of-fortune', ring: 'soldier-of-fortune',
};
/** The boss fights that used a map's song (the three arena bosses): theirs when it is a fight. */
export const RECORDED_FIGHT = { keep: 'the-fury', maw: 'rites-of-passage', spire: 'fate-and-fortune' };

/** The credit line the licence asks for, for every piece in the game. */
export const musicCredit = () => `${Object.values(PIECES).map((p) => `'${p.title}'`).join(', ')}, all by Scott Buckley, released under CC-BY 4.0 (www.scottbuckley.com.au)`;

/**
 * A player for the recordings: one piece at a time, the last fading out as the next fades in. Each is an <audio>
 * element that streams its file (nothing is loaded before it is wanted), loops, and keeps its place if you come back
 * to it soon. `level()` is how loud music is right now (0..1: the music volume and the mute).
 *   play(file | null)   what should be playing     state(file)   'ok' | 'loading' | 'bad' (bad: play the old tune)
 *   duck(on)            a menu is over it: quieter
 */
export function makeRecorded({ level, base = 'music/', has = () => true }) {
  const els = new Map(); // file -> { el, ok, want, last }
  let now = null, ducked = false, raf = 0;
  const step = () => {
    raf = 0;
    let moving = false;
    for (const [file, T] of els) {
      if (!T.el) continue;
      const to = (file === now ? 1 : 0) * level() * (ducked ? 0.55 : 1), d = to - T.el.volume;
      T.el.volume = Math.max(0, Math.min(1, Math.abs(d) < 0.015 ? to : T.el.volume + Math.sign(d) * 0.015));
      if (T.el.volume === 0 && file !== now && !T.el.paused) T.el.pause();
      if (T.el.volume !== to) moving = true;
    }
    if (moving) raf = requestAnimationFrame(step);
  };
  const open = (file) => {
    let T = els.get(file);
    if (T) return T;
    T = { el: null, ok: null, last: 0 };
    els.set(file, T);
    if (!has(file) || typeof Audio === 'undefined') { T.ok = false; return T; }
    const el = new Audio(base + file + '.mp3');
    el.loop = true; el.volume = 0; el.preload = 'auto';
    el.addEventListener('canplay', () => { T.ok = true; });
    el.addEventListener('error', () => { T.ok = false; T.el = null; });
    T.el = el;
    return T;
  };
  return {
    state: (file) => { const T = els.get(file); return !T || T.ok == null ? 'loading' : T.ok ? 'ok' : 'bad'; },
    now: () => now,
    duck(on) { if (ducked !== !!on) { ducked = !!on; if (!raf) raf = requestAnimationFrame(step); } },
    play(file) {
      if (file) {
        const T = open(file);
        if (T.ok === false) file = null;
        else { T.last = Date.now(); if (T.el.paused) T.el.play().catch(() => {}); } // (before the first click the browser says no: the next call asks again)
      }
      now = file || null;
      // no more than four pieces kept open: the ones longest unheard are let go
      if (els.size > 4) for (const [f, T] of [...els].sort((a, b) => a[1].last - b[1].last)) { if (els.size <= 4) break; if (f === now || (T.el && !T.el.paused)) continue; if (T.el) { T.el.removeAttribute('src'); T.el.load(); } els.delete(f); }
      if (!raf) raf = requestAnimationFrame(step);
    },
  };
}
