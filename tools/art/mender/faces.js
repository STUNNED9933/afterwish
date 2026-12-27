// The Mender's three faces (2.73.0): pasted into the ComfyUI page's console, it queues every picture below with Z-Image Turbo on that PC. Our own descriptions; no artist, game or character is named.
// "head" is what a head model is made from: straight on, even light, plain ground. "key" is the portrait it has to live up to.
const HEAD = 'Anime-style game character head reference, one adult woman, head and bare neck only, perfectly front view, symmetrical, looking straight at the viewer, mouth closed, large clear expressive eyes, clean soft skin, small nose, defined jaw, even studio light with no hard shadows, plain light grey background, whole head and all the hair inside the picture, sharp clean detail. ';
const KEY = 'Dark fantasy anime illustration, painterly, dramatic rim light, one adult woman, three-quarter figure in motion, face clearly lit and in focus, deep dark background in her own colour, no text. ';
const WHO = {
  whale: ['About twenty-eight. Long loose sea-teal hair with one white lock at the brow, tucked behind one ear with a carved wooden comb. Pale grey-blue eyes, heavy calm lids, a few freckles across the nose. She looks like she is listening to something far off.',
    'Long loose sea-teal hair with one white lock, pale grey-blue eyes. A harbour coat of deep blue wool with rope toggles over a white shirt, bare forearms. One hand raised to the flank of an immense whale made of blue light that swims through the air beside her, scattering drops of light.'],
  stitch: ['About thirty-four. Dark crimson hair pinned up in a twist with three long steel needles, two loose strands framing the face. Narrow amber eyes, dark lashes, a small mole under the left eye, thin dark red lips. She looks like she has seen the fault in your coat already.',
    'Dark crimson hair pinned up with long steel needles, amber eyes, a small mole under the left eye. A fitted black tailored dress coat with red thread worked along every seam, thimble rings. Red glowing threads run taut from her spread fingers across the picture.'],
  dawn: ['About twenty-six. Warm brown skin, short windswept pale gold hair with one long thin braid falling past the left ear, bright gold eyes, strong brows, a small old scar through the right brow. The beginning of a grin.',
    'Warm brown skin, short windswept pale gold hair with one long thin braid, bright gold eyes. Light white and gold armour over a white coat with a collar of feathers. Two great wings of golden light open behind her, a spear of light in her hand, diving towards the viewer.'],
};
const each = { head: 4, key: 2 }, size = { head: [1024, 1024], key: [832, 1216] };
const list = async (n, f) => { const o = (await fetch('/object_info/' + n).then((r) => r.json()))[n].input.required[f]; return o[0] === 'COMBO' ? o[1].options : o[0]; };
const pick = async (n, f, re) => (await list(n, f)).find((x) => re.test(x));
const unet = await pick('UNETLoader', 'unet_name', /z.?image.?turbo/i), clip = await pick('CLIPLoader', 'clip_name', /qwen_3_4b/i), vae = await pick('VAELoader', 'vae_name', /(^|[\\/])ae\.safetensors/i);
const g = { u: { class_type: 'UNETLoader', inputs: { unet_name: unet, weight_dtype: 'fp8_e4m3fn' } }, c: { class_type: 'CLIPLoader', inputs: { clip_name: clip, type: 'lumina2', device: 'default' } }, v: { class_type: 'VAELoader', inputs: { vae_name: vae } }, m: { class_type: 'ModelSamplingAuraFlow', inputs: { model: ['u', 0], shift: 3 } } };
let n = 0;
for (const [who, says] of Object.entries(WHO)) ['head', 'key'].forEach((kind, j) => {
  const t = `t_${who}_${kind}`; g[t] = { class_type: 'CLIPTextEncode', inputs: { clip: ['c', 0], text: (j ? KEY : HEAD) + says[j] } }; g[t + 'z'] = { class_type: 'ConditioningZeroOut', inputs: { conditioning: [t, 0] } };
  for (let i = 1; i <= each[kind]; i++) { const k = `${who}_${kind}_${i}`; n++;
    g['l_' + k] = { class_type: 'EmptySD3LatentImage', inputs: { width: size[kind][0], height: size[kind][1], batch_size: 1 } };
    g['s_' + k] = { class_type: 'KSampler', inputs: { model: ['m', 0], positive: [t, 0], negative: [t + 'z', 0], latent_image: ['l_' + k, 0], seed: 7300 + n * 17, steps: 8, cfg: 1, sampler_name: 'res_multistep', scheduler: 'simple', denoise: 1 } };
    g['d_' + k] = { class_type: 'VAEDecode', inputs: { samples: ['s_' + k, 0], vae: ['v', 0] } };
    g['o_' + k] = { class_type: 'SaveImage', inputs: { images: ['d_' + k, 0], filename_prefix: `afterwish/mender/${k}` } }; }
});
await fetch('/prompt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ prompt: g }) }).then((r) => r.json());
