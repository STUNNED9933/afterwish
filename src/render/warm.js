// (1.5) Warming a model before it is first drawn. A new model's first frame used to compile its shaders and upload
// its textures to the GPU all at once, on the main thread: a freeze of a fraction of a second each time someone new
// walked into view (a dozen at a time on arriving in town). Here, as each model finishes loading, its textures go up
// one per frame and its shaders compile in the background (KHR_parallel_shader_compile, through compileAsync) before
// it is handed to the game. One model at a time, so a crowd arriving never piles the work into one frame.

const nextFrame = () => new Promise((r) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => r()) : setTimeout(r, 16)));
const TEX_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'specularMap', 'bumpMap'];

/**
 * A warmer for `renderer` (a THREE.WebGLRenderer): warm(object) resolves once the object can be drawn without a hitch.
 * getScene/getCamera: the scene it will be drawn in (its lights decide the shader) and a camera.
 */
export function makeWarmer(renderer, getScene, getCamera) {
  let chain = Promise.resolve();
  const stats = { warmed: 0, ms: 0, pending: 0 };
  const warm = (obj) => {
    stats.pending++;
    const job = chain.then(async () => {
      const t0 = performance.now();
      try {
        const tex = new Set();
        obj.traverse((o) => {
          const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
          for (const m of mats) for (const k of TEX_KEYS) if (m[k] && m[k].isTexture) tex.add(m[k]);
        });
        for (const t of tex) {
          renderer.initTexture(t);
          await nextFrame();
        }
        const scene = getScene && getScene(), camera = getCamera && getCamera();
        if (renderer.compileAsync && scene && camera) await renderer.compileAsync(obj, camera, scene);
      } catch {
        /* a model that will not warm is still drawn (it costs its first frame, as before) */
      }
      stats.warmed++;
      stats.ms += performance.now() - t0;
      stats.pending--;
    });
    chain = job;
    return job;
  };
  warm.stats = stats;
  return warm;
}
