"""(2.77.0) Everything, before a release: each command of `npm test` even when one fails, then every browser test (test/*.py), which `npm test` cannot run and which had gone stale unseen for weeks because of it.
  python3 tools/playtest/all.py [log] [--browser | --rules]      the last line says DONE and what was not clean
The crawler (test/crawl.py) is run in its quick form; run it whole after a change to the windows."""
import glob, json, os, subprocess, sys, time
ROOT = os.path.realpath(os.path.join(os.path.dirname(__file__), '../..')); a = [x for x in sys.argv[1:] if x[:2] != '--']; LOG = a[0] if a else '/tmp/alltests.log'
cmds = [c.strip() for c in json.load(open(ROOT + '/package.json'))['scripts']['test'].split('&&')] if '--browser' not in sys.argv else []
if '--rules' not in sys.argv: cmds += [f'timeout -s INT 900 python3 -I {os.path.relpath(p, ROOT)} dist /tmp/shots/{os.path.basename(p)[:-3]}' + (' --quick' if 'crawl' in p else '') for p in sorted(glob.glob(ROOT + '/test/*.py'))]
cmds = cmds[int(os.environ.get('START', 0)):] # START=99: go on from there, when what it ran in was restarted
bad, t0 = [], time.time()
with open(LOG, 'w') as out:
    for c in cmds:
        t = time.time(); r = subprocess.run(c, shell=True, cwd=ROOT, capture_output=True, text=True, stdin=subprocess.DEVNULL); text = r.stdout + r.stderr
        fails = [l for l in text.split('\n') if l.startswith('FAIL') and l.strip() != 'FAILED' or 'Error' in l[:200] and 'PASS' not in l[:6]]
        out.write(f'== {c} -> exit {r.returncode}, {len(fails)} failing lines, {round(time.time() - t)}s\n' + ''.join('   ' + l[:400] + '\n' for l in fails[:40]) + ('   ' + text[-800:] + '\n' if r.returncode and not fails else '')); out.flush()
        if r.returncode or fails: bad.append(c)
    out.write(f'DONE in {round(time.time() - t0)}s: {len(cmds)} commands, {len(bad)} not clean: {bad}\n')
sys.exit(1 if bad else 0)
