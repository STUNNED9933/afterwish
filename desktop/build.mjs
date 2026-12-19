// (2.6.8) Package the Afterwish desktop app for Windows x64. Run after the web build (npm run build).
// Works on Windows, Linux or macOS: away from Windows it downloads Electron's Windows runtime (the version in
// package.json) and stamps the icon and names into it with resedit.
//
//   out/desktop/Afterwish/              the app as Steam installs it (Afterwish.exe and its files)
//   out/desktop/Afterwish-<version>-Windows.zip   the same, zipped (to try it, or to hand to SteamPipe)
//
// The game's files go in resources/app/game (served as afterwish://local/); main.cjs is the window around them.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const require = createRequire(import.meta.url);
const web = path.join(root, 'dist');
const out = path.join(root, 'out', 'desktop');
const target = path.join(out, 'Afterwish');
const appDir = path.join(target, 'resources', 'app');
const game = path.join(appDir, 'game');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const electronVersion = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8')).devDependencies.electron;
for (const f of ['index.html', 'game.js', 'models/avatars.bin', 'icon-192.png']) fs.accessSync(path.join(web, f));

/** Electron's Windows x64 runtime folder: this machine's own on Windows, else downloaded once into out/. */
async function windowsRuntime() {
  if (process.platform === 'win32' && process.arch === 'x64') return path.dirname(require('electron'));
  const dir = path.join(out, `.electron-${electronVersion}-win32-x64`);
  if (fs.existsSync(path.join(dir, 'electron.exe'))) return dir;
  const { downloadArtifact } = require('@electron/get');
  const zip = await downloadArtifact({ version: electronVersion, artifactName: 'electron', platform: 'win32', arch: 'x64' });
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('unzip', ['-q', '-o', zip, '-d', dir]);
  return dir;
}

/** The app folder alone (main.cjs, package.json, the game): what any Electron runs, Windows' or this machine's. */
export function stageApp(dest) {
  fs.rmSync(dest, { recursive: true, force: true });
  const g = path.join(dest, 'game');
  fs.mkdirSync(g, { recursive: true });
  fs.writeFileSync(path.join(dest, 'package.json'), JSON.stringify({ name: 'afterwish', productName: 'Afterwish', version, main: 'main.cjs' }));
  fs.copyFileSync(path.join(here, 'main.cjs'), path.join(dest, 'main.cjs'));
  for (const f of fs.readdirSync(web)) {
    if (f === 'sw.js' || f === 'CNAME' || f.endsWith('.map')) continue; // no service worker: the files are on disk
    fs.cpSync(path.join(web, f), path.join(g, f), { recursive: true });
  }
  // web fonts load from the web; offline they fall back to the system's (the game sets its own fallbacks)
  return dest;
}

async function build() {
  const runtime = await windowsRuntime();
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  for (const f of fs.readdirSync(runtime)) {
    if (f === 'electron.exe' || f === 'resources') continue;
    fs.cpSync(path.join(runtime, f), path.join(target, f), { recursive: true });
  }
  const pe = NtExecutable.from(fs.readFileSync(path.join(runtime, 'electron.exe')), { ignoreCert: true });
  const resources = NtExecutableResource.from(pe);
  const icons = [32, 192].map((n) => new Data.RawIconItem(fs.readFileSync(path.join(web, n === 32 ? 'favicon-32.png' : 'icon-192.png')), n, n, 32));
  for (const group of Resource.IconGroupEntry.fromEntries(resources.entries)) Resource.IconGroupEntry.replaceIconsForResource(resources.entries, group.id, group.lang, icons);
  for (const info of Resource.VersionInfo.fromEntries(resources.entries)) {
    for (const lang of info.getAllLanguagesForStringValues()) info.setStringValues(lang, { ProductName: 'Afterwish', CompanyName: 'STUNNED Games', FileDescription: 'Afterwish', InternalName: 'Afterwish', OriginalFilename: 'Afterwish.exe' });
    info.setFileVersion(version + '.0');
    info.setProductVersion(version + '.0');
    info.outputToResourceEntries(resources.entries);
  }
  resources.outputResource(pe);
  fs.writeFileSync(path.join(target, 'Afterwish.exe'), new Uint8Array(pe.generate()));
  fs.mkdirSync(path.join(target, 'resources'), { recursive: true });
  stageApp(appDir);
  for (const name of ['ASSETS.md', 'LICENSE']) if (fs.existsSync(path.join(root, name))) fs.copyFileSync(path.join(root, name), path.join(target, 'game-' + name));
  const zip = path.join(out, `Afterwish-${version}-Windows.zip`);
  fs.rmSync(zip, { force: true });
  try { execFileSync(process.platform === 'win32' ? 'tar' : 'zip', process.platform === 'win32' ? ['-a', '-c', '-f', zip, '-C', out, 'Afterwish'] : ['-q', '-r', zip, 'Afterwish'], { cwd: out }); } catch { /* no zip tool: the folder is enough */ }
  console.log('Built', path.join(target, 'Afterwish.exe'), version, fs.existsSync(zip) ? '\nZipped ' + zip : '');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
