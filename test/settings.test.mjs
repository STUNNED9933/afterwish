// (2.18.2) game-server/deploy/apply-settings.sh: the owner's settings from the repository into the server's env file.
// Run with: node test/settings.test.mjs (needs bash; skipped on Windows).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
if (process.platform === 'win32') { console.log('settings: skipped on Windows'); process.exit(0); }
let pass = 0, failed = 0;
const check = (name, ok, info = '') => { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + String(info).slice(0, 400) : '')); } };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-set-'));
const S = path.join(T, 'settings'), E = path.join(T, 'env');
const START = 'AFTERWISH_PASSCODE=keepme\nGOOGLE_CLIENT_ID=abc.apps.googleusercontent.com\nDISCORD_CLIENT_SECRET=never-touched\n';
const run = (settings, env = START) => { fs.writeFileSync(S, settings); if (env != null) fs.writeFileSync(E, env); const r = spawnSync('bash', [path.resolve('game-server/deploy/apply-settings.sh')], { encoding: 'utf8', env: { ...process.env, AFTERWISH_SETTINGS_FILE: S, AFTERWISH_ENV_FILE: E } }); return { ...r, env: fs.readFileSync(E, 'utf8') }; };

let r = run(fs.readFileSync('game-server/deploy/server-settings.env', 'utf8'));
// (2.18.3) it ships with the owner's account id (given by Ko Ko on 22 December 2026); (2.18.4) and open to everyone
// (Ko Ko, the same day: "you can open it if you think its ready"). Whatever it holds, only the allowed names are
// written and the passcode and secrets in the server's own file are never touched.
check('the file as it ships writes only its own settings: the owner, and public or not', r.status === 0 && r.env.startsWith(START) && /^AFTERWISH_ADMINS=[A-Za-z0-9_-]{12}$/m.test(r.env) && r.env.slice(START.length).split('\n').filter(Boolean).every((l) => /^(AFTERWISH_PUBLIC=1|AFTERWISH_ADMINS=[A-Za-z0-9_,-]+|MAX_PLAYERS=\d+)$/.test(l)), r.stdout + r.env);
check('and nothing secret is in it', !/PASSCODE|SECRET|TOKEN|KEY=/.test(fs.readFileSync('game-server/deploy/server-settings.env', 'utf8').split('\n').filter((l) => !l.startsWith('#')).join('\n')));
r = run('AFTERWISH_PUBLIC=1\nAFTERWISH_ADMINS=acct_1a2b3c\nMAX_PLAYERS=40\n');
check('public, the owner and the limit are written', r.status === 0 && /^AFTERWISH_PUBLIC=1$/m.test(r.env) && /^AFTERWISH_ADMINS=acct_1a2b3c$/m.test(r.env) && /^MAX_PLAYERS=40$/m.test(r.env), r.env);
check('everything else in the env file is as it was', r.env.startsWith(START));
check('it says what it changed', /AFTERWISH_PUBLIC is now 1/.test(r.stdout) && /MAX_PLAYERS is now 40/.test(r.stdout));
const once = r.env;
r = run('AFTERWISH_PUBLIC=1\nAFTERWISH_ADMINS=acct_1a2b3c\nMAX_PLAYERS=40\n', null);
check('applied again: no change, nothing said, no doubled lines', r.env === once && r.stdout === '');
r = run('AFTERWISH_PUBLIC=0\nAFTERWISH_ADMINS=\nMAX_PLAYERS=\n', null);
check('0 closes it again; an empty value leaves the server\'s own', !/AFTERWISH_PUBLIC/.test(r.env) && /^AFTERWISH_ADMINS=acct_1a2b3c$/m.test(r.env) && /^MAX_PLAYERS=40$/m.test(r.env), r.env);
r = run('AFTERWISH_PUBLIC=yes\nAFTERWISH_ADMINS=a b; rm -rf /\nMAX_PLAYERS=9999\n');
check('values of the wrong shape are skipped, said, and the update goes on', r.status === 0 && r.env === START && (r.stdout.match(/Setting skipped/g) || []).length === 3, r.stdout + r.env);
r = run('AFTERWISH_PASSCODE=hacked\nDISCORD_CLIENT_SECRET=x\nAFTERWISH_PUBLIC=1\n');
check('no other name is ever written from the repository (not the passcode, not a secret)', /^AFTERWISH_PASSCODE=keepme$/m.test(r.env) && /^DISCORD_CLIENT_SECRET=never-touched$/m.test(r.env) && /^AFTERWISH_PUBLIC=1$/m.test(r.env), r.env);
r = run('AFTERWISH_PUBLIC=1\r\nAFTERWISH_ADMINS=one_1111,two_2222  \r\n');
check('Windows line ends and trailing spaces (edited on the GitHub page) are fine', /^AFTERWISH_PUBLIC=1$/m.test(r.env) && /^AFTERWISH_ADMINS=one_1111,two_2222$/m.test(r.env), JSON.stringify(r.env));
fs.rmSync(E);
const none = spawnSync('bash', [path.resolve('game-server/deploy/apply-settings.sh')], { encoding: 'utf8', env: { ...process.env, AFTERWISH_SETTINGS_FILE: S, AFTERWISH_ENV_FILE: E } });
check('no env file yet (a new server): nothing made, no failure', none.status === 0 && !fs.existsSync(E));
console.log(`settings: ${pass} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
