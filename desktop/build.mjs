// Keep old desktop shortcuts working. Both paths now launch the same
// online game. No local simulation or separate Electron profile is opened.
import './launcher.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const out=fileURLToPath(new URL('../out/desktop/',import.meta.url));
const target=path.join(out,'Afterwish');
fs.mkdirSync(target,{recursive:true});
fs.copyFileSync(path.join(out,'Launcher','Afterwish.exe'),path.join(target,'Afterwish.exe'));
