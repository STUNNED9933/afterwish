// (2.38.0) What each weapon and each skill sounds like. Ko Ko, 24 Dec: "the sound effects are not right to match the weapon nor are there more
// diversity in hit effects", "shadowdancer bossing form has glass sound instead of katana sound on his skills". A blow was chosen by class (an
// Assassin's knife, a Corsair's pistol and a katana were one sound), about forty signature skills were all the same swing, every subclass's
// own W fell through to one breath of noise, and X, C and the 5th Job's skill had no sound at all.
//
// VOICE: what a path's weapon sounds like in what it strikes ([hit, heavy]); SKILLS: by the skill's name (without its rank), [as it goes off, as it
// lands or bursts, pitch]. The sounds: tools/sfx/make.py, assets/sfx/<name><take>.mp3. test/skillsounds.test.mjs reads every kit against it.
export const TAKES = { h: 3, c: 2 };
const ONE = new Set(['s_sheath', 's_knives', 's_bowheavy', 's_bowmany', 's_cannon', 's_fireburst', 's_iceburst', 's_leyburst', 's_windburst', 's_twister', 's_roots', 's_holy', 's_holyburst', 's_shadowburst', 's_ground', 's_groundburst', 's_rope', 's_roar', 's_blink', 's_shieldtoss', 's_guard', 's_dice', 's_flare', 's_heart', 's_breath']);
export const takesOf = (n) => (ONE.has(n) ? 1 : TAKES[n[0]] || 2);

export const VOICE = {
  warrior: ['h_sword', 'c_steel'], berserker: ['h_axe', 'c_steel'], bulwark: ['h_shield', 'c_steel'], samurai: ['h_katana', 'c_blade'],
  archer: ['h_arrow', 'c_arrow'], sharpshooter: ['h_arrow', 'c_arrow', 0.86], windrunner: ['h_wind', 'c_arrow', 1.1], grovekeeper: ['h_thorn', 'c_arrow', 0.95],
  rogue: ['h_dagger', 'c_blade'], assassin: ['h_dagger', 'c_blade', 0.92], shadowdancer: ['h_star', 'c_blade'], corsair: ['h_shot', 'c_steel', 1.1],
  mender: ['h_spark', 'c_magic', 0.8], whalesinger: ['h_wind', 'c_magic', 0.7], soulstitcher: ['h_dagger', 'c_magic', 1.25], dawnwing: ['h_star', 'c_magic', 0.9],
  mage: ['h_spark', 'c_magic'], pyromancer: ['h_fire', 'c_magic', 0.85], frostbinder: ['h_ice', 'c_magic', 1.1], leymage: ['h_ley', 'c_magic'],
};
/** In a bossing form that takes up another weapon. */
export const FORM_VOICE = { shadowdancer: ['h_katana', 'c_blade'], frostbinder: ['h_ice', 'c_blade'], sharpshooter: ['h_fire', 'c_arrow'], samurai: ['h_katana', 'c_blade', 0.92], assassin: ['h_axe', 'c_blade', 1.15] };
/** What was struck, over the weapon (deathvoice.js's kinds): [clip, takes, loudness, pitch]. */
export const STRUCK = { stone: ['h_shield', 3, 0.14, 1.35], glass: ['h_ice', 3, 0.16, 1.25], slime: ['die_slime', 5, 0.10, 1.5], bug: ['k_wood_light', 5, 0.14, 1.3], shade: ['h_wind', 3, 0.14, 0.75] };

export const SKILLS = {
  // the classes'
  Cleave: ['s_greatswing'], Whirlwind: ['s_greatswing', null, 0.85], Breakthrough: ['s_dash', null, 0.9], Skyfall: ['s_flare', 's_groundburst', 0.8], Lunge: ['s_swing', null, 1.1], Faultline: ['s_ground', 's_groundburst'], 'Flail Swing': ['s_chain', 's_ground', 0.85],
  Flush: ['s_roar', 's_groundburst', 1.25], Dragonline: ['s_bow', 's_chain', 0.95], Dragonback: ['s_roar', 's_fireburst', 0.95], Dragonsight: ['s_roar', 's_fireburst', 0.7], Wyrmfire: ['s_fire', 's_fireburst', 1.1], 'Piercing Shot': ['s_bow', null, 0.95], 'Two at Once': ['s_bow', 's_bow', 1.1], "Dragon's Glance": ['s_bow', 's_fire', 0.8], Barrage: ['s_bowmany'], 'Evasive Roll': ['s_dash', null, 1.15], 'Arrow Storm': ['s_bowmany', null, 0.85], 'Snap Shot': ['s_bow', null, 1.15], Tripline: ['s_rope'], 'Bank Shot': ['s_bow', 's_shieldtoss', 1.3],
  'Mercy Stroke': ['s_knife', null, 0.9], 'Fan of Knives': ['s_knives'], Nightstep: ['s_blink', null, 0.9], 'Last Rites': ['s_shadow', 's_knife', 0.85], 'Flying Dagger': ['s_knife', null, 1.15], Pickpocket: ['s_dash', 's_knife', 1.3], 'Shadow Swap': ['s_knife', 's_blink', 0.8],
  'Fire Bolt': ['s_fire', null, 1.2], 'Frozen Orb': ['s_ice', 's_iceburst', 0.85], Starwake: ['s_blink', null, 1.15], Meteor: ['s_flare', 's_fireburst', 0.75], 'Spark Lance': ['s_ley', null, 1.35], 'Flame Fan': ['s_fire', null, 0.9], 'Threefold Sigil': ['s_ley', 's_leyburst', 0.8],
  // (2.68.0) the R key (sim/rkeys.js)
  'Chain Axe': ['s_chain', 's_groundburst', 0.8], 'Shield Ride': ['s_shieldtoss', 's_ground', 0.8], 'One Breath': ['s_sheath', 's_katana', 0.85], Windfall: ['s_bow', 's_windburst', 0.9], 'Four Winds': ['s_dash', 's_wind', 1.2], 'Wake the Elder': ['s_roots', 's_groundburst', 0.75], 'Curtain Call': ['s_shadow', 's_shadowburst', 1.1], Skate: ['s_ice', 's_iceburst', 0.95], Starfall: ['s_ley', 's_leyburst', 1.1],
  // the Mender and her three (made of what there is until they have their own: docs/design/mender.md)
  Peal: ['s_holy', null, 1.3], 'Great Peal': ['s_holy', 's_holyburst', 0.95], 'Through Them All': ['s_knives', 's_chain', 1.05], 'Dawn Dive': ['s_windburst', 's_holyburst', 1.2], 'Lantern Seed': ['s_flare', 's_holy', 1.5], Lift: ['s_wind', null, 1.3], Farbell: ['s_guard', 's_holyburst', 0.7], 'Kindly Light': ['s_holy', 's_holy', 1.6], 'Second Wind': ['s_breath', 's_holy', 0.9], Evensong: ['s_holy', 's_holyburst', 0.65],
  Rainsong: ['s_roar', 's_heart', 1.7], 'Red String': ['s_rope', 's_chain', 1.15], 'Under My Wing': ['s_windburst', 's_guard', 1.3],
  Fluke: ['s_wind', 's_groundburst', 0.7], Spout: ['s_twister', 's_ground', 0.8], Slipstream: ['s_wind', null, 0.9], 'Whale Ride': ['s_dash', 's_groundburst', 0.65], Whalesong: ['s_roar', 's_holy', 1.6], Breach: ['s_groundburst', 's_ground', 0.7], 'Deep Call': ['s_twister', 's_groundburst', 0.6], Bubble: ['s_breath', 's_iceburst', 1.4], 'The Swell': ['s_windburst', 's_ground', 0.6], 'Held Breath': ['s_breath', null, 0.6], Leviathan: ['s_roar', 's_groundburst', 0.75], 'Song of the Deep': ['s_roar', 's_holyburst', 0.55],
  'Great Fluke': ['s_wind', 's_groundburst', 0.55], Undersong: ['s_roar', 's_holy', 1.3], Whalefall: ['s_flare', 's_groundburst', 0.5],
  Needlework: ['s_knife', null, 1.35], Pin: ['s_sheath', 's_ground', 1.2], 'Slip Stitch': ['s_dash', null, 1.5], "Cat's Cradle": ['s_rope', 's_chain', 1.35], 'Pull Tight': ['s_chain', 's_rope', 1.2], 'The Great Loom': ['s_chain', 's_shadowburst', 0.7], Backstitch: ['s_knives', null, 1.4], Patchwork: ['s_leaf', 's_holy', 1.2], 'Seam Ripper': ['s_katana', null, 1.45], Cocoon: ['s_rope', null, 0.65], 'The Red Thread': ['s_sheath', 's_shadowburst', 0.8], 'Loose Ends': ['s_chain', 's_shadowburst', 0.5],
  'Hundred Needles': ['s_knives', null, 1.15], 'Draw In': ['s_chain', 's_rope', 0.95], Unravel: ['s_shadowburst', 's_groundburst', 1.2],
  'Dawn Lance': ['s_swing', null, 1.4], Sunflash: ['s_flare', null, 1.35], Swoop: ['s_windburst', null, 1.1], Snatch: ['s_dash', 's_ground', 1.25], Alight: ['s_windburst', 's_groundburst', 1.25], 'First Light': ['s_holyburst', null, 1.1], Sunwheel: ['s_shieldtoss', null, 1.3], "Lark's Rise": ['s_leaf', 's_holyburst', 1.45], Noonfall: ['s_flare', 's_holyburst', 0.7], 'Folded Wings': ['s_breath', 's_wind', 1.25], 'Pillar of Noon': ['s_holy', 's_holyburst', 0.8], 'A Thousand Mornings': ['s_holyburst', 's_holyburst', 0.6],
  Sunspear: ['s_flare', null, 1.15], 'High Morning': ['s_holyburst', 's_groundburst', 0.8],
  // Berserker
  Bloodletter: ['s_greatswing', null, 1.05], 'Crimson Oath': ['s_roar', null, 0.9], Rend: ['s_greatswing', 's_ground', 1.2], 'Red Comet': ['s_roar', 's_groundburst', 1.2], 'Blood Frenzy': ['s_roar', 's_groundburst', 1.1], 'Send Off': ['s_greatswing', 's_groundburst', 0.7], 'Blood Tether': ['s_chain', 's_chain', 0.75], 'Crimson Rush': ['s_roar', 's_groundburst', 0.8], 'Red Horizon': ['s_roar', 's_groundburst', 0.65],
  Hellcleave: ['s_greatswing', null, 0.75], Inferno: ['s_fireburst', null, 0.85], Hellrush: ['s_dash', 's_fireburst', 0.8],
  // Bulwark
  'Shield Stomp': ['s_ground', 's_groundburst', 1.1], Vault: ['s_dash', 's_groundburst', 0.95],
  // (2.80.0) and what they come out as just after Q
  'Red Cyclone': ['s_greatswing', 's_groundburst', 1.15], 'Axe Storm': ['s_greatswing', 's_greatswing', 0.7], 'Hammer Throw': ['s_greatswing', 's_groundburst', 0.85], 'Blood Meteor': ['s_groundburst', 's_groundburst', 0.6], 'Blood Storm': ['s_flare', 's_groundburst', 0.7],
  'Crossed Moons': ['s_katana', 's_katana', 0.8], 'No Breath': ['s_katana', 's_sheath', 1.4], 'Full Moon': ['s_katana', 's_katana', 0.6], Moonrise: ['s_dash', 's_katana', 1.15], 'There and Home': ['s_dash', 's_katana', 1.3], 'Second Silence': ['s_sheath', 's_katana', 0.9],
  'Dawn Wheel': ['s_greatswing', 's_holyburst', 0.95], Dawnquake: ['s_groundburst', 's_groundburst', 0.7], 'Falling Dawn': ['s_flare', 's_holyburst', 0.8], Orbit: ['s_shieldtoss', 's_guard', 0.85], "Dawn's Grip": ['s_holy', 's_chain', 0.75],
  'Hold the Line': ['s_guard', 's_holyburst'], 'Shield Bash': ['s_guard', null, 1.25], 'Shield Toss': ['s_shieldtoss', 's_guard'], "Dawn's Call": ['s_holy', 's_holyburst', 1.1], Brace: ['s_guard', 's_groundburst', 0.85], Sunwall: ['s_holy', null, 0.85], 'Judgment Bell': ['s_holyburst', 's_holyburst', 0.8], 'Bastion Unbroken': ['s_holyburst', 's_groundburst', 0.65],
  Dawnbreaker: ['s_greatswing', 's_holy', 1.1], 'Aegis Charge': ['s_shieldtoss', 's_guard', 0.8], Judgment: ['s_holy', 's_holyburst', 1.2],
  // Samurai
  'Iai Slash': ['s_katana'], 'Crescent Moon': ['s_katana', null, 0.8], 'Swift Step': ['s_dash', null, 1.35], 'Way of the Sword': ['s_sheath', null, 0.8], 'Hanging Cut': ['s_katana', 's_katana', 1.25], 'Moon on Water': ['s_breath', 's_katana', 1.1], 'Waiting Blade': ['s_sheath', 's_katana', 0.9], 'Quiet Sheath': ['s_sheath', null, 1.15], 'Hundred Moons': ['s_sheath', 's_katana', 0.7], 'Mirror Stance': ['s_sheath', 's_katana', 1.3], 'Hundred Blossoms': ['s_katana', 's_knives', 0.9], 'Horizon Cut': ['s_sheath', 's_katana', 0.6],
  'Thousand Cuts': ['s_katana', null, 1.12], 'Field of Blades': ['s_ground', 's_knives', 1.3], 'Heaven Splitter': ['s_katana', 's_groundburst', 0.62],
  // Sharpshooter
  Ricochet: ['s_bow', null, 1.05], 'Steady Breath': ['s_breath'], Deadeye: ['s_bowheavy'], 'Strafing Fire': ['s_flare', 's_fireburst', 1.05], 'Fire Across the Field': ['s_roar', 's_fireburst', 0.8], 'Long Draw': ['s_breath', 's_bowheavy', 0.8], 'Wyrm Snare': ['s_rope', 's_roar', 0.8], 'Sky Lance': ['s_bowheavy', 's_fireburst', 0.8], 'Ten Thousand Arrows': ['s_bowmany', 's_bowmany', 0.7],
  "Dragon's Gaze": ['s_flare', null, 0.9], Wyrmstep: ['s_blink', null, 0.8], Wyrmshot: ['s_bowheavy', 's_fireburst', 0.7],
  // Windrunner
  Headwind: ['s_wind', 's_windburst'], Updraft: ['s_windburst', 's_wind', 0.9], 'Homeward Arrow': ['s_bow', 's_wind', 1.1], Kestrel: ['s_windburst', 's_windburst', 1.25], Crosswind: ['s_twister', 's_windburst'], 'Turning Wind': ['s_twister', null, 0.8], 'Tailwind Trail': ['s_wind', null, 1.25], 'Eye of Heaven': ['s_twister', null, 0.65], 'World Gale': ['s_windburst', 's_windburst', 0.6],
  Downburst: ['s_windburst', 's_groundburst', 0.8], 'Eye of the Storm': ['s_twister', null, 0.9], 'Gale Rush': ['s_dash', null, 1.0], Stormborne: ['s_twister', null, 0.7],
  // Grovekeeper
  'Briar Lash': ['s_leaf', 's_roots', 1.3], 'Thorn Row': ['s_roots', null, 1.15], 'Great Root': ['s_roots', 's_groundburst', 0.75], 'Sylvan Sentinel': ['s_roots', 's_heart', 0.8], Snapjaw: ['s_roots', 's_groundburst', 1.05], 'Leaf on the Wind': ['s_leaf', null, 1.35], 'Heart of the Grove': ['s_heart', 's_roots', 0.75], 'Briar Wall': ['s_roots', null, 1.1], 'Seed Pod': ['s_leaf', 's_ground', 1], Heartwood: ['s_roots', 's_heart'], 'Sap Gift': ['s_heart'], Uproot: ['s_roots', 's_ground', 0.7], Seedfall: ['s_leaf', 's_roots', 0.85], Worldroot: ['s_roots', 's_groundburst', 0.65], Rootwake: ['s_groundburst', 's_roots', 0.6],
  'Thorn Volley': ['s_knives', null, 0.75], 'Spring Rain': ['s_heart', null, 1.35], 'Root Stride': ['s_leaf', null, 0.75], 'Strangling Roots': ['s_roots', null, 0.9],
  // Assassin
  Shadowstrike: ['s_knife'], 'Death Lotus': ['s_knives', null, 0.9], Ambush: ['s_blink', null, 0.75], Requiem: ['s_shadowburst', 's_shadowburst'], 'Black Needle': ['s_knife', null, 1.35], 'Whirl of Blades': ['s_knives', null, 1.15], Hush: ['s_shieldtoss', 's_knife', 1.5], 'There and Back': ['s_dash', 's_knives', 0.8], "Death's Cross": ['s_shadow', 's_knives', 0.9], Blackbrand: ['s_shadow', 's_shadowburst', 1.15], 'Shadow Waltz': ['s_knives', 's_shadowburst', 0.8], 'Night Without Stars': ['s_shadowburst', 's_shadowburst', 0.6],
  'Reaping Arc': ['s_greatswing', null, 1.15], 'Scythe Throw': ['s_shieldtoss', null, 0.8], "Death's Stride": ['s_shadow', null, 0.75], 'Final Harvest': ['s_shadowburst', null, 0.8],
  // Shadowdancer
  'Starglass Kunai': ['s_knife', null, 1.2], 'Cast Shadow': ['s_shadow'], "Night's Verdict": ['s_shadowburst', 's_katana', 1.1], 'Twin Fangs': ['s_knives', 's_shadowburst', 1.3], Pirouette: ['s_wind', 's_knives', 1.3], 'Hanging Blades': ['s_knives'], 'Moon Arc': ['s_katana', 's_shadow', 0.9], Eclipse: ['s_shadowburst', 's_katana', 0.9], 'Shadow Puppet': ['s_shadow', null, 0.8], 'Eclipse Gate': ['s_shadowburst', 's_katana', 0.75], 'Thousand Shadows': ['s_shadowburst', 's_knives', 0.62],
  'Shadow Cut': ['s_katana', null, 1.05], 'Gathering Dark': ['s_shadow', null, 1.2], 'Umbral Blink': ['s_sheath', null, 1.25],
  // Corsair
  'Flintlock Shot': ['s_gun'], 'Loaded Dice': ['s_dice'], 'Grapple Hook': ['s_rope', null, 0.85], 'Ghost Tide': ['s_cannon', 's_twister', 0.75], 'From the Hip': ['s_gun', 's_gun', 1.15], Blunderbuss: ['s_cannon', 's_gun', 1.3], 'Powder Line': ['s_flare', null, 1.2], 'Deck Gun': ['s_cannon', null, 1.1], 'Coin Toss': ['s_dice', null, 1.4], 'Chain Shot': ['s_cannon', 's_chain', 1.25], 'Double or Nothing': ['s_dice', 's_dice', 0.85], 'Powder Keg': ['s_flare', 's_cannon', 1.1], "Kraken's Call": ['s_roar', 's_groundburst', 0.7], 'Last Broadside': ['s_cannon', 's_cannon', 0.7],
  'Fan the Hammer': ['s_gun', null, 1.1], Broadside: ['s_cannon', null, 1.0], 'Fire All Cannons': ['s_cannon', 's_cannon', 0.8],
  // Pyromancer
  Firebrand: ['s_flare', 's_fireburst', 1.25], 'Both Hands': ['s_flare', 's_fireburst', 1.1], Comet: ['s_flare', 's_fireburst', 0.7], Volcano: ['s_groundburst', 's_fireburst', 0.7], Flamestep: ['s_flare', null, 1.35], Phoenix: ['s_fireburst', null, 0.9], 'Fire Whirl': ['s_fire', 's_wind', 0.8], 'Fire Torrent': ['s_fire', 's_breath', 0.75], Combustion: ['s_flare', 's_fireburst', 0.95], 'Blast Jump': ['s_fireburst', 's_ground', 1.05], Backdraft: ['s_breath', 's_fireburst', 1.15], 'Rolling Sun': ['s_flare', 's_fireburst', 0.7], 'Living Flame': ['s_flare', 's_fire', 0.8], Suncrash: ['s_flare', 's_groundburst', 0.65], Sunfall: ['s_flare', 's_fireburst', 0.6],
  Sunwave: ['s_fireburst', null, 1.15], 'Skyfall Dive': ['s_flare', 's_fireburst', 0.85], Wingbeat: ['s_windburst', null, 0.9], 'Rebirth Nova': ['s_fireburst', null, 0.7],
  // Frostbinder
  'Frost Lance': ['s_ice'], Rimestep: ['s_blink', null, 1.35], "Winter's Hands": ['s_iceburst', null, 0.8], 'Parting Lances': ['s_ice', 's_ice', 1.2], 'Glacier Spear': ['s_ice', 's_iceburst', 0.75], 'Flash Freeze': ['s_breath', 's_iceburst', 1.2], 'Great Icicle': ['s_ice', null, 0.7], 'Deep Freeze': ['s_iceburst', 's_iceburst', 1.1], Icejaw: ['s_ice', 's_iceburst', 1.1], Glacier: ['s_ground', 's_iceburst', 1.3], 'Mirror Ice': ['s_ice', 's_iceburst', 0.75], 'Absolute Cold': ['s_iceburst', 's_iceburst', 0.7], 'Long Winter': ['s_iceburst', 's_iceburst', 0.6],
  Rake: ['s_ice', null, 0.7], 'Back-Rake': ['s_ice', null, 0.8], Hammerfall: ['s_iceburst', 's_groundburst', 0.6], 'Cold Grasp': ['s_breath', 's_iceburst', 0.8], 'Palm Ride': ['s_wind', null, 1.1], 'Winter Closes': ['s_iceburst', 's_iceburst', 0.5],
  // Ley Mage
  'Ley Bolt': ['s_ley'], 'Ley Circle': ['s_ley', null, 0.6], 'Ley Step': ['s_blink', null, 1.2], Cataclysm: ['s_leyburst', 's_leyburst'], 'Crossing Bolts': ['s_ley', 's_ley', 1.15], 'Heavy Bolt': ['s_leyburst', null, 1.1], 'Ley Lance': ['s_ley', null, 1.2], 'Ley Well': ['s_leyburst', 's_ley', 0.7], Upfall: ['s_ley', 's_leyburst', 0.75], 'Wide Orbit': ['s_ley', null, 0.67], 'Ley Tether': ['s_chain', 's_leyburst', 1.25], Undertow: ['s_shadow', 's_leyburst', 0.9], 'Event Horizon': ['s_guard', 's_leyburst', 1.2], 'Ley Convergence': ['s_leyburst', 's_leyburst', 1.2], 'Ley Collapse': ['s_leyburst', 's_leyburst', 0.65],
  'Ley Fracture': ['s_leyburst', null, 1.35], Annihilation: ['s_leyburst', 's_groundburst', 0.7],
};
export const bare = (name) => String(name || '').replace(/ (I|II|III)$/, '');
/** A skill's sound as it goes off, or (burst) as it lands: { clip, rate }, or null. */
export function soundOf(name, burst = false) {
  const S = SKILLS[bare(name)]; if (!S) return null;
  const clip = burst ? S[1] : S[0]; return clip ? { clip, rate: S[2] || 1 } : null;
}
