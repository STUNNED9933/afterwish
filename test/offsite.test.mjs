// (2.18.1) game-server/deploy/offsite.sh and offsite-setup.sh, run against a stand-in for rclone (a folder on disk
// playing Google Drive): the copy is made, sent, checked and pruned by the rules; a failure is recorded and never
// empties the archive; the setup connects, sends the first copy and sets the daily run. No network, no real rclone.
// Run with: node test/offsite.test.mjs (needs bash; skipped on Windows).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

if (process.platform === 'win32') { console.log('offsite: skipped on Windows'); process.exit(0); }
let pass = 0, failed = 0;
const check = (name, ok, info = '') => { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + String(info).slice(0, 600) : '')); } };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-off-'));
const bin = path.join(T, 'bin'), data = path.join(T, 'lib', 'afterwish'), drive = path.join(T, 'drive'), work = path.join(T, 'work');
for (const d of [bin, data, path.join(data, 'chars'), path.join(data, 'feedback-files'), drive]) fs.mkdirSync(d, { recursive: true });
fs.writeFileSync(path.join(data, 'accounts.json'), JSON.stringify({ v: 1, accounts: { a1: { id: 'a1', name: 'Ann' } } }));
fs.writeFileSync(path.join(data, 'chars', 'a1.json'), JSON.stringify({ warrior: { level: 42 } }));
fs.writeFileSync(path.join(data, 'feedback-files', 'big.webm'), 'x'.repeat(5000));
const stub = (name, body) => fs.writeFileSync(path.join(bin, name), '#!/bin/bash\n' + body + '\n', { mode: 0o755 });
stub('id', 'echo 0');
stub('apt-get', 'echo "apt-get $*" >> "$STUB/log"');
// a stand-in rclone: remotes are lines in $STUB/remotes; "drive:..." is the folder $STUB/drive
stub('rclone', `D="$STUB/drive"; touch "$STUB/remotes"; echo "rclone $*" | sed 's/client_secret [^ ]*/client_secret ***/' >> "$STUB/log"
case "$1" in
  listremotes) cat "$STUB/remotes";;
  lsf) [ -f "$STUB/drive_down" ] && exit 1; for f in "$D"/afterwish-*-daily.tar.gz; do [ -f "$f" ] && echo "$(stat -c %s "$f");$(basename "$f")"; done; exit 0;;
  copy) [ -f "$STUB/drive_down" ] && exit 1; if [ -f "$STUB/truncate" ]; then head -c 10 "$2" > "$D/$(basename "$2")"; else cp "$2" "$D/"; fi;;
  delete) age=""; while [ $# -gt 0 ]; do [ "$1" = "--min-age" ] && age="$2"; shift; done; find "$D" -name 'afterwish-*-daily.tar.gz' -mtime "+\${age%d}" -delete;;
  lsd) [ -f "$STUB/signin_fails" ] && exit 1; grep -qxF "\${2%%:*}:" "$STUB/remotes";;
  config) case "$2" in create) echo "$3:" >> "$STUB/remotes";; delete) grep -vxF "$3:" "$STUB/remotes" > "$STUB/remotes.t" || true; mv "$STUB/remotes.t" "$STUB/remotes";; file) echo "$STUB/rclone.conf";; esac;;
esac`);
const env = (extra = {}) => ({ ...process.env, ...extra, STUB: T, PATH: `${bin}:${process.env.PATH}`, AFTERWISH_SRC_PARENT: path.join(T, 'lib'), AFTERWISH_OFFSITE_DIR: work, AFTERWISH_CRON_FILE: path.join(T, 'cron') });
const run = (script, args = [], opts = {}) => spawnSync('bash', [path.resolve('game-server/deploy', script), ...args], { encoding: 'utf8', env: env(opts.env), input: opts.input });
const status = () => { try { return JSON.parse(fs.readFileSync(path.join(data, 'offsite.json'), 'utf8')); } catch { return null; } };
const inDrive = () => fs.readdirSync(drive).filter((f) => /^afterwish-.*-daily\.tar\.gz$/.test(f)).sort();
const log = () => { try { return fs.readFileSync(path.join(T, 'log'), 'utf8'); } catch { return ''; } };

// ---- before it is set up
let r = run('offsite.sh');
check('with no Drive connected it fails, says to run the setup, and records it', r.status === 1 && /offsite-setup\.sh/.test(r.stdout) && status() && status().ok === false && status().lastOk === 0, r.stdout + r.stderr);

// ---- the setup
r = run('offsite-setup.sh', [], { input: 'not-a-client-id\nsecret\n' });
check('a client ID that is not one: refused, nothing changed', r.status === 1 && /does not look like a client ID/.test(r.stdout) && !fs.existsSync(path.join(T, 'cron')) && fs.readFileSync(path.join(T, 'remotes'), 'utf8') === '');
fs.writeFileSync(path.join(T, 'signin_fails'), '');
r = run('offsite-setup.sh', [], { input: '123-abc.apps.googleusercontent.com\nTOPSECRET\n' });
check('a sign-in that does not finish: nothing kept, no daily run set', r.status === 1 && /did not finish/.test(r.stdout) && fs.readFileSync(path.join(T, 'remotes'), 'utf8') === '' && !fs.existsSync(path.join(T, 'cron')), r.stdout + r.stderr);
fs.rmSync(path.join(T, 'signin_fails'));
r = run('offsite-setup.sh', [], { input: '123-abc.apps.googleusercontent.com\nTOPSECRET\n' });
check('the setup connects Drive, sends the first copy and sets the daily run', r.status === 0 && /Done\./.test(r.stdout) && inDrive().length === 1 && /^23 19 \* \* \* root bash .*offsite\.sh >> /m.test(fs.readFileSync(path.join(T, 'cron'), 'utf8')), r.stdout + r.stderr);
check('it asks for the narrow scope (only files it made itself)', /config create drive drive client_id 123-abc\.apps\.googleusercontent\.com client_secret \*\*\* scope drive\.file/.test(log()), log());
check('the secret is never printed', !/TOPSECRET/.test(r.stdout + r.stderr));
r = run('offsite-setup.sh', [], { input: '' });
check('run again: it skips the sign-in and just sends a copy', r.status === 0 && /already connected/.test(r.stdout));

// ---- a copy
const first = inDrive()[0];
const st = status();
check('the status says so: ok, when, which file, how many copies', st.ok === true && st.lastOk === st.at && st.file === inDrive().slice(-1)[0] && st.copies === inDrive().length && st.bytes > 100, JSON.stringify(st));
const listing = spawnSync('tar', ['-tzf', path.join(drive, first)], { encoding: 'utf8' }).stdout;
check('the copy holds the accounts and heroes, and not the feedback uploads', /afterwish\/accounts\.json/.test(listing) && /afterwish\/chars\/a1\.json/.test(listing) && !/feedback-files\/big/.test(listing) && !/offsite\.json/.test(listing), listing);
check('the copy on this disk is private', (fs.statSync(path.join(work, fs.readdirSync(work)[0])).mode & 0o077) === 0);

// ---- failures never cost the archive
const before = inDrive().length, okAt = status().lastOk;
fs.writeFileSync(path.join(T, 'drive_down'), '');
r = run('offsite.sh');
check('Drive not answering: fails, recorded, the last good time kept', r.status === 1 && status().ok === false && status().lastOk === okAt && /upload did not go through/.test(status().note), JSON.stringify(status()));
fs.rmSync(path.join(T, 'drive_down'));
fs.writeFileSync(path.join(T, 'truncate'), '');
r = run('offsite.sh');
check('an upload that arrives cut short is caught (the size is checked in Drive\'s own listing)', r.status === 1 && /does not list/.test(r.stdout) && status().ok === false, r.stdout);
fs.rmSync(path.join(T, 'truncate'));
for (const f of inDrive()) if (fs.statSync(path.join(drive, f)).size === 10) fs.rmSync(path.join(drive, f));

// ---- pruning: 90 days, never under the newest 30, and only after today's copy is checked
const old = (n, days) => { for (let i = 0; i < n; i++) { const f = path.join(drive, `afterwish-2026${String(1000 + i).slice(1)}-000000-daily.tar.gz`); fs.writeFileSync(f, 'old'); const t = new Date(Date.now() - days * 864e5 - i * 1000); fs.utimesSync(f, t, t); } };
old(10, 200);
r = run('offsite.sh');
check('few copies: old ones are kept (never fewer than thirty)', r.status === 0 && inDrive().filter((f) => fs.readFileSync(path.join(drive, f), 'utf8') === 'old').length === 10, r.stdout + inDrive().length);
old(40, 200);
fs.writeFileSync(path.join(T, 'drive_down'), '');
r = run('offsite.sh');
fs.rmSync(path.join(T, 'drive_down'));
check('a failed run removes nothing', r.status === 1 && inDrive().filter((f) => fs.readFileSync(path.join(drive, f), 'utf8') === 'old').length === 40);
r = run('offsite.sh');
check('many copies and today\'s checked: those past ninety days go', r.status === 0 && inDrive().every((f) => fs.readFileSync(path.join(drive, f), 'utf8') !== 'old') && inDrive().length >= 1, r.stdout + inDrive().join(' '));
for (let i = 0; i < 4; i++) { run('offsite.sh'); spawnSync('sleep', ['1.1']); }
check('only the newest three stay on this disk', fs.readdirSync(work).filter((f) => f.endsWith('.tar.gz')).length === 3, fs.readdirSync(work).join(' '));
r = run('offsite.sh', ['--check']);
check('--check lists what is in Drive and how long ago the last good copy was', r.status === 0 && /copies in drive:Afterwish backups/.test(r.stdout) && /last good copy: 0 hours ago/.test(r.stdout), r.stdout);
console.log(`offsite: ${pass} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
