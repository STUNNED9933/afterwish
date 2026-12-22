// (2.18.0) game-server/deploy/cloudflare-lock.sh, run against stand-ins for ufw, curl, openssl and systemctl: a mistake
// in a firewall script shuts every player out, so what it does in each case is checked here, with no real firewall.
// Run with: node test/cflock.test.mjs (needs bash; skipped on Windows).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

if (process.platform === 'win32') { console.log('cflock: skipped on Windows'); process.exit(0); }
let pass = 0, failed = 0;
const check = (name, ok, info = '') => { if (ok) pass++; else { failed++; console.log('FAIL ' + name + (info !== '' ? '  ' + info : '')); } };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'afterwish-cf-'));
fs.mkdirSync(path.join(T, 'bin'));
const stub = (name, body) => fs.writeFileSync(path.join(T, 'bin', name), '#!/bin/sh\n' + body + '\n', { mode: 0o755 });
stub('id', 'echo 0');
stub('systemctl', 'echo "systemctl $*" >> "$STUB/log"');
stub('hostname', 'echo "203.0.113.9 "');
stub('sleep', 'exit 0');
stub('openssl', `case "$1" in s_client) cat >/dev/null; echo CERT;; x509) cat >/dev/null; echo "notAfter=$(date -u -d "+\${CERT_DAYS:-60} days" '+%b %e %H:%M:%S %Y GMT')";; esac`);
stub('curl', `url=""; hdr=0
for a in "$@"; do case "$a" in https://*) url="$a";; -D) hdr=1;; esac; done
case "$url" in
  *ips-v4) [ "\${LISTS:-ok}" = ok ] || { echo "<html>error</html>"; exit 0; }; printf '173.245.48.0/20\\n103.21.244.0/22\\n103.22.200.0/22\\n103.31.4.0/22\\n141.101.64.0/18\\n108.162.192.0/18\\n190.93.240.0/20\\n188.114.96.0/20\\n197.234.240.0/22\\n198.41.128.0/17\\n';;
  *ips-v6) [ "\${LISTS:-ok}" = ok ] || exit 0; printf '2400:cb00::/32\\n2606:4700::/32\\n2803:f800::/32\\n';;
  */health) [ -f "$STUB/down" ] && exit 22; if [ $hdr = 1 ]; then echo "HTTP/2 200"; [ "\${CF:-1}" = 1 ] && echo "cf-ray: abc-SIN"; else echo '{"ok":true,"name":"Haven"}'; fi;;
esac`);
stub('ufw', `R="$STUB/rules"; touch "$R"
case "$1" in
  status) i=0; while IFS= read -r l; do i=$((i+1)); echo "[ $i] $l"; done < "$R";;
  allow) shift; if [ "$1" = proto ]; then echo "80,443/tcp ALLOW IN $4 # \${10}" >> "$R"; [ -f "$STUB/break_after_lock" ] && touch "$STUB/down"; else grep -qx "$1 ALLOW IN Anywhere" "$R" || echo "$1 ALLOW IN Anywhere" >> "$R"; fi; exit 0;;
  --force) if [ "$3" = allow ]; then grep -vx "$4 ALLOW IN Anywhere" "$R" > "$R.t"; mv "$R.t" "$R"; else sed -i "\${3}d" "$R"; fi;;
esac`);
const script = path.resolve('game-server/deploy/cloudflare-lock.sh');
const START = 'OpenSSH ALLOW IN Anywhere\n80/tcp ALLOW IN Anywhere\n443/tcp ALLOW IN Anywhere\n';
const reset = () => { fs.writeFileSync(path.join(T, 'rules'), START); fs.writeFileSync(path.join(T, 'env'), 'AFTERWISH_PASSCODE=x\n'); for (const f of ['down', 'break_after_lock', 'log']) fs.rmSync(path.join(T, f), { force: true }); };
const run = (mode = '', env = {}) => spawnSync('bash', [script, 'play.example.net', ...(mode ? [mode] : [])], { encoding: 'utf8', env: { ...process.env, ...env, STUB: T, PATH: `${path.join(T, 'bin')}:${process.env.PATH}`, AFTERWISH_ENV_FILE: path.join(T, 'env') } });
const rules = () => fs.readFileSync(path.join(T, 'rules'), 'utf8');
const envFile = () => fs.readFileSync(path.join(T, 'env'), 'utf8');
const untouched = () => rules() === START && envFile() === 'AFTERWISH_PASSCODE=x\n';

reset();
let r = run('', { CF: '0' });
check('a name that does not go through Cloudflare yet: refused, nothing changed', r.status === 1 && /Nothing was changed/.test(r.stdout) && untouched(), r.stdout + r.stderr);
r = run('', { CERT_DAYS: '5' });
// (2.20.3) "5 days" is counted in whole days from this second: when the clock ticks between the certificate being
// made and the script reading the time it says 4, and the check failed about once in a hundred runs on a busy machine
check('a certificate about to run out: refused, nothing changed', r.status === 1 && /[45] days left/.test(r.stdout) && untouched(), r.stdout);
r = run('', { LISTS: 'bad' });
check("Cloudflare's lists unreadable: refused, nothing changed", r.status === 1 && untouched(), r.stdout);
r = run('--check');
check('--check looks and changes nothing', r.status === 0 && /ready to lock/.test(r.stdout) && untouched());
r = run();
const cf = () => rules().split('\n').filter((l) => /afterwish-cloudflare/.test(l));
check('lock: 80 and 443 only from Cloudflare\'s ranges', r.status === 0 && /Locked\./.test(r.stdout) && cf().length === 13 && !/^(80|443)\/tcp ALLOW IN Anywhere$/m.test(rules()), r.stdout + r.stderr + rules());
check('SSH is never touched', /^OpenSSH ALLOW IN Anywhere$/m.test(rules()));
check('the game is told to believe Cloudflare\'s visitor address, and restarted', /^BEHIND_CLOUDFLARE=1$/m.test(envFile()) && /^AFTERWISH_PASSCODE=x$/m.test(envFile()) && /systemctl restart afterwish/.test(fs.readFileSync(path.join(T, 'log'), 'utf8')));
r = run();
check('running it again replaces its own rules (no pile-up)', r.status === 0 && cf().length === 13 && (envFile().match(/BEHIND_CLOUDFLARE/g) || []).length === 1);
r = run('--undo');
check('--undo puts everything back as it was', r.status === 0 && untouched(), rules() + envFile());
reset();
fs.writeFileSync(path.join(T, 'break_after_lock'), '');
r = run();
fs.rmSync(path.join(T, 'down'), { force: true });
check('if the game does not answer after locking, it undoes itself and says so', r.status === 1 && /Putting everything back/.test(r.stdout) && untouched(), r.stdout + rules());
console.log(`cflock: ${pass} passed, ${failed} failed`);
if (failed) process.exitCode = 1;
