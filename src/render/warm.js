// (1.5) Warming a model before it is first drawn. A new model's first frame used to compile its shaders and upload
// its textures to the GPU all at once, on the main thread: a freeze of a fraction of a second each time someone new
// walked into view (a dozen at a time on arriving in town). Here, as each model finishes loading, its textures go up
// one per frame and its shaders compile in the background (KHR_parallel_shader_compile, through compileAsync) before
// it is handed to the game. One model at a time, so a crowd arriving never piles the work into one frame.

/**
 * (1.10.3) three.js's compileAsync, guarded: its own version polls every material's program and throws (outside any
 * promise, so nothing can catch it) when a material's program is gone before it is ready: a material disposed or
 * swapped while its shaders were compiling (a map changing under it). The playtest caught that on a few maps. Same
 * work, same result; a material with no program now simply counts as done.
 */
/**
 * (1.70.2) `drawInto`: the render target the game really draws the scene into (undefined: leave whatever is bound).
 * three.js makes a DIFFERENT program for a material drawn into a render target than for one drawn straight to the
 * canvas (the output colour space and the tone mapping are part of the program). On High the scene is drawn into the
 * post-processing target, and every model warmed here was compiled for the canvas: a program nothing ever used,
 * while the one that was needed compiled in the frame the model first appeared. Measured: a first drop on a new map
 * left two programs for one material, 'srgb' (warmed, unused) and 'srgb-linear' (compiled in the fight).
 */
export function compileSafe(renderer, scene, camera, target = null, drawInto = undefined, most = 8000) {
  if (!renderer || typeof renderer.compile !== 'function') return Promise.resolve();
  let materials, prev = null, swapped = false;
  try {
    if (drawInto !== undefined && typeof renderer.getRenderTarget === 'function') {
      prev = renderer.getRenderTarget();
      if (prev !== drawInto) { renderer.setRenderTarget(drawInto); swapped = true; }
    }
    materials = renderer.compile(scene, camera, target);
  } catch {
    materials = null;
  }
  if (swapped) { try { renderer.setRenderTarget(prev); } catch { /* a lost context */ } }
  if (!materials) return Promise.resolve();
  if (!materials || typeof materials.forEach !== 'function' || !renderer.properties) return Promise.resolve();
  return new Promise((resolve) => {
    const started = performance.now();
    const check = () => {
      try {
        materials.forEach((m) => {
          const prog = renderer.properties.get(m).currentProgram;
          if (!prog || typeof prog.isReady !== 'function' || prog.isReady()) materials.delete(m);
        });
      } catch {
        materials.clear();
      }
      if (materials.size === 0 || performance.now() - started > most || renderer.getContext().isContextLost()) return resolve();
      setTimeout(check, 10);
    };
    check();
  });
}

/**
 * (2.51.3) An effect's own shader is numbered by three.js for as long as some material still uses it. Effects make a material and throw it away, so the number went with
 * it, and the next cast of the same skill was a new number, a new program, a new wait. The first material of each shader is now never let go (a few dozen, small).
 */
export function keepFirstShaders(THREE) {
  const seen = new Set();
  THREE.ShaderMaterial.prototype.onBeforeCompile = function keepFirst() {
    const k = `${this.vertexShader}\n//--\n${this.fragmentShader}`;
    if (seen.has(k)) return;
    seen.add(k);
    this.dispose = () => {};
  };
  return seen;
}

const nextFrame = () => new Promise((r) => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => r()) : setTimeout(r, 16)));
const TEX_KEYS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap', 'alphaMap', 'specularMap', 'bumpMap'];

/**
 * A warmer for `renderer` (a THREE.WebGLRenderer): warm(object) resolves once the object can be drawn without a hitch.
 * getScene/getCamera: the scene it will be drawn in (its lights decide the shader) and a camera.
 */
export function makeWarmer(renderer, getScene, getCamera, getDrawInto = null) {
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
        if (scene && camera) await compileSafe(renderer, obj, camera, scene, getDrawInto ? getDrawInto() : undefined); // (1.10.3) guarded; (1.70.2) for the target the scene is drawn into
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
