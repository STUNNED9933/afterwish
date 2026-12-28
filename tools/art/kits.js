// (2.83.0) The keys of the reworked paths, to be painted: paste into the ComfyUI page's console on Ko Ko's PC (Z-Image Turbo), two of each; then tools/art/skills/install.py. Until then they are made from other paintings (iconvariants.py --only=powder).
const ICON = 'Close-up fantasy oil painting, full bleed to every edge, thick bold brush strokes, one subject seen very close filling the whole canvas on a strong diagonal, frozen in the middle of the action, crisp glowing rim light around its silhouette, very high contrast, saturated light against a dark simple smoky background, dramatic, painterly, simple shapes. ';
const W = {
  flintlock_2: 'Two flintlock pistols held side by side and firing apart, twin orange muzzle flashes, white gunsmoke, dark teal background.',
  flintlock_3: 'A brass blunderbuss with a huge flared bell mouth seen from the front, a fan of fire and lead shot bursting out of it at the viewer, dark teal background.',
  powder_line: 'A thick trail of black gunpowder poured across wooden deck planks, a bright flame running along it and throwing gold sparks, dark teal background.',
  deck_gun: 'A squat bronze ship cannon on a wooden carriage firing, a black cannonball leaving in a burst of orange fire and smoke, dark teal background.',
  coin_toss: 'One big spinning gold coin with a skull on it struck in mid air by a glowing bullet, golden sparks and bright lines of ricochet flying off it, dark teal background.',
  double_nothing: 'One big ivory die balanced on its corner, golden fire round it, dark green background.',
  searing_chain_2: 'A ring of fire rolling out over dark ground like a wave, orange and gold, dark crimson background.',
  searing_chain_3: 'A pillar of white-hot fire erupting upward out of cracked glowing ground, embers everywhere, dark crimson background.',
  firefly: 'A small moth made entirely of living fire, glowing wings spread, a curling trail of embers behind it, dark crimson background.',
  rime_prism: 'A tall clear crystal pillar of ice, one beam of pale blue light entering it and leaving as three beams, dark navy background.',
  frost_lance_2: 'Two long spears of clear blue ice flying side by side, frost streaming off them, dark navy background.',
  frost_lance_3: 'One colossal jagged lance of ice as wide as a tree crashing through snow, white frost bursting, dark navy background.',
  ley_well: 'A round well of swirling violet light sunk in broken stone, shards of rock and streams of light drawn down into it, dark indigo background.',
  updraft: 'A tall spiralling column of pale green wind lifting leaves and three glowing arrows straight up, dark teal background.',
  circling_arrow: 'A glowing arrow flying in a tight circle on a ring of pale green wind, the ring of light complete behind it, dark teal background.',
  briar_wall: 'A thick living wall of twisted thorny briars with long sharp thorns and a few glowing green buds, dark forest background.',
  seed_pod: 'A big spiky green seed pod bursting open in the air, glowing yellow seeds and thorns flying out, dark forest background.',
};
const list = async (n, f) => { const o = (await fetch('/object_info/' + n).then((r) => r.json()))[n].input.required[f]; return o[0] === 'COMBO' ? o[1].options : o[0]; }, pick = async (n, f, re) => (await list(n, f)).find((x) => re.test(x));
const g = { u: { class_type: 'UNETLoader', inputs: { unet_name: await pick('UNETLoader', 'unet_name', /z.?image.?turbo/i), weight_dtype: 'fp8_e4m3fn' } }, c: { class_type: 'CLIPLoader', inputs: { clip_name: await pick('CLIPLoader', 'clip_name', /qwen_3_4b/i), type: 'lumina2', device: 'default' } }, v: { class_type: 'VAELoader', inputs: { vae_name: await pick('VAELoader', 'vae_name', /(^|[\\/])ae\.safetensors/i) } }, m: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['u', 0], shift: 3 } } };
let n = 0; for (const [k0, says] of Object.entries(W)) { g['t_' + k0] = { class_type: 'CLIPTextEncode', inputs: { clip: ['c', 0], text: ICON + says } }; g['z_' + k0] = { class_type: 'ConditioningZeroOut', inputs: { conditioning: ['t_' + k0, 0] } };
  for (let i = 1; i <= 2; i++) { const k = k0 + '_' + i; n++; g['l_' + k] = { class_type: 'EmptySD3LatentImage', inputs: { width: 768, height: 768, batch_size: 1 } }; g['s_' + k] = { class_type: 'KSampler', inputs: { model: ['m', 0], positive: ['t_' + k0, 0], negative: ['z_' + k0, 0], latent_image: ['l_' + k, 0], seed: 9100 + n * 13, steps: 8, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', denoise: 1 } }; g['d_' + k] = { class_type: 'VAEDecode', inputs: { samples: ['s_' + k, 0], vae: ['v', 0] } }; g['o_' + k] = { class_type: 'SaveImage', inputs: { images: ['d_' + k, 0], filename_prefix: 'afterwish/kits/' + k } }; } }
await fetch('/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: g }) }).then((r) => r.json());
