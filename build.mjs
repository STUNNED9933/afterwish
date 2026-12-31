// Build script: bundles src/ into two files in dist/
//   dist/index.html  (page + styles)
//   dist/game.js     (all game code + Three.js, minified)
// Open dist/index.html in a browser to play. No server needed.
//
//   npm run build   build once
//   npm run watch   rebuild whenever a file in src/ changes
import { build, context } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, watch, existsSync, readdirSync, copyFileSync } from 'node:fs';

const watching = process.argv.includes('--watch');

/** Character models (0.35): assets/models/*.glb are served next to the game, loaded when needed. */
function copyModels() {
  if (!existsSync('assets/models')) return;
  mkdirSync('dist/models', { recursive: true });
  for (const f of readdirSync('assets/models')) if (f.endsWith('.glb') || f === 'avatars.bin' || /^armour\d\.bin$/.test(f)) copyFileSync(`assets/models/${f}`, `dist/models/${f}`);
  mkdirSync('dist/models/heads', { recursive: true }); // (2.36.0) the heroes' heads, a file each (src/render/sculpt.js)
  mkdirSync('dist/models/aw', { recursive: true }); // (2.40.0) the towns' paint
  for (const f of readdirSync('assets/models/aw')) copyFileSync(`assets/models/aw/${f}`, `dist/models/aw/${f}`);
  for (const f of readdirSync('assets/models/heads')) if (/^[fm]\d+\.bin$/.test(f)) copyFileSync(`assets/models/heads/${f}`, `dist/models/heads/${f}`);
}

/** (1.36.1) Recorded sounds and music (free recordings: tools/audio/sources.json, ASSETS.md): assets/sfx and assets/music, at sfx/ and music/. */
function copyRecorded() {
  for (const d of ['sfx', 'music']) {
    if (!existsSync(`assets/${d}`)) continue;
    mkdirSync(`dist/${d}`, { recursive: true });
    for (const f of readdirSync(`assets/${d}`)) if (f.endsWith('.mp3')) copyFileSync(`assets/${d}/${f}`, `dist/${d}/${f}`);
  }
}

/** (1.2) The instrument samples (tools/sound/samples.py): assets/sound/<inst>/<midi>.mp3 and index.json, at sound/. */
function copySound() {
  if (!existsSync('assets/sound')) return;
  mkdirSync('dist/sound', { recursive: true });
  for (const d of readdirSync('assets/sound', { withFileTypes: true })) {
    if (d.isFile()) copyFileSync(`assets/sound/${d.name}`, `dist/sound/${d.name}`);
    else { mkdirSync(`dist/sound/${d.name}`, { recursive: true }); for (const f of readdirSync(`assets/sound/${d.name}`)) copyFileSync(`assets/sound/${d.name}/${f}`, `dist/sound/${d.name}/${f}`); }
  }
}

/** (1.64) The nature kit's pictures (a CC0 pack: ASSETS.md; tools/models/nature-textures.py): assets/nature/*.webp, at nature/. */
/** (1.70) The fishing journal's paintings: assets/fish/*.webp, at fish/. */
function copyFish() {
  if (!existsSync('assets/fish')) return;
  mkdirSync('dist/fish', { recursive: true });
  for (const f of readdirSync('assets/fish')) if (f.endsWith('.webp')) copyFileSync(`assets/fish/${f}`, `dist/fish/${f}`);
}
/** (1.71.10) each class's and subclass's face, cut from its portrait, for the face stickers: assets/stickers -> stickers/ */
function copyStickers() {
  if (!existsSync('assets/stickers')) return;
  mkdirSync('dist/stickers', { recursive: true });
  for (const f of readdirSync('assets/stickers')) if (f.endsWith('.webp')) copyFileSync(`assets/stickers/${f}`, `dist/stickers/${f}`);
}
function copyNature() {
  if (!existsSync('assets/nature')) return;
  mkdirSync('dist/nature', { recursive: true });
  for (const f of readdirSync('assets/nature')) if (f.endsWith('.webp')) copyFileSync(`assets/nature/${f}`, `dist/nature/${f}`);
}

/** (1.13.5) The loading screen's paintings: assets/art/*.webp (tools/art), at art/. */
function copyArt() {
  if (!existsSync('assets/art')) return;
  mkdirSync('dist/art', { recursive: true });
  mkdirSync('dist/art/plaza', { recursive: true }); // (2.41.0) the towns' squares
  for (const f of readdirSync('assets/art/plaza')) copyFileSync(`assets/art/plaza/${f}`, `dist/art/plaza/${f}`);
  mkdirSync("dist/art/dun", { recursive: true }); for (const f of readdirSync("assets/art/dun")) copyFileSync(`assets/art/dun/${f}`, `dist/art/dun/${f}`); // (2.107.0) a floor's walls
  mkdirSync("dist/art/ui", { recursive: true }); for (const f of readdirSync("assets/art/ui")) copyFileSync(`assets/art/ui/${f}`, `dist/art/ui/${f}`); // (2.109.0) what the windows are made of
  mkdirSync('dist/art/atlas', { recursive: true }); // (2.51.0) the painted maps
  for (const f of readdirSync('assets/art/atlas')) copyFileSync(`assets/art/atlas/${f}`, `dist/art/atlas/${f}`);
  mkdirSync('dist/art/fx', { recursive: true }); // (2.74.0) each path's blow, on the creation page
  for (const f of readdirSync('assets/art/fx')) copyFileSync(`assets/art/fx/${f}`, `dist/art/fx/${f}`);
  for (const f of readdirSync('assets/art')) if (f.endsWith('.webp') || f.endsWith('.mp4') || f.endsWith('.svg')) copyFileSync(`assets/art/${f}`, `dist/art/${f}`);
}

/** (2.20.1) The trailers and their still pictures for the game's own page: assets/media/*, at media/ (src/pages/site.json `films`). */
function copyMedia() {
  if (!existsSync('assets/media')) return;
  mkdirSync('dist/media', { recursive: true });
  for (const f of readdirSync('assets/media')) if (/\.(mp4|jpg)$/.test(f)) copyFileSync(`assets/media/${f}`, `dist/media/${f}`);
}

/** (1.15) The skills' painted icons: assets/icons/*.webp (tools/art, icons.json), at icons/. */
function copySkillIcons() {
  if (!existsSync('assets/icons')) return;
  mkdirSync('dist/icons', { recursive: true });
  for (const f of readdirSync('assets/icons')) if (f.endsWith('.webp')) copyFileSync(`assets/icons/${f}`, `dist/icons/${f}`);
  // (1.71.14) the gear pictures rendered from models
  // (1.74) the subclass collections' pictures (tools/models/trovejobs.mjs)
  if (existsSync('assets/icons/trove')) {
    mkdirSync('dist/icons/trove', { recursive: true });
    for (const f of readdirSync('assets/icons/trove')) if (f.endsWith('.webp')) copyFileSync(`assets/icons/trove/${f}`, `dist/icons/trove/${f}`);
  }
  if (existsSync('assets/icons/items')) { // (2.52.0) src/ui/goods.js
    mkdirSync('dist/icons/items', { recursive: true });
    for (const f of readdirSync('assets/icons/items')) if (f.endsWith('.webp')) copyFileSync(`assets/icons/items/${f}`, `dist/icons/items/${f}`);
  }
  if (existsSync('assets/mounts')) { // (2.103.0) src/ui/mounts.js
    mkdirSync('dist/mounts', { recursive: true });
    for (const f of readdirSync('assets/mounts')) if (f.endsWith('.webp')) copyFileSync(`assets/mounts/${f}`, `dist/mounts/${f}`);
  }
  if (existsSync('assets/icons/gear')) {
    mkdirSync('dist/icons/gear', { recursive: true });
    for (const f of readdirSync('assets/icons/gear')) if (f.endsWith('.webp')) copyFileSync(`assets/icons/gear/${f}`, `dist/icons/gear/${f}`);
  }
}

/** (1.16.3) The effects' painted textures: assets/fx/*.webp (tools/art, fx.json), at fx/. */
function copyFx() {
  if (!existsSync('assets/fx')) return;
  mkdirSync('dist/fx', { recursive: true });
  for (const f of readdirSync('assets/fx')) if (f.endsWith('.webp')) copyFileSync(`assets/fx/${f}`, `dist/fx/${f}`);
}

/** (1.7) Faces for the talk panel: assets/portraits/*.webp (rendered from each person's model), at portraits/. */
function copyPortraits() {
  if (!existsSync('assets/portraits')) return;
  mkdirSync('dist/portraits', { recursive: true });
  for (const f of readdirSync('assets/portraits')) if (f.endsWith('.webp')) copyFileSync(`assets/portraits/${f}`, `dist/portraits/${f}`);
  // (1.32) the classes and subclasses, painted: portraits/class/<id>.webp (the title screen, the subclass choice)
  if (existsSync('assets/portraits/class')) {
    mkdirSync('dist/portraits/class', { recursive: true });
    for (const f of readdirSync('assets/portraits/class')) if (f.endsWith('.webp')) copyFileSync(`assets/portraits/class/${f}`, `dist/portraits/class/${f}`);
    // (1.35) and at full size, for the opening page's centrepiece
    if (existsSync('assets/portraits/class/large')) {
      mkdirSync('dist/portraits/class/large', { recursive: true });
      for (const f of readdirSync('assets/portraits/class/large')) if (f.endsWith('.webp')) copyFileSync(`assets/portraits/class/large/${f}`, `dist/portraits/class/large/${f}`);
    }
  }
}

/** (0.99) The game's people, out loud: assets/voice/*.mp3, served at voice/ (tools/voice/make.py). */
function copyVoice() {
  if (!existsSync('assets/voice')) return;
  mkdirSync('dist/voice', { recursive: true });
  for (const f of readdirSync('assets/voice')) if (f.endsWith('.mp3')) copyFileSync(`assets/voice/${f}`, `dist/voice/${f}`);
}
/** The game's icon (0.61.6): assets/icon/* sit next to index.html (tab icon, home screen, link previews). */
function copyIcons() {
  if (!existsSync('assets/icon')) return;
  for (const f of readdirSync('assets/icon')) copyFileSync(`assets/icon/${f}`, `dist/${f}`);
  writeFileSync('dist/manifest.webmanifest', JSON.stringify({
    name: 'Afterwish', short_name: 'Afterwish', start_url: './', display: 'standalone', background_color: '#06080f', theme_color: '#10142a',
    icons: [
      { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
    ],
  }, null, 2));
}

/**
 * (2.18.0) The Rules and Privacy pages (src/pages): plain pages next to the game, for a server open to everyone. The
 * studio's public contact address comes from src/pages/site.json; while it is empty the pages point to Send feedback.
 */
function writePages() {
  if (!existsSync('src/pages/site.json')) return;
  const site = JSON.parse(readFileSync('src/pages/site.json', 'utf8'));
  const css = readFileSync('src/pages/page.css', 'utf8');
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const mail = /^[^@\s<>"]+@[^@\s<>"]+\.[a-z]{2,}$/i.test(site.contact || '') ? esc(site.contact) : '';
  const how = mail ? `Write to <a href="mailto:${mail}">${mail}</a>.` : 'Use <b>Send feedback</b> in the game (top left while you play online),.';
  mkdirSync('dist', { recursive: true });
  for (const f of ['rules.html', 'privacy.html']) {
    writeFileSync(`dist/${f}`, readFileSync(`src/pages/${f}`, 'utf8').replace('/*__PAGE_CSS__*/', () => css).replaceAll('__STUDIO__', esc(site.studio || 'STUNNED Games')).replace('__CONTACT_APPEAL__', how).replace('__CONTACT_PRIVACY__', how));
  }
}

function writeHtml() {
  const css = readFileSync('src/style.css', 'utf8');
  const version = JSON.parse(readFileSync('package.json', 'utf8')).version; // the title screen always shows the real version
  // (0.57.3) game.js gets a tag unique to this build, so a browser can never pair a new page with an
  // old cached script (that broke the title screen once: the old script looked for a button the new
  // page no longer has). The styles are inside the page itself, so they always match it.
  const tag = `${version}-${Date.now().toString(36)}`;
  const html = readFileSync('src/index.html', 'utf8').replace('/*__CSS__*/', () => css).replace('__VERSION__', version).replace('<script src="game.js"></script>', `<script src="game.js?v=${tag}"></script>`);
  mkdirSync('dist', { recursive: true });
  writeFileSync('dist/index.html', html);
  // (0.57.8) What the newest page is, for a page to check past every cache (main.js checkNewest).
  // (1.54) and which version of the game's own language its page speaks (src/net/sync.js NET_VERSION), so a page waiting
  // for an update can tell when the website and the server world agree
  const simV = (readFileSync('src/sim/version.js', 'utf8').match(/SIM_VERSION = '([0-9a-f]+)'/) || [])[1] || '';
  const netN = (readFileSync('src/net/sync.js', 'utf8').match(/NET_VERSION = `(\d+):/) || [])[1] || '';
  writeFileSync('dist/version.json', JSON.stringify({ version, tag, net: `${netN}:${simV}` }) + '\n');
  // (2.14.17) What's new: the newest releases' notes, for the game's own page.
  // (2.30.2) Ko Ko: "the what's new page is only for players to know new content, not an full semi-technical update".
  // It was README.md's sections whole. Now it is src/whatsnew.json: a few plain lines for a release players will
  // notice, written by hand (test/whatsnew.test.mjs keeps them short and plain). README.md stays the full log.
  {
    const notes = JSON.parse(readFileSync('src/whatsnew.json', 'utf8')).slice(0, 24).map((n) => ({ title: n.title, version: n.version, items: n.items }));
    writeFileSync('dist/notes.json', JSON.stringify(notes) + '\n');
  }
  // (0.99.11) Lacuna's test land: a page of its own (lacuna.html), apart from the game
  writeFileSync('dist/lacuna.html', readFileSync('src/lacuna/index.html', 'utf8').replace('__VERSION__', version).replace('<script src="lacuna.js"></script>', `<script src="lacuna.js?v=${tag}"></script>`));
}

/**
 * (2.69.0) three.js never waits for a shader in the middle of play. As it comes, the first draw with a program not yet compiled stops the whole page until it is
 * (a tenth of a second to more than a second each, worst on the first visit after an update). With `renderer.awAsync` a mesh whose program is not ready is left out
 * of the picture until it is, a few frames later. Two lines of its own file, changed as it is bundled; the build stops if a new three.js has moved them.
 */
const threeAsync = {
  name: 'three-async',
  setup(b) {
    b.onLoad({ filter: /three[\\/]build[\\/]three\.module\.js$/ }, (a) => {
      let s = readFileSync(a.path, 'utf8');
      const swap = (from, to) => { if (s.split(from).length !== 2) throw new Error('three.js has changed: ' + from); s = s.replace(from, () => to); };
      swap('const program = setProgram( camera, scene, geometry, material, object );', 'const program = setProgram( camera, scene, geometry, material, object ); if ( program === null ) return;');
      swap('const p_uniforms = program.getUniforms(),', 'if ( _this.awAsync === true && scene.isScene === true && program.isReady() === false ) { _this.awLate = ( _this.awLate || 0 ) + 1; return null; }\n const p_uniforms = program.getUniforms(),');
      // and a copy of a thing never turns the pictures it carries into files: a copied material's notes (userData) went through JSON, and a picture among them was written out
      // as a PNG on the spot, tens of milliseconds, each time a skill left an afterimage. What is plain is copied, what is a thing of its own is shared.
      const json = 'JSON.parse( JSON.stringify( source.userData ) )';
      if (s.split(json).length !== 4) throw new Error('three.js has changed: userData');
      s = s.split(json).join('awNotes( source.userData )') + `
function awNotes( u ) {
  const out = Array.isArray( u ) ? [] : {};
  for ( const k in u ) { const v = u[ k ]; if ( typeof v === 'function' || v === undefined ) continue; out[ k ] = v !== null && typeof v === 'object' && ( Array.isArray( v ) || Object.getPrototypeOf( v ) === Object.prototype ) ? awNotes( v ) : v; }
  return out;
}`;
      return { contents: s, loader: 'js' };
    });
  },
};

const options = {
  plugins: [threeAsync],
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2020',
  outfile: 'dist/game.js',
  legalComments: 'eof',
  sourcemap: 'external', sourcesContent: false, // (2.110.2) dist/game.js.map: no page points to it, tools/oops.mjs reads it to find the line a report means
  // Where the Weekly Echo server lives (set by the Pages workflow from the TRIAL_API_URL variable).
  define: { __MENDER__: process.env.AW_MENDER === '1' ? 'true' : 'false', __TRIAL_API__: JSON.stringify(process.env.TRIAL_API_URL || ''), __VERSION__: JSON.stringify(JSON.parse(readFileSync('package.json', 'utf8')).version), __GAME_SERVER__: JSON.stringify(process.env.GAME_SERVER_URL || '') },
  logLevel: 'info',
};

writeHtml();
copyModels();
copyIcons();
copyVoice();
copyPortraits();
writePages(); // (2.18.0)
// (2.20.0) the game's own page, the studio's page and the wiki, written from the game's data (tools/site.mjs)
{ const { writeSite } = await import('./tools/site.mjs'); const r = writeSite({ version: JSON.parse(readFileSync('package.json', 'utf8')).version }); console.log(`site: ${r.pages} pages`); }
copyArt();
copyMedia(); // (2.20.1)
copyNature();
copyFish();
copyStickers();
copySkillIcons();
copyFx();
copyRecorded();
copySound();
if (watching) {
  const ctx = await context(options);
  await ctx.watch();
  watch('src', { recursive: false }, (event, file) => {
    if (file && (file.endsWith('.html') || file.endsWith('.css'))) writeHtml();
  });
  console.log('Watching src/ for changes. Refresh the browser after each rebuild.');
} else {
  await build(options);
  await build({ ...options, entryPoints: ['src/lacuna/main.js'], outfile: 'dist/lacuna.js' }); // (0.99.11) Lacuna's test land
}
