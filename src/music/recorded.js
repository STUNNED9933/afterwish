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
// (1.45) Ko Ko: "music volumes unbalanced in different maps". The pieces had been matched by plain signal level, which
// is not how loud they sound. `lufs` is each file's measured loudness as the ear weighs it (EBU R128, integrated; from
// tools/audio/loudness.sh), and every piece is turned down to LOUDNESS so one map is as loud as the next. Six pieces
// that swung widest between quiet and loud (up to 18 LU) were evened to about 9 LU (the same script).
export const LOUDNESS = -21.5;
export const pieceGain = (file) => { const p = PIECES[file]; return p && Number.isFinite(p.lufs) ? Math.min(1, Math.pow(10, (LOUDNESS - p.lufs) / 20)) : 0.8; };
export const PIECES = {
  title: { lufs: -18.9, title: 'Chronicle' },
  'echoes-of-home': { lufs: -17.9, title: 'Echoes Of Home' },
  'world-of-magic': { lufs: -18.5, title: 'World of Magic' },
  'into-the-wilds': { lufs: -19.8, title: 'Into The Wilds' },
  'katabasis-i': { lufs: -21.9, title: 'Katabasis I' },
  'shadows-and-dust': { lufs: -20.2, title: 'Shadows and Dust' },
  'path-through-the-mountains': { lufs: -18.8, title: 'Path Through The Mountains' },
  'song-of-the-forge': { lufs: -18.2, title: 'Song Of The Forge' },
  'memories-of-stone': { lufs: -21.7, title: 'Memories Of Stone' },
  'first-snow': { lufs: -19.7, title: 'First Snow' },
  'beyond-these-walls': { lufs: -20.4, title: 'Beyond These Walls' },
  'signal-to-noise': { lufs: -20.3, title: 'Signal to Noise' },
  'clear-skies': { lufs: -17.4, title: 'Clear Skies' },
  'adrift-among-infinite-stars': { lufs: -20.3, title: 'Adrift Among Infinite Stars' },
  'hymn-to-the-dawn': { lufs: -19.7, title: 'Hymn to the Dawn' },
  'at-the-end-of-all-things': { lufs: -19.4, title: 'At The End Of All Things' },
  'a-dragons-lullaby': { lufs: -20.3, title: "A Dragon's Lullaby" },
  decoherence: { lufs: -19.3, title: 'Decoherence' },
  sanctuary: { lufs: -20.3, title: 'Sanctuary' },
  'fate-and-fortune': { lufs: -18.6, title: 'Fate and Fortune' },
  'the-fury': { lufs: -19.3, title: 'Monomyth - The Fury' },
  'eyes-in-the-void': { lufs: -19.0, title: 'Eyes In The Void' },
  'the-summoning': { lufs: -20.4, title: 'The Summoning' },
  'victor-lux': { lufs: -19.1, title: 'Victor Lux' },
  'rites-of-passage': { lufs: -18.7, title: 'Rites of Passage' },
  'soldier-of-fortune': { lufs: -17.4, title: 'Soldier of Fortune' },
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
      const to = (file === now ? 1 : 0) * level() * pieceGain(file) * (ducked ? 0.55 : 1), d = to - T.el.volume;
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
