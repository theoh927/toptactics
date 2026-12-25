# Each defense as it stood before each week: this season so far, and last season. Nothing older is used for a team.
# With two arguments (last season's plays, last season's charting) it saves last season once.
import json, os, sys
import pandas as pd, numpy as np
fix = lambda t: {'LA': 'LAR'}.get(t, t); H = 'scripts/def_history.json'
def load(p, f):
    d = pd.read_csv(p, low_memory=False, usecols='week game_id play_id posteam defteam down pass rush epa yardline_100 qb_dropback fixed_drive fixed_drive_result'.split())
    d = d[((d['pass'] == 1) | (d['rush'] == 1)) & d.epa.notna() & d.posteam.notna()].copy(); d['T'] = d.defteam.map(fix); d['bl'] = np.nan
    if f and os.path.exists(f):
        c = pd.read_csv(f, low_memory=False, usecols=['nflverse_game_id', 'nflverse_play_id', 'n_blitzers']); c.columns = ['game_id', 'play_id', 'x']; c = c[c.x < 12]
        d = d.merge(c, on=['game_id', 'play_id'], how='left'); d['bl'] = d.x
    return d
def snap(d):  # raw counts per team: blitzes, charted dropbacks, red zone touchdowns, red zone trips, pass epa, dropbacks, red zone epa, red zone plays
    q = d[d.qb_dropback == 1]; c = q[q.bl.notna()]; r = d[d.yardline_100 <= 20]; t = r.groupby(['T', 'game_id', 'fixed_drive']).fixed_drive_result.first().eq('Touchdown').groupby('T').agg(['sum', 'size'])
    o = pd.DataFrame({'b': (c.bl > 0).groupby(c['T']).sum(), 'bn': c.groupby('T').size(), 'td': t['sum'], 'tr': t['size'], 'pe': q.groupby('T').epa.sum(), 'pn': q.groupby('T').size(), 're': r.groupby('T').epa.sum(), 'rn': r.groupby('T').size()}).fillna(0)
    return o
def show(o):  # per team: [rate, rank, trips or 0] for blitz, red zone touchdowns allowed, points added per pass play
    out = {}
    for k, a, n, up in (('bl', 'b', 'bn', False), ('rz', 'td', 'tr', True), ('pd', 'pe', 'pn', True)):
        v = (o[a] / o[n]).where(o[n] > 0); rk = v.rank(ascending=up, method='min'); L = o[a].sum() / max(o[n].sum(), 1)
        for t in o.index:
            if pd.notna(v[t]): out.setdefault(t, {})[k] = [round(float(v[t]), 3), int(rk[t]), int(o[n][t])]
        out.setdefault('NFL', {})[k] = round(float(L), 3)
    return out
if len(sys.argv) > 2:
    o = snap(load(*sys.argv[1:3])); m = o.re.sum() / o.rn.sum(); json.dump({'r': {t: round(o.re[t] / o.rn[t] - m, 4) for t in o.index}, 'show': show(o)}, open(H, 'w'), separators=(',', ':')); print(show(o)['MIN']); sys.exit()
d = load('data/pbp.csv.gz', 'data/ftn.csv'); P = json.load(open(H)); W = int(d.week.max()); out = {'last': P['show'], 'w': {}, 'r': {}}
for w in range(1, W + 2):
    x = d[d.week < w]
    if len(x): o = snap(x); m = o.re.sum() / o.rn.sum(); out['w'][w] = show(o)
    # red zone defense. Last season counts for 40% in week 1, fades each week and is gone by week 8
    out['r'][w] = {t: round(((o.re[t] - m * o.rn[t] if len(x) and t in o.index else 0) + .4 * max(0, (8 - w) / 7) * p * 250) / ((o.rn[t] if len(x) and t in o.index else 0) + 250), 4) for t, p in P['r'].items()}
assert len(P['r']) == 32
json.dump(out, open('defense.json', 'w'), separators=(',', ':')); print('defenses through week', W, os.path.getsize('defense.json')); print(out['w'].get(2, {}).get('MIN'), out['r'][2]['MIN'], out['w'][W + 1]['MIN'], out['r'][W + 1]['MIN'])
