# (2.112.0) Fits NEW_FIT (src/sim/pace.js): what a path's damage is worth while its job's new skills are learnt one at a time. For each number of new skills learnt, at the level it is reached, the bench's average player is
# measured with the rule and without it (ALLNEW=1), and the difference is set to a steady climb: from FROM of the full page's damage to all of it. Prints the table and, with --write, puts it in the file.
#   python3 tools/newskillfit.py [--write] [--check]
import json, os, pathlib, re, subprocess, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; F = ROOT / 'src/sim/pace.js'
FROM = {'j1': 0.94, 'j2': 0.42, 'j3': 0.93, 'j4': 0.97}; TABS = {'j1': (10, 3), 'j2': (30, 2), 'j3': (60, 3), 'j4': (100, 3)}; RAR = {'j1': '1', 'j2': '2', 'j3': '3', 'j4': '4'}
ALL = json.loads(subprocess.run(['node', '-e', "import('./src/sim/world.js').then(async()=>{const m=await import('./src/sim/skilltree.js'),P=await import('./src/sim/pace.js'),{SPECS}=await import('./src/sim/talents.js');const o={};for(const c of ['warrior','archer','rogue','mage','mender'])o[c]={j1:m.treeFor(c,null)?m.treeFor(c,null).filter(t=>t.tab==='j1'&&P.isNewSkill(t)).length:4};for(const s in SPECS){const t=m.treeFor(SPECS[s].cls,s);o[s]={};for(const j of ['j2','j3','j4'])o[s][j]=t.filter(x=>x.tab===j&&P.isNewSkill(x)).length;}console.log(JSON.stringify(o))})"], cwd=ROOT, capture_output=True, text=True).stdout)
def bench(level, tab, old):
    e = {**os.environ, 'MID': '1', 'LEVEL': str(level), 'RARITY': RAR[tab], 'AVG': '1', 'SEEDS': '5'}
    if tab in ('j3', 'j4'): e['ENL'] = '2'
    if old: e['ALLNEW'] = '1'
    o = subprocess.run(['node', 'test/bench-dps.mjs'], cwd=ROOT, env=e, capture_output=True, text=True).stdout
    return {m[1].strip().split()[0]: float(m[2]) for m in re.finditer(r'^(.{15}) ad .*?boss dps\s+(\d+)', o, re.M)}
src = F.read_text(); now = json.loads(subprocess.run(['node', '-e', "import('./src/sim/pace.js').then(P=>console.log(JSON.stringify(P.NEW_FIT)))"], cwd=ROOT, capture_output=True, text=True).stdout); out = {}
for tab, (at, every) in TABS.items():
    for i in range(1, max(v.get(tab, 0) for v in ALL.values())):
        lv = at + every * (i - 1); a, b = bench(lv, tab, True), bench(lv, tab, False); line = []
        for who, n in ALL.items():
            N = n.get(tab, 0)
            if i >= N or who not in a: continue
            want = FROM[tab] ** ((N - i) / (N - 1)) if N > 1 else 1; r = b[who] / a[who]; was = (now.get(who, {}).get(tab) or [1] * 9)[i - 1]; out.setdefault(who, {}).setdefault(tab, []).append(round(was * want / r, 3)); line.append(f'{who[:7]} {r:.2f}/{want:.2f}')
        print(tab, lv, i, '|', ' '.join(line), flush=True)
if '--write' in sys.argv: F.write_text(re.sub(r'export const NEW_FIT = \{.*?\};', lambda _: 'export const NEW_FIT = {\n' + ''.join(f'  {k}: {json.dumps(v)},\n' for k, v in out.items()) + '};', src, count=1, flags=re.S))
