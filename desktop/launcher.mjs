// The Steam depot contains one native launcher. Build from source without
// downloading Electron, the game bundle, or the Steamworks SDK.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

if (process.platform !== 'win32') throw Error('Build the Windows launcher on Windows x64.');
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'out','desktop');
const exe=path.join(out,'Launcher','Afterwish.exe');
const icon=path.join(out,'Launcher.ico');
fs.mkdirSync(path.dirname(exe),{recursive:true});

// ICO directory entries reference the game's existing PNG icons.
const icons=[32,192].map(size=>fs.readFileSync(path.join(root,'assets','icon',size===32?'favicon-32.png':'icon-192.png')));
const header=Buffer.alloc(6+16*icons.length);
header.writeUInt16LE(1,2);
header.writeUInt16LE(icons.length,4);
let offset=header.length;
for (const [i,png] of icons.entries()) {
  const entry=6+i*16;
  header[entry]=png.readUInt32BE(16);
  header[entry+1]=png.readUInt32BE(20);
  header.writeUInt16LE(1,entry+4);
  header.writeUInt16LE(32,entry+6);
  header.writeUInt32LE(png.length,entry+8);
  header.writeUInt32LE(offset,entry+12);
  offset+=png.length;
}
fs.writeFileSync(icon,Buffer.concat([header,...icons]));

const compiler=path.join(process.env.SystemRoot,'Microsoft.NET','Framework64','v4.0.30319','csc.exe');
execFileSync(compiler,['/nologo','/optimize+','/target:winexe','/platform:x64','/win32icon:'+icon,
  '/out:'+exe,'/reference:System.Windows.Forms.dll',path.join(root,'desktop','Launcher.cs')],{stdio:'inherit',windowsHide:true});
try {
  execFileSync(exe,['--check'],{windowsHide:true});
  console.log('Found Chrome or Edge.');
} catch (err) {
  if (err.status!==2) throw err;
  console.warn('No Chrome or Edge detected. The launcher will use the default browser.');
}
console.log('Windows launcher built:',exe,fs.statSync(exe).size,'bytes');
