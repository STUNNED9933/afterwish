// (1.71.1) The credits page (title screen and pause menu: Credits). Ko Ko, 10 December 2026: "a dedicated credits page for all
// free assets we used including music etc. We will update it over time. Also you can credit yourself and StunnedGames".
// To add a credit: add an entry to the right section (or a new section). ASSETS.md keeps the full record of every file.
export const CREDITS = [
  { title: 'Made by', items: [
    { name: 'STUNNED Games', what: 'The game, its world and its design', link: 'https://afterwish.stunnedgames.net' },
    { name: 'Claude, by Anthropic', what: 'Programming, design and art direction, working with STUNNED Games', link: 'https://www.anthropic.com/claude' },
  ] },
  { title: 'Music', note: 'Every piece of music in the game is by Scott Buckley (scottbuckley.com.au), released under Creative Commons Attribution 4.0 (CC BY 4.0).', items: [
    { name: "Chronicle", link: "https://www.scottbuckley.com.au/library/chronicle/" },
    { name: "A Dragon's Lullaby", link: "https://www.scottbuckley.com.au/library/a-dragons-lullaby-2023/" },
    { name: "Adrift Among Infinite Stars", link: "https://www.scottbuckley.com.au/library/adrift-among-infinite-stars/" },
    { name: "At The End Of All Things", link: "https://www.scottbuckley.com.au/library/at-the-end-of-all-things/" },
    { name: "Beyond These Walls", link: "https://www.scottbuckley.com.au/library/beyond-these-walls/" },
    { name: "Clear Skies", link: "https://www.scottbuckley.com.au/library/clear-skies/" },
    { name: "Decoherence", link: "https://www.scottbuckley.com.au/library/decoherence/" },
    { name: "Echoes Of Home", link: "https://www.scottbuckley.com.au/library/echoes-of-home/" },
    { name: "Eyes In The Void", link: "https://www.scottbuckley.com.au/library/eyes-in-the-void/" },
    { name: "Fate and Fortune", link: "https://www.scottbuckley.com.au/library/fate-and-fortune/" },
    { name: "First Snow", link: "https://www.scottbuckley.com.au/library/first-snow/" },
    { name: "Hymn to the Dawn", link: "https://www.scottbuckley.com.au/library/hymn-to-the-dawn/" },
    { name: "Into The Wilds", link: "https://www.scottbuckley.com.au/library/into-the-wilds/" },
    { name: "Katabasis I", link: "https://www.scottbuckley.com.au/library/katabasis-i/" },
    { name: "Memories Of Stone", link: "https://www.scottbuckley.com.au/library/memories-of-stone/" },
    { name: "Path Through The Mountains", link: "https://www.scottbuckley.com.au/library/path-through-the-mountains/" },
    { name: "Rites of Passage", link: "https://www.scottbuckley.com.au/library/rites-of-passage/" },
    { name: "Sanctuary", link: "https://www.scottbuckley.com.au/library/sanctuary/" },
    { name: "Shadows and Dust", link: "https://www.scottbuckley.com.au/library/shadows-and-dust/" },
    { name: "Signal to Noise", link: "https://www.scottbuckley.com.au/library/signal-to-noise/" },
    { name: "Soldier of Fortune", link: "https://www.scottbuckley.com.au/library/soldier-of-fortune/" },
    { name: "Song Of The Forge", link: "https://www.scottbuckley.com.au/library/song-of-the-forge/" },
    { name: "Monomyth - The Fury", link: "https://www.scottbuckley.com.au/library/the-fury/" },
    { name: "The Summoning", link: "https://www.scottbuckley.com.au/library/the-summoning/" },
    { name: "Victor Lux", link: "https://www.scottbuckley.com.au/library/victor-lux/" },
    { name: "World of Magic", link: "https://www.scottbuckley.com.au/library/world-of-magic/" }
  ] },
  { title: 'Sound', items: [
    { name: 'Fluid R3 GM soundfont', by: 'Frank Wen', what: 'The instruments behind the game\'s music and effects, rendered to notes by gleitz/midi-js-soundfonts', licence: 'CC BY 3.0', link: 'https://github.com/gleitz/midi-js-soundfonts' },
    { name: 'RPG Audio', by: 'Kenney', what: 'Button and class-choice sounds', licence: 'CC0', link: 'https://kenney.nl' },
  ] },
  { title: 'Models and animation', items: [
    { name: 'KayKit Medieval Hexagon Pack', by: 'Kay Lousberg', what: 'Houses, halls, castle walls and town props', licence: 'CC0', link: 'https://kaylousberg.com' },
    { name: 'Kite Shield 1 (Medieval Weapons/Shields)', by: 'Lucian Pavel', what: 'The shield the Bulwark throws (Shield Toss)', licence: 'CC0', link: 'https://opengameart.org/node/81753' },
    { name: 'Katana', by: 'Clint Bellanger', what: "The Samurai's katana and its saya", licence: 'CC0', link: 'https://opengameart.org/content/katana' },
    { name: 'Stylized Nature MegaKit', by: 'Quaternius', what: 'Trees, rocks and plants', licence: 'CC0', link: 'https://quaternius.com/packs/stylizednaturemegakit.html' },
    { name: 'Fantasy Props MegaKit', by: 'Quaternius', what: 'The training dummies, Lark\'s herb stall and its goods, the plaza\'s benches, the Seraph\'s candles, the rolled bounties, and the pottery, bookshelves and fallen books in the lands', licence: 'CC0', link: 'https://quaternius.com/packs/fantasypropsmegakit.html' },
    { name: 'Medieval Village MegaKit', by: 'Quaternius', what: 'The notice boards\' posts, planks and roofs, the Seraph\'s plinth and the Telling Glass\'s foot', licence: 'CC0', link: 'https://quaternius.com/packs/medievalvillagemegakit.html' },
    { name: 'Universal Animation Library 1 and 2', by: 'Quaternius', what: 'Walk cycles, idles, emotes, villager animations and the sword moves', licence: 'CC0', link: 'https://quaternius.com' },
    { name: 'Rabbit', by: 'Snabisch', what: 'The Wishkin\'s bunny shape', licence: 'CC0', link: 'https://opengameart.org/content/rabbit-0' },
    { name: 'Kitsune Fox', by: 'Grab3D', what: 'The Wishkin\'s spirit-fox shape', licence: 'CC0', link: 'https://grab3d.com/models/creatures/kitsune-fox' },
  ] },
  { title: 'Textures', items: [
    { name: 'Tileable Dirt Textures', by: 'Cethiel', what: 'The training yard\'s floor in the Wishkeep', licence: 'CC0', link: 'https://opengameart.org/content/tileable-dirt-textures' },
  ] },
  { title: 'Made with', items: [
    { name: 'three.js', what: 'The 3D engine', licence: 'MIT', link: 'https://threejs.org' },
    { name: 'meshoptimizer', by: 'Arseny Kapoulkine', what: 'Model compression', licence: 'MIT', link: 'https://github.com/zeux/meshoptimizer' },
    { name: 'PeerJS', what: 'Private rooms between friends', licence: 'MIT', link: 'https://peerjs.com' },
    { name: 'Tripo', what: 'The game\'s own characters, creatures, gear, landmarks and paintings were generated with Tripo from our own designs', link: 'https://www.tripo3d.ai' },
    { name: 'Cormorant Garamond and Barlow Semi Condensed', what: 'The game\'s typefaces, from Google Fonts', licence: 'SIL Open Font Licence', link: 'https://fonts.google.com' },
    { name: 'Lilita One (by Juan Montoreano) and Bangers (by Vernon Adams)', what: 'The faces of the damage numbers: hits, and crits', licence: 'SIL Open Font Licence', link: 'https://fonts.google.com' },
  ] },
];
