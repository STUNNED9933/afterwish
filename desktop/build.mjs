// Run after the web build. Stage only game files and the Electron runtime.
import fs from 'node:fs';
import path from 'node:path';
import electron from 'electron';
import { NtExecutable, NtExecutableResource, Resource, Data } from 'resedit';
import { fileURLToPath } from 'node:url';

if (process.platform!=='win32'||process.arch!=='x64') throw Error('Build on Windows x64');
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.dirname(here);
const web=path.join(root,'dist');
const runtime=path.dirname(electron);
const out=path.join(root,'out','desktop');
const target=path.join(out,'Afterwish');
const app=path.join(target,'resources','app');
const game=path.join(app,'game');
const version=JSON.parse(fs.readFileSync(path.join(web,'version.json'))).version;
for (const f of ['index.html','game.js','models/avatars.bin','icon-192.png'])
  fs.accessSync(path.join(web,f));
fs.mkdirSync(game,{recursive:true});
for (const f of fs.readdirSync(runtime)) {
  if (f==='electron.exe'||f==='resources') continue;
  fs.cpSync(path.join(runtime,f),path.join(target,f),{recursive:true});
}
const pe=NtExecutable.from(fs.readFileSync(electron),{ignoreCert:true});
const resources=NtExecutableResource.from(pe);
const icons=[32,192].map(n=>new Data.RawIconItem(fs.readFileSync(path.join(web,n===32?'favicon-32.png':'icon-192.png')),n,n,32));
for (const group of Resource.IconGroupEntry.fromEntries(resources.entries))
  Resource.IconGroupEntry.replaceIconsForResource(resources.entries,group.id,group.lang,icons);
for (const info of Resource.VersionInfo.fromEntries(resources.entries)) {
  for (const lang of info.getAllLanguagesForStringValues()) info.setStringValues(lang,{
    ProductName:'Afterwish',CompanyName:'STUNNED Games',FileDescription:'Afterwish',
    InternalName:'Afterwish',OriginalFilename:'Afterwish.exe'
  });
  info.setFileVersion(version+'.0');
  info.setProductVersion(version+'.0');
  info.outputToResourceEntries(resources.entries);
}
resources.outputResource(pe);
fs.writeFileSync(path.join(target,'Afterwish.exe'),new Uint8Array(pe.generate()));
fs.writeFileSync(path.join(app,'package.json'),JSON.stringify({name:'afterwish',productName:'Afterwish',version,main:'main.cjs'}));
fs.copyFileSync(path.join(here,'main.cjs'),path.join(app,'main.cjs'));
for (const name of ['ASSETS.md','LICENSE']) {
  if (fs.existsSync(path.join(root,name))) fs.copyFileSync(path.join(root,name),path.join(target,'game-'+name));
}
for (const f of fs.readdirSync(web)) {
  if (!/^(art|fish|fx|icons|models|music|nature|portraits|sfx|sound|stickers|game\.js|version\.json|icon-192\.png|icon-512\.png|favicon-32\.png|favicon\.svg|manifest\.webmanifest|apple-touch-icon\.png|share\.jpg)$/.test(f)) continue;
  fs.cpSync(path.join(web,f),path.join(game,f),{recursive:true});
}
const html=fs.readFileSync(path.join(web,'index.html'),'utf8');
if (!html.includes('id="login-box"')) throw Error('Title layout changed');
fs.writeFileSync(path.join(game,'index.html'),html.replace(/<link [^>]*https:\/\/fonts\.[^>]+>/g,'').replace('</body>',`
<style>
#title #login-box > :not(#desktop-menu) { display:none !important }
#desktop-menu { display:grid; gap:12px; text-align:center }
#desktop-menu p { font-size:15px; line-height:1.4; margin:0; color:#c8d1df }
#desktop-menu small { font-size:13px; color:#acb6c8 }
@media (max-height:800px), (max-width:1160px) {
  #title #login-box { padding:16px 24px; margin-top:18vh }
  #desktop-menu { gap:8px }
  #desktop-menu p { font-size:14px }
  #desktop-menu h2 { font-size:30px }
}
@media (max-height:660px) {
  #title #login-box { margin-top:14vh; padding:12px 20px }
  #desktop-menu { gap:6px }
  #desktop-menu small, #desktop-menu p:last-of-type { display:none }
}
</style>
<script src="desktop.js"></script></body>`));
fs.copyFileSync(path.join(here,'title.js'),path.join(game,'desktop.js'));
console.log('Built',path.join(target,'Afterwish.exe'),version);
