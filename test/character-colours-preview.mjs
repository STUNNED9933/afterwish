// Scratch visual check of the existing Warrior mask and colour shader; no game saves are touched.
import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const root = path.resolve('.'), out = path.resolve(process.argv[2] || 'colour-preview');
fs.mkdirSync(out, { recursive: true });
const html = `<!doctype html><html><head><style>html,body { margin:0; background:#202832 } canvas { display:block }</style>
<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/":"/node_modules/three/"}}</script></head><body>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js';
import { colourHeroMaterial } from '/src/render/character-colours.js';
const renderer = new THREE.WebGLRenderer({antialias:true, preserveDrawingBuffer:true});
renderer.setSize(640,720); renderer.setPixelRatio(1); renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.1;
document.body.appendChild(renderer.domElement);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x273443);
scene.add(new THREE.HemisphereLight(0xffffff,0x5a5e70,2));
const light=new THREE.DirectionalLight(0xffffff,2.5); light.position.set(2,4,5); scene.add(light);
const loader=new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const gltf=await loader.loadAsync('/assets/models/warrior_p.glb');
const mask=await new THREE.TextureLoader().loadAsync('/assets/models/warrior_mask.png');
mask.flipY=false; mask.colorSpace=THREE.NoColorSpace; mask.magFilter=THREE.NearestFilter; mask.minFilter=THREE.NearestFilter; mask.generateMipmaps=false;
const changes=[]; gltf.scene.traverse(o=>{ if(o.isMesh && o.material && o.material.map) { o.material=o.material.clone(); const update=colourHeroMaterial(o.material,mask,null); if(update) changes.push(update); } });
gltf.scene.rotation.y=-Math.PI/2; scene.add(gltf.scene);
const mixer=new THREE.AnimationMixer(gltf.scene), clip=gltf.animations.find(a=>a.name==='idl_Idle_Loop');
if(clip){mixer.clipAction(clip).play();mixer.setTime(0.8);}
gltf.scene.updateMatrixWorld(true);
const box=new THREE.Box3().setFromObject(gltf.scene), center=box.getCenter(new THREE.Vector3()), size=box.getSize(new THREE.Vector3());
const camera=new THREE.PerspectiveCamera(30,640/720,0.01,1000); camera.position.set(center.x,center.y,center.z+Math.max(size.y,1)*2.8); camera.lookAt(center);
window.colourDemo={set(c){for(const change of changes) change(c);renderer.render(scene,camera);}, count:changes.length};
window.colourDemo.set(null);
</script></body></html>`;
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 720 } }), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('http://g.local/**', async r => {
    const pathname = decodeURIComponent(new URL(r.request().url()).pathname);
    if (pathname === '/preview') return r.fulfill({ status: 200, contentType: 'text/html', body: html });
    const f = path.resolve(root, pathname.replace(/^\/+/, ''));
    if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ path: f });
  });
  await page.goto('http://g.local/preview');
  await page.waitForFunction(() => window.colourDemo, null, { timeout: 90000 });
  assert.ok(await page.evaluate(() => colourDemo.count > 0), 'at least one textured material was recoloured');
  for (const [name, colours] of [['original', null], ['light', {hair:5,skin:1,outfit:1}], ['warm', {hair:6,skin:4,outfit:3}], ['dark', {hair:1,skin:5,outfit:6}]]) {
    await page.evaluate(c => colourDemo.set(c), colours); await page.screenshot({ path: path.join(out, `${name}.png`) });
  }
  assert.deepEqual(errors, []);
  console.log('Warrior mask preview captured');
} finally { await browser.close(); }
