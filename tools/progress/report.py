"""Turns the observatory's runs (tools/progress/observe.mjs) into the small tables its charts page reads: <runs>/<spec>-<seed>.json
   for heroes who trust "Equip every upgrade", <runs>/inf/ for heroes run with INFORMED=1, <runs>/whatif/ for WHATIF=transfer.
   python3 tools/progress/report.py <out-dir> [runs-folder]      writes levels.csv, sources.csv, cadence.csv, drops.csv, fights.csv, deaths.csv, fresh.csv, time.csv, heroes.csv"""
import json, sys, glob, math, csv, collections, pathlib, statistics
OUT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/work/obs/page'); OUT.mkdir(parents=True, exist_ok=True)
SRC = sys.argv[2] if len(sys.argv) > 2 else '/tmp/work/obs'
H = 3600
BANDS = [(1, 39, '1 to 39'), (40, 69, '40 to 69'), (70, 99, '70 to 99'), (100, 129, '100 to 129'), (130, 159, '130 to 159'), (160, 999, '160 and up')]
def band(lv):
    for a, b, n in BANDS:
        if a <= lv <= b: return n
    return BANDS[-1][2]
NAMES = {'quest': 'Quest reward', 'cache': 'Cache or chest', 'craft': 'Crafted at the Anvil', 'anvil': 'Anvil upgrade', 'drop': 'Dropped in the field', 'shop': 'Bought', 'reworked': 'Reworked', 'start': 'Starting gear', 'other': 'Other'}
allruns = []
for folder, player in ((SRC, 'Trusts the button'), (SRC + '/inf', 'Follows the amber arrow'), (SRC + '/whatif', 'If the + passed on (not in the game)')):
    for f in sorted(glob.glob(folder + '/*-[0-9].json')):
        if not pathlib.Path(f).stat().st_size: continue   # (a place kept for a run not made)
        o = json.load(open(f)); o['hero'] = o['spec'].capitalize(); o['player'] = player
        cps = [x['cp'] for x in o['samples']]  # Combat Power wobbles with a hero's health (a Berserker's most): the middle of eleven readings
        for i, x in enumerate(o['samples']): x['cp'] = statistics.median(cps[max(0, i - 5):i + 6])
        allruns.append(o)
PLAYERS = [p for p in ('Trusts the button', 'Follows the amber arrow', 'If the + passed on (not in the game)') if any(o['player'] == p for o in allruns)]
TABLES = collections.defaultdict(lambda: [None, []])
def w(name, cols, rows):
    T = TABLES[name]; T[0] = ['player'] + cols; T[1] += [[PLAYER] + r for r in rows]
for PLAYER in PLAYERS:
    runs = [o for o in allruns if o['player'] == PLAYER]
    # 1. level and Combat Power every ten minutes
    rows = []
    for o in runs:
        S = o['samples']; nxt = 0
        for s in S:
            if s['t'] >= nxt: rows.append([o['hero'], round(s['t'] / H, 3), s['lv'], s['cp']]); nxt += 600
        rows.append([o['hero'], round(S[-1]['t'] / H, 3), S[-1]['lv'], S[-1]['cp']])
    w('levels.csv', ['hero', 'hours', 'level', 'power'], rows)

    # 2. minutes a level, by level band (time between first reaching a band and leaving it / levels gained)
    rows = []
    for o in runs:
        S = o['samples']; first = {}
        for s in S: first.setdefault(s['lv'], s['t'])
        for a, b, n in BANDS:
            lv = [l for l in first if a <= l <= b]
            if len(lv) < 2: continue
            lo, hi = min(lv), max(lv); t1 = first.get(hi + 1, S[-1]['t'] if hi == S[-1]['lv'] else first[hi])
            gained = (hi + 1 - lo) if hi + 1 in first else (hi - lo)
            if gained > 0: rows.append([o['hero'], n, round((t1 - first[lo]) / 60 / gained, 2), gained])
    w('pace.csv', ['hero', 'levels', 'minutes_a_level', 'levels_gained'], rows)

    # 3. where power came from: share of all gear growth (log of Combat Power gained) by source, by band
    tot = collections.defaultdict(float); cnt = collections.defaultdict(int)
    for o in runs:
        for u in o['upgrades']:
            g = u.get('gain')
            if g is None or g <= 0 or g > 20: continue
            k = (band(u['lv']), NAMES.get(u['from'], 'Other')); tot[k] += math.log(1 + g) / len(runs); cnt[k] += 1
    rows = []
    for a, b, n in BANDS:
        s = sum(v for (bn, _), v in tot.items() if bn == n) or 1
        for src in NAMES.values():
            if tot.get((n, src)): rows.append([n, src, round(100 * tot[(n, src)] / s, 1), round(cnt[(n, src)] / len(runs), 1)])
    w('sources.csv', ['levels', 'source', 'share_of_gear_power_pct', 'pieces_a_hero'], rows)

    # 4. cadence: minutes between gear changes that added at least 1% Combat Power, by band
    rows = []; allgaps = collections.defaultdict(list)
    for o in runs:
        ups = [(u['t'], u['lv']) for u in o['upgrades'] if (u.get('gain') or 0) >= 0.01]
        for (t0, l0), (t1, l1) in zip(ups, ups[1:]): allgaps[band(l0)].append((t1 - t0) / 60)
        if ups: allgaps[band(ups[-1][1])].append((o['samples'][-1]['t'] - ups[-1][0]) / 60)
    for a, b, n in BANDS:
        g = sorted(allgaps[n])
        if g: rows.append([n, round(statistics.median(g), 1), round(g[int(len(g) * 0.9)], 1), round(g[-1], 1), len(g)])
    w('cadence.csv', ['levels', 'typical_minutes', 'nine_in_ten_within_minutes', 'longest_minutes', 'upgrades_counted'], rows)

    # 5. field drops: how many dropped, how many were worn, by band (an hour of play)
    rows = []
    for a, b, n in BANDS:
        dropped = worn = big = 0; hours = 0
        for o in runs:
            dropped += sum(1 for d in o['drops'] if band(d['lv']) == n)
            mine = [u for u in o['upgrades'] if u['from'] == 'drop' and band(u['lv']) == n and (u.get('gain') or 0) > 0]
            worn += len(mine); big += sum(1 for u in mine if u['gain'] >= 0.05)
            hours += sum(30 for s in o['samples'] if band(s['lv']) == n) / H
        if hours > 0.05: rows.append([n, round(dropped / hours, 1), round(worn / hours, 2), round(big / hours, 2), round(100 * worn / dropped, 1) if dropped else 0, dropped, worn])
    w('drops.csv', ['levels', 'dropped_an_hour', 'worn_an_hour', 'worn_and_5pct_stronger_an_hour', 'worn_pct', 'dropped', 'worn'], rows)

    # 6. seconds to fell an ordinary enemy, by level (five-minute buckets)
    rows = []
    for o in runs:
        for b in o['fights']:
            if b['n'] >= 5: rows.append([o['hero'], b['lv'], round(b['t'] / H, 2), round(b['sum'] / b['n'], 2), b['n']])
    w('fights.csv', ['hero', 'level', 'hours', 'seconds_to_fell', 'enemies'], rows)

    # 7. deaths
    rows = [[o['hero'], round(d['t'] / H, 2), d['lv'], d.get('map') or '', d.get('foe') or 'ordinary enemies', d.get('doing') or ''] for o in runs for d in o['deaths']]
    w('deaths.csv', ['hero', 'hours', 'level', 'map', 'killed_by', 'doing'], rows)
    c = collections.Counter((r[3], r[4]) for r in rows); lv = collections.defaultdict(list)
    for r in rows: lv[(r[3], r[4])].append(r[2])
    w('deathspots.csv', ['map', 'killed_by', 'deaths', 'heroes', 'levels'], [[m, k, n, len({r[0] for r in rows if (r[3], r[4]) == (m, k)}), f"{min(lv[(m, k)])} to {max(lv[(m, k)])}"] for (m, k), n in c.most_common(25)])

    # 8. something new: maps, bosses, unlocks, craft tiers, jobs, rarities first seen (not levels or quests), every half hour
    KINDS = {'map': 'A new map', 'boss': 'A boss met', 'unlock': 'A system unlocked', 'craftTier': 'A crafting tier', 'job': 'A job advance', 'rarity': 'A new rarity', 'tier': 'A gear tier'}
    agg = collections.defaultdict(float); gaps = []
    for o in runs:
        F = [x for x in o['fresh'] if x['kind'] in KINDS]
        for x in F: agg[(int(x['t'] // 1800), KINDS[x['kind']])] += 1 / len(runs)
        ts = [x['t'] for x in F] + [o['samples'][-1]['t']]
        g = max(((b - a) / 60, a) for a, b in zip(ts, ts[1:]))
        gaps.append([o['hero'], round(g[0]), round(g[1] / H, 1)])
    rows = [[round(k * 0.5 + 0.25, 2), kind, round(v, 2)] for (k, kind), v in sorted(agg.items())]
    w('fresh.csv', ['hours', 'kind', 'a_hero'], rows)
    w('freshgaps.csv', ['hero', 'longest_minutes_with_nothing_new', 'from_hour'], gaps)

    # 9. where the time went
    LAB = {'story': 'Main story', 'side': 'Side quests', 'train': 'Training on enemies', 'noTrail': 'After the story: guided side quests, then the last map', 'dead': 'Dead or walking back', 'town': 'In town', 'idle': 'Idle', 'weak': 'Too weak to go on'}
    rows = []
    for o in runs:
        for k, v in o['end']['time'].items():
            if v > 0: rows.append([o['hero'], LAB.get(k, k), round(v / H, 2)])
    w('time.csv', ['hero', 'doing', 'hours'], rows)

    # 10. one line a hero
    rows = []
    for o in runs:
        S = o['samples']; at = lambda h: min(S, key=lambda x: abs(x['t'] - h * H))
        first = {}
        for s in S: first.setdefault(s['lv'], s['t'])
        to = lambda L: (lambda v: '' if v is None else round(v / H, 2))(min((t for l, t in first.items() if l >= L), default=None))
        rows.append([o['hero'], o['cls'], o['seed'], at(1)['lv'], at(2)['lv'], at(4)['lv'], at(6)['lv'], S[-1]['lv'], to(100), to(160), round(at(2)['cp']), round(at(6)['cp']), round(S[-1]['cp']), len(o['deaths']), o.get('made', 0),
                     sum(1 for u in o['upgrades'] if u['from'] in ('craft', 'shop')),
                     sum(1 for u in o['upgrades'] if u['from'] == 'drop' and (u.get('gain') or 0) > 0), len(o['drops'])])
    w('heroes.csv', ['hero', 'class', 'seed', 'level_1h', 'level_2h', 'level_4h', 'level_6h', 'level_10h', 'hours_to_100', 'hours_to_160', 'power_2h', 'power_6h', 'power_10h', 'deaths', 'pieces_made', 'made_worn', 'drops_worn', 'drops'], rows)

for name, (cols, rows) in TABLES.items():
    with open(OUT / name, 'w', newline='') as fh:
        c = csv.writer(fh); c.writerow(cols); c.writerows(rows)
    print(name, len(rows))
