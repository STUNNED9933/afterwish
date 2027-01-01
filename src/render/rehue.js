// (2.17.0) A body's clothes in another colour. Ko Ko, 22 December 2026: "many models are missing. esp for the extra
// towns. i wonder if you can make these models without tripo or recycle unused models". Fifty-one people had no model
// (they stood as hand-built figures); each now wears a body the game already has (the towns' people, the villagers,
// and thirteen retired ones back from assets/models/archive). So that a body met twice is not the same person twice,
// its cloth takes a new hue: every clearly coloured texel turns by `hue` (a share of the colour wheel), except the
// warm band (red round to amber) where skin, hair and leather sit, which keeps its own. No new textures and no masks: a few lines in the
// material's fragment shader, one compiled program for every body dressed this way.
/** lift: how much lighter what is turned becomes (2.77.5: steel blue to white). */
export function reHue(material, hue = 0, sat = 1, lift = 1) {
  if (!hue && sat === 1) return material;
  if (material.userData.reHue) return material;
  material.userData.reHue = true;
  const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uReHue = { value: hue };
    sh.uniforms.uReSat = { value: sat }; sh.uniforms.uReLift = { value: lift };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uReHue;\nuniform float uReSat;\nuniform float uReLift;')
      .replace('#include <map_fragment>', `#include <map_fragment>
  {
    vec3 c = diffuseColor.rgb;
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn;
    float h = 0.0;
    if (d > 0.0001) {
      if (mx == c.r) h = mod((c.g - c.b) / d, 6.0); else if (mx == c.g) h = (c.b - c.r) / d + 2.0; else h = (c.r - c.g) / d + 4.0;
      h /= 6.0;
    }
    float s = mx > 0.0001 ? d / mx : 0.0;
    // skin, hair and leather keep their colour: the warm band, from red (350 degrees) round to amber (about 50)
    float hw = h < 0.5 ? h : h - 1.0;
    float keep = smoothstep(-0.06, -0.035, hw) * (1.0 - smoothstep(0.115, 0.15, hw));
    float k = (1.0 - keep) * smoothstep(0.1, 0.24, s);
    float h2 = fract(h + uReHue * k), s2 = clamp(s * mix(1.0, uReSat, k), 0.0, 1.0);
    vec3 p = abs(fract(vec3(h2) + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
    diffuseColor.rgb = min(0.96, mx * mix(1.0, uReLift, k)) * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), s2);
  }`);
  };
  material.customProgramCacheKey = () => prevKey + '|aw-rehue';
  return material;
}

/** (2.114.0) Only the strong reds (a keep's crimson cloth) in another colour: skin, hair and leather are paler or browner than that, and stay. */
export function reCloth(material, hue = 0.6) {
  if (material.userData.cloth) return material; material.userData.cloth = true; const prev = material.onBeforeCompile, prevKey = material.customProgramCacheKey ? material.customProgramCacheKey() : '';
  material.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r); sh.uniforms.uCloth = { value: hue };
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCloth;').replace('#include <map_fragment>', `#include <map_fragment>
  {
    vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), d = mx - mn, s = mx > 0.0001 ? d / mx : 0.0, h = d > 0.0001 && mx == c.r ? (c.g - c.b) / d / 6.0 : 1.0;
    float k = smoothstep(0.66, 0.8, s) * (h > 0.0 ? 1.0 - smoothstep(0.014, 0.034, h) : 1.0 - smoothstep(0.07, 0.1, -h)); vec3 p = abs(fract(vec3(uCloth) + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
    diffuseColor.rgb = mix(c, mx * 0.95 * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), s * 0.74), k);
  }`);
  };
  material.customProgramCacheKey = () => prevKey + '|aw-cloth'; return material;
}
