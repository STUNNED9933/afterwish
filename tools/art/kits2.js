// (2.99.1) Every key's picture that was made out of another painting, painted for itself: paste into the ComfyUI page's console on Ko Ko's PC (Z-Image Turbo), two of each; then tools/art/skills/install.py with the ones chosen.
const ICON = "Close-up fantasy oil painting, full bleed to every edge, thick bold brush strokes, one subject seen very close filling the whole canvas on a strong diagonal, frozen in the middle of the action, crisp glowing rim light around its silhouette, very high contrast, saturated light against a dark simple smoky background, dramatic, painterly, simple shapes. ";
const W = {
 "red_cyclone": "Four huge glowing red claw marks curving round in a closed whirling circle, torn through dark air, seen from above, a warrior's red cloak spinning at its centre, dark crimson background.",
 "axe_storm": "A heavy double-bladed axe on a taut iron chain swung in a wide circle, the axe head huge in the foreground, a bright red trail of light behind it, dark crimson background.",
 "hammer_throw": "An iron chain hurling a tangled heap of dark armoured silhouettes through the air in a high arc, red light along the chain, dark crimson background.",
 "blood_meteor": "A warrior wrapped in red fire falling head first like a meteor onto cracked ground, the crater bursting open under him with molten red cracks, dark crimson background.",
 "blood_storm": "The roaring face of a red-haired warrior seen very close, mouth wide open, rings of red wind bursting outward from him, dark crimson background.",
 "pirouette": "A dancer's twin curved blades crossing in a full spin, two thin violet arcs of light forming a circle, dark violet background.",
 "blood_tether": "A thick chain of glowing red blood-light stretched taut between two iron hooks, drops flying off it, dark crimson background.",
 "hellrush": "A pair of armoured boots sprinting straight at the viewer over burning ground, red fire bursting from every step, dark crimson background.",
 "crossed_moons": "Two thin crescent moons of white steel light crossing each other in an X, floating petals cut in half, deep midnight blue background.",
 "no_breath": "One perfectly straight horizontal sword cut of white light across the whole canvas, a drop of water split in two in the middle of it, deep midnight blue background.",
 "full_moon_ring": "A complete ring of polished steel light like a full moon, a small dark swordsman at its centre with his blade held out, deep midnight blue background.",
 "moonrise": "A katana cutting straight upward out of still black water, a full moon rising behind the blade, drops flying up, deep midnight blue background.",
 "there_and_home": "A swordsman's blade leaving two parallel lines of white light through the dark, one going and one coming back, a small gold hilt planted in the ground at the end, deep midnight blue background.",
 "second_silence": "A katana sliding into its scabbard for the last finger's width, a bright white glint at the guard, two rings of light spreading from it, deep midnight blue background.",
 "iai_2": "A katana drawn in a steep rising cut from low to high, one long blade of white light, deep midnight blue background.",
 "iai_3": "Three katana cuts of white light crossing in one point like a star, sparks of steel, deep midnight blue background.",
 "shield_stomp": "The heavy bottom edge of a steel and gold shield slammed into stone ground, the paving cracking outward with golden light, dark navy background.",
 "vault": "An armoured knight vaulting high over a planted steel shield, cloak flying, golden light along the rim, seen from below, dark navy background.",
 "shield_thrust": "A sword thrust straight at the viewer past the edge of a great steel shield, a golden glint on its point, dark navy background.",
 "dawn_wheel": "A round golden shield spinning like the sun with long blades of light coming off its rim, dark navy background.",
 "dawnquake": "A steel gauntlet driving a glowing golden shield flat into the ground, a ring of golden light and flying stones around it, dark navy background.",
 "falling_dawn": "An armoured knight falling out of the sky shield first, a sunrise bursting from under the shield, dark navy background.",
 "dawns_grip": "An open steel gauntlet reaching forward, golden threads of light pulling from every finger, dark navy background.",
 "orbit_shield": "Three small golden shields of light circling a dark armoured silhouette, bright curved trails behind them, dark navy background.",
 "four_winds": "An archer in a green cloak leaping forward, three fainter afterimages of pale green wind behind, arrows flying outward, dark teal background.",
 "slipstream": "One silver arrow so fast that the air closes behind it in long pale green spirals, dark teal background.",
 "elder": "The face of an ancient tree spirit, bark brow and glowing green eyes, moss beard, seen very close, dark forest background.",
 "snapjaw": "A huge jaw made of twisted roots and long thorns snapping shut on glowing green light, dark forest background.",
 "thorn_row": "A row of long sharp green thorns as tall as spears bursting out of the ground toward the viewer, dark forest background.",
 "uprooted": "An ancient walking tree tearing its own roots out of the ground and leaping, earth and stones flying, green light, dark forest background.",
 "updraft": "A tall spiralling column of pale green wind lifting leaves and three glowing arrows straight up, dark teal background.",
 "homeward_arrow": "A glowing silver arrow curving all the way round in a wide arc back toward an open gloved hand, pale green wind along its path, dark teal background.",
 "briar_wall": "A thick living wall of twisted thorny briars with long sharp thorns and a few glowing green buds, dark forest background.",
 "seed_pod": "A big spiky green seed pod bursting open in the air, glowing yellow seeds and thorns flying out, dark forest background.",
 "ricochet_2": "A burning golden arrow glancing off a steel helmet in a burst of sparks, dark amber background.",
 "ricochet_3": "A small golden dragon of fire coiled around a flying arrow, jaws open, dark amber background.",
 "cold_grasp": "A colossal hand of clear blue ice closing its fingers round a dark silhouette, frost bursting between the fingers, dark navy background.",
 "palm_ride": "A robed ice mage standing on the open palm of a colossal hand of blue ice sweeping forward through snow, dark navy background.",
 "rime_prism": "A tall clear crystal pillar of ice, one beam of pale blue light entering it and leaving as three beams, dark navy background.",
 "frost_lance_2": "Two long spears of clear blue ice flying side by side, frost streaming off them, dark navy background.",
 "frost_lance_3": "One colossal jagged lance of ice as wide as a tree crashing through snow, white frost bursting, dark navy background.",
 "ley_well": "A round well of swirling violet light sunk in broken stone, shards of rock and streams of light drawn down into it, dark indigo background.",
 "upfall": "Broken slabs of stone and dark armoured silhouettes floating upward off the ground in violet light, dark indigo background.",
 "searing_chain_2": "A ring of fire rolling out over dark ground like a wave, orange and gold, dark crimson background.",
 "volcano": "A small steep volcano erupting out of cracked ground, a fountain of molten rock and fire, dark crimson background."
};
const list = async (n, f) => { const o = (await fetch('/object_info/' + n).then((r) => r.json()))[n].input.required[f]; return o[0] === 'COMBO' ? o[1].options : o[0]; }, pick = async (n, f, re) => (await list(n, f)).find((x) => re.test(x));
const g = { u: { class_type: 'UNETLoader', inputs: { unet_name: await pick('UNETLoader', 'unet_name', /z.?image.?turbo/i), weight_dtype: 'fp8_e4m3fn' } }, c: { class_type: 'CLIPLoader', inputs: { clip_name: await pick('CLIPLoader', 'clip_name', /qwen_3_4b/i), type: 'lumina2', device: 'default' } }, v: { class_type: 'VAELoader', inputs: { vae_name: await pick('VAELoader', 'vae_name', /(^|[\\/])ae\.safetensors/i) } }, m: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['u', 0], shift: 3 } } };
let n = 0; for (const [k0, says] of Object.entries(W)) { g['t_' + k0] = { class_type: 'CLIPTextEncode', inputs: { clip: ['c', 0], text: ICON + says } }; g['z_' + k0] = { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['t_' + k0, 0] } };
  for (let i = 1; i <= 2; i++) { const k = k0 + '_' + i; n++; g['l_' + k] = { class_type: 'EmptySD3LatentImage', inputs: { width: 768, height: 768, batch_size: 1 } }; g['s_' + k] = { class_type: 'KSampler', inputs: { model: ['m', 0], positive: ['t_' + k0, 0], negative: ['z_' + k0, 0], latent_image: ['l_' + k, 0], seed: 12400 + n * 13, steps: 8, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', denoise: 1 } }; g['d_' + k] = { class_type: 'VAEDecode', inputs: { samples: ['s_' + k, 0], vae: ['v', 0] } }; g['o_' + k] = { class_type: 'SaveImage', inputs: { images: ['d_' + k, 0], filename_prefix: 'afterwish/kits2/' + k } }; } }
await fetch('/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: g }) }).then((r) => r.json());

// The eight that had come out with a figure in them, painted again (afterwish/kits3) with another opening line, 'Fantasy oil painting of an object, no people, no figures, nobody in the picture ... on a strong diagonal ...', and what each is said as a thing alone.
// Chosen: {"red_cyclone": "kits2/red_cyclone_2", "axe_storm": "kits2/axe_storm_1", "hammer_throw": "kits2/hammer_throw_2", "blood_meteor": "kits2/blood_meteor_1", "blood_storm": "kits2/blood_storm_1", "blood_tether": "kits2/blood_tether_1", "crossed_moons": "kits2/crossed_moons_2", "no_breath": "kits2/no_breath_2", "full_moon_ring": "kits2/full_moon_ring_1", "moonrise": "kits2/moonrise_2", "second_silence": "kits2/second_silence_2", "iai_3": "kits2/iai_3_1", "shield_stomp": "kits2/shield_stomp_1", "vault": "kits2/vault_2", "shield_thrust": "kits2/shield_thrust_1", "dawn_wheel": "kits2/dawn_wheel_2", "dawnquake": "kits2/dawnquake_2", "falling_dawn": "kits2/falling_dawn_2", "dawns_grip": "kits2/dawns_grip_1", "orbit_shield": "kits2/orbit_shield_1", "four_winds": "kits2/four_winds_2", "elder": "kits2/elder_1", "snapjaw": "kits2/snapjaw_1", "updraft": "kits2/updraft_1", "homeward_arrow": "kits2/homeward_arrow_2", "seed_pod": "kits2/seed_pod_2", "ricochet_2": "kits2/ricochet_2_2", "ricochet_3": "kits2/ricochet_3_2", "palm_ride": "kits2/palm_ride_1", "rime_prism": "kits2/rime_prism_1", "frost_lance_2": "kits2/frost_lance_2_1", "ley_well": "kits2/ley_well_1", "upfall": "kits2/upfall_1", "searing_chain_2": "kits2/searing_chain_2_1", "volcano": "kits2/volcano_2", "there_and_home": "kits3/there_and_home_2", "thorn_row": "kits3/thorn_row_2", "uprooted": "kits3/uprooted_2", "briar_wall": "kits3/briar_wall_2", "cold_grasp": "kits3/cold_grasp_1", "pirouette": "kits3/pirouette_1", "frost_lance_3": "kits3/frost_lance_3_1"}
// Put in at 280 px, 5% off each edge, the middle tones a little brighter (as tools/art/skills/install.py does).
