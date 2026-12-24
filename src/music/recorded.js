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
  // (2.39.0) By other composers, from OpenGameArt (tools/audio/pieces.py cuts and levels them; `by`, or Scott Buckley)
  'slave-to-no-one': { lufs: -18.9, title: 'A Slave To No One', by: 'Jonathan Shaw (www.jshaw.co.uk)', licence: 'CC BY 3.0', page: 'a-slave-to-no-one-rpg-orchestral-essentials-boss-music' },
  'showdown-of-misdeeds': { lufs: -18.9, title: 'Showdown of Misdeeds', by: 'Jonathan Shaw (www.jshaw.co.uk)', licence: 'CC BY 3.0', page: 'showdown-of-misdeeds-rpg-orchestral-essentials-boss-music' },
  'fight-in-the-fields': { lufs: -18.9, title: 'A Fight in the Fields', by: 'Jonathan Shaw (www.jshaw.co.uk)', licence: 'CC BY 3.0', page: 'a-fight-in-the-fields-rpg-orchestral-essentials-combat-music' },
  'market-on-the-sea': { lufs: -18.9, title: 'Market on the Sea', by: 'Jonathan Shaw (www.jshaw.co.uk)', licence: 'CC BY 3.0', page: 'market-on-the-sea-rpg-orchestral-essentials-village-music' },
  'blackmoor-colossus': { lufs: -18.9, title: 'Blackmoor Colossus', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'colossal-boss-battle-theme' },
  'blackmoor-colossus-choir': { lufs: -18.9, title: 'Blackmoor Colossus (with choir)', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'colossal-boss-battle-theme' },
  'blackmoor-ninjas': { lufs: -18.9, title: 'Blackmoor Ninjas', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'blackmoor-ninjas-battle-theme' },
  'blackmoor-ninjas-voices': { lufs: -18.9, title: 'Blackmoor Ninjas (with voices)', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'blackmoor-ninjas-battle-theme' },
  'blackmoor-tides': { lufs: -18.9, title: 'Blackmoor Tides', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'blackmoor-tides-epic-pirate-battle-theme' },
  'blackmoor-tides-chants': { lufs: -18.9, title: 'Blackmoor Tides (with chants)', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'blackmoor-tides-epic-pirate-battle-theme' },
  'dream-raid': { lufs: -18.9, title: 'Dream Raid', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'dream-raid-cinematic-action-soundtrack' },
  'dark-descent': { lufs: -18.9, title: 'Dark Descent (Extended Cut)', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'dark-descent-extended-cut' },
  'arclight': { lufs: -18.9, title: 'ArcLight', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'arclight-epic-orchestralrock-soundtrack' },
  'tactical-pursuit': { lufs: -18.9, title: 'Tactical Pursuit', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'tactical-pursuit' },
  'theme-of-agrual': { lufs: -18.9, title: 'Theme of Agrual', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'theme-of-agrual' },
  'tropic-strike': { lufs: -18.9, title: 'Tropic Strike', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'tropic-strike-live-orchestra' },
  'you-were-my-brother': { lufs: -21.1, title: 'You Were My Brother', by: 'Matthew Pablo', licence: 'CC BY 3.0', page: 'you-were-my-brother-live-orchestra' },
  'dramatic-action': { lufs: -18.9, title: 'Dramatic Action', by: 'HorrorPen', licence: 'CC BY 3.0', page: 'dramatic-action' },
  'desecrated-temple': { lufs: -18.9, title: 'The Desecrated Temple', by: 'Insydnis', licence: 'CC BY 3.0', page: 'the-descecrated-temple' },
  'messengers-from-above': { lufs: -18.9, title: 'Messengers From Above', by: 'Ryan Yunck', licence: 'CC BY 3.0', page: 'messengers-from-above' },
  'battle-theme': { lufs: -18.9, title: 'Battle Theme', by: 'Wolfgang_', licence: 'CC0', page: 'battle-theme-0' },
  'batalha': { lufs: -18.9, title: 'Orchestral Battle Music', by: 'Lisboa', licence: 'CC BY 3.0', page: 'orchestral-battle-music-0' },
  'rise-of-spirit': { lufs: -18.9, title: 'Rise of Spirit', by: 'Alexandr Zhelanov', licence: 'CC BY 3.0', page: 'rise-of-spirit' },
  'misty-mountains': { lufs: -18.9, title: 'Misty Mountains', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'rpg-misty-mountains' },
  'last-sylph': { lufs: -18.9, title: 'The Last Sylph', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'rpg-the-last-sylph' },
  'maddies-mirror': { lufs: -18.9, title: 'Maddie\'s Mirror', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'rpg-exploration-maddies-mirror' },
  'harmony-in-the-mists': { lufs: -18.9, title: 'Harmony in the Mists', by: 'Tsorthan Grove', licence: 'CC0', page: 'harmony-in-the-mists' },
  'shifting-sands': { lufs: -18.9, title: 'Shifting Sands of Ma-Kali', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'shifting-sands-of-ma-kali' },
  'the-graveyard': { lufs: -18.9, title: 'The Graveyard', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'rpg-the-graveyard' },
  'jade-kings-throne': { lufs: -18.9, title: 'Views From Atop the Jade King\'s Throne', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'views-from-atop-the-jade-kings-throne' },
  'misty-fjord': { lufs: -18.9, title: 'Misty Fjord', by: 'Tausdei', licence: 'CC BY 3.0', page: 'misty-fjord' },
  'black-temple': { lufs: -18.9, title: 'The Black Temple', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'rpg-exploration-the-black-temple' },
  'white-gates': { lufs: -18.9, title: 'Through The White Gates', by: 'HitCtrl', licence: 'CC BY 3.0', page: 'rpgthroughthewhitegates' },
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

/**
 * (2.39.0) Ko Ko, 24 Dec: "better and more vast + adaptive music (bossing music not same across all bosses, region specific music etc)". Thirty-six bosses
 * had seven pieces between them, and seven pairs of regions shared one. Each boss's own: the piece it opens with, and, for some, the one its last bar of
 * health brings in. `sync`: the same piece with its voices let in, taken up at the very bar it had reached.
 */
export const BOSS_PIECE = {
  boss: ['the-fury'], herald: ['slave-to-no-one'], asker: ['fate-and-fortune'], boss2: ['theme-of-agrual'], boss3: ['blackmoor-colossus', 'blackmoor-colossus-choir', 'sync'],
  cinder: ['arclight'], undertow: ['blackmoor-tides', 'blackmoor-tides-chants', 'sync'], rootmother: ['rites-of-passage'], choir: ['messengers-from-above'], stillness: ['eyes-in-the-void'],
  unblinking: ['desecrated-temple'], ianitor: ['soldier-of-fortune'], arbiter: ['victor-lux'], desiderium: ['dramatic-action'], fiat: ['dream-raid', 'rise-of-spirit'],
  vesper: ['the-summoning'], cairnlord: ['fight-in-the-fields'], circlekeeper: ['batalha'], ashmother: ['battle-theme'], ondra: ['tropic-strike'], lookback: ['dark-descent'], seneschal: ['showdown-of-misdeeds'], regent: ['dream-raid'],
  clockless: ['tactical-pursuit'], threadbearer: ['fate-and-fortune', 'you-were-my-brother'], orison: ['messengers-from-above'], weight: ['desecrated-temple'],
  far_lampcalls: ['blackmoor-tides', 'blackmoor-tides-chants', 'sync'], far_heartwood: ['theme-of-agrual'], far_namecaller: ['eyes-in-the-void'], far_stareater: ['arclight'], far_otherself: ['blackmoor-ninjas', 'blackmoor-ninjas-voices', 'sync'],
  far_aurel: ['victor-lux'], far_stairwarden: ['blackmoor-ninjas', 'blackmoor-ninjas-voices', 'sync'], far_oldwant: ['blackmoor-colossus', 'blackmoor-colossus-choir', 'sync'], breachlord: ['the-fury'],
  // the Boss Hall's
  bh_lantern: ['batalha'], bh_grindstone: ['fight-in-the-fields'], bh_hollowmaw: ['dark-descent'], bh_sablewing: ['battle-theme'], bh_vaelmor: ['showdown-of-misdeeds'], bh_hollowcrown: ['rites-of-passage', 'messengers-from-above'],
};
/** What a boss's fight sounds like now: { file, sync } (its last bar of health brings in the second piece, where it has one), or null. */
export function bossPiece(type, phase = 1, phases = 1) {
  const P = BOSS_PIECE[type];
  if (!P) return null;
  const late = P[1] && phases > 1 && phase >= phases;
  return { file: late ? P[1] : P[0], sync: late && P[2] === 'sync' ? P[0] : null };
}
/** Each kind of land its own, by the map's theme; and the towns and halls that lie in one but are drawn as another. */
export const LAND_PIECE = { coast: 'misty-fjord', veil: 'misty-mountains', amber: 'last-sylph', mine: 'maddies-mirror', mirror: 'harmony-in-the-mists', bone: 'the-graveyard', desert: 'shifting-sands', terrace: 'jade-kings-throne' };
export const MAP_PIECE = { sapwell: 'last-sylph', brinemark: 'market-on-the-sea', bellhollow: 'misty-mountains', lampshaft: 'maddies-mirror', stiltwater: 'harmony-in-the-mists', ribcamp: 'the-graveyard', saltgate: 'market-on-the-sea',
  mistcup: 'jade-kings-throne', barrow: 'black-temple', barrowheart: 'black-temple', hearthstead: 'white-gates', charwick: 'white-gates', wishkeep: 'white-gates' };
export const mapPiece = (map) => (map ? MAP_PIECE[map.id] || (map.theme === 'town' ? null : LAND_PIECE[map.theme]) || null : null);

/** The credit line the licence asks for, for every piece in the game. */
export const musicCredit = () => {
  const by = {};
  for (const p of Object.values(PIECES)) if (p.by) (by[`${p.by}, ${p.licence}`] ||= []).push(`'${p.title}'`);
  return `${Object.values(PIECES).filter((p) => !p.by).map((p) => `'${p.title}'`).join(', ')}, all by Scott Buckley, released under CC-BY 4.0 (www.scottbuckley.com.au). From OpenGameArt: ${Object.entries(by).map(([k, v]) => `${v.join(', ')} by ${k}`).join('; ')}`;
};

/**
 * A player for the recordings: one piece at a time, the last fading out as the next fades in. Each is an <audio>
 * element that streams its file (nothing is loaded before it is wanted), loops, and keeps its place if you come back
 * to it soon. `level()` is how loud music is right now (0..1: the music volume and the mute).
 *   play(file | null)   what should be playing     state(file)   'ok' | 'loading' | 'bad' (bad: play the old tune)
 *   duck(on)            a menu is over it: quieter
 */
export function makeRecorded({ level, base = 'music/', has = () => true }) {
  const els = new Map(); // file -> { el, ok, want, last }
  let now = null, ducked = false, raf = 0, mood = 1;
  const step = () => {
    raf = 0;
    let moving = false;
    for (const [file, T] of els) {
      if (!T.el) continue;
      const to = (file === now ? 1 : 0) * level() * pieceGain(file) * (ducked ? 0.55 : 1) * mood, d = to - T.el.volume;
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
    /** (2.39.0) How far forward it stands: 1; less when you are nearly down; more while a boss lies Broken. */
    lean(v) { if (mood !== v) { mood = v; if (!raf) raf = requestAnimationFrame(step); } },
    duck(on) { if (ducked !== !!on) { ducked = !!on; if (!raf) raf = requestAnimationFrame(step); } },
    /** `sync`: a piece this one is another cut of: it comes in at the very moment the other has reached. */
    play(file, sync = null) {
      if (file) {
        const fresh = file !== now, T = open(file);
        if (fresh && sync && T.el) { const O = els.get(sync); if (O && O.el && O.el.currentTime > 0.5) { const at = O.el.currentTime, put = () => { try { T.el.currentTime = O.el && !O.el.paused ? O.el.currentTime : at; } catch (err) { /* it starts at its own beginning */ } }; if (T.el.readyState >= 1) put(); else T.el.addEventListener('loadedmetadata', put, { once: true }); } }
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
