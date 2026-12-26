# Team context as it stood before each week: punter ratings, 3rd and 4th downs by distance, and backup quarterbacks.
import json, sys
import pandas as pd, numpy as np
C = 'season week game_id play_id qtr down ydstogo yardline_100 posteam defteam play_type rush pass qb_kneel qb_spike first_down first_down_penalty touchdown td_team qb_dropback passer_player_id passer_player_name id name punter_player_id punter_player_name aborted_play two_point_attempt extra_point_attempt'.split()
fix = lambda t: {'LA': 'LAR', 'STL': 'LAR', 'SD': 'LAC', 'OAK': 'LV'}.get(t, t)
H = 'scripts/punter_history.json'
E = {int(k): v for k, v in json.load(open('scripts/punt_avg.json')).items()}
def load(p):
    d = pd.read_csv(p, usecols=C, low_memory=False).sort_values(['game_id', 'play_id']); d['posteam'] = d.posteam.map(fix, na_action='ignore'); d['defteam'] = d.defteam.map(fix, na_action='ignore'); return d
def punts(d):  # yards better than the average punt from the same spot, after the return
    s = d[d.down.notna() & d.posteam.notna()].copy(); g = s.groupby('game_id')
    for a, b in (('np', 'posteam'), ('ny', 'yardline_100'), ('nq', 'qtr'), ('nd', 'down')): s[a] = g[b].shift(-1)
    p = s[(s.play_type == 'punt') & s.punter_player_id.notna()].copy(); td = (p.touchdown == 1) & (p.td_team.map(fix, na_action='ignore') == p.defteam)
    p['a'] = np.where(td, 100, np.where(p.np == p.posteam, p.ny, 100 - p.ny)); p = p[td | (p.ny.notna() & (p.nd == 1) & ((p.nq <= 2) == (p.qtr <= 2)))]
    p['r'] = (p.yardline_100.map(E) - p.a).clip(-40, 25); p = p[p.r.notna()]; p['r'] -= p.r.mean(); return p
if len(sys.argv) > 1:  # finished seasons, once: rating totals at the end of the last one
    R = {}
    for f in sys.argv[1:]:
        for k in R: R[k][0] *= .5; R[k][1] *= .5
        for i, r in punts(load(f)).groupby('punter_player_id').r: x = R.setdefault(i, [0, 0]); x[0] += float(r.sum()); x[1] += len(r)
    json.dump({k: [round(a, 1), round(n, 1)] for k, (a, n) in R.items() if n > 3}, open(H, 'w'), separators=(',', ':')); print('punters', len(R)); sys.exit()
d = load('data/pbp.csv.gz'); W = int(d.week.max()); p = punts(d); R = {k: [a * .5, n * .5] for k, (a, n) in json.load(open(H)).items()}; P = {}; cur = {}
for w in range(1, W + 2):  # w: ratings before week w is played
    x = p[p.week == w]; now = {**cur, **{t: g.punter_player_id.iloc[-1] for t, g in x.groupby('posteam')}}
    rate = {t: R.get(i, [0, 0])[0] / (R.get(i, [0, 0])[1] + 50) for t, i in now.items()}; ids = {i: n for i, n in zip(p.punter_player_id, p.punter_player_name)}
    order = sorted(rate, key=lambda t: -rate[t]); P[w] = {t: [ids[now[t]], round(rate[t], 2), order.index(t) + 1, len(order)] for t in order}
    for i, r in x.groupby('punter_player_id').r: a = R.setdefault(i, [0, 0]); a[0] += float(r.sum()); a[1] += len(r)
    cur = now
z = d[d.down.isin([3, 4]) & ((d.rush == 1) | (d['pass'] == 1)) & ((d.play_type != 'no_play') | (d.first_down_penalty == 1)) & (d.qb_kneel != 1) & (d.qb_spike != 1) & d.ydstogo.notna()].copy()
z['ok'] = ((z.first_down == 1) | (z.first_down_penalty == 1) | ((z.touchdown == 1) & (z.td_team.map(fix, na_action='ignore') == z.posteam))).astype(int); z['b'] = pd.cut(z.ydstogo, [0, 3, 6, 10, 99], labels=False)
def tab(k, q): return {t: [[[int(v.ok.sum()), len(v)] for w in range(1, W + 1) for v in [g[(g.week == w) & (g.b == b)]]] for b in range(4)] for t, g in q.groupby(k)}
D4 = {t: [[int(v.ok.sum()), len(v)] for w in range(1, W + 1) for v in [g[(g.week == w)]]] for t, g in z[z.down == 4].groupby('defteam')}
# backup quarterback in the game: the team's last two dropbacks before this 4th down were his, and he did not start
q = d[(d.qb_dropback == 1) & (d.passer_player_id.notna() | d.id.notna())].copy(); q['qb'] = q.passer_player_id.fillna(q.id); q['nm'] = q.passer_player_name.fillna(q.name); g = q.groupby(['game_id', 'posteam']); q['f'] = g.qb.transform('first'); q['fn'] = g.nm.transform('first'); q['two'] = (q.qb != q.f) & (q.qb == g.qb.shift(1))
B = {}
for (gm, t), x in d[(d.down == 4) | d.touchdown.eq(1) | d.two_point_attempt.eq(1) | d.extra_point_attempt.eq(1)].groupby(['game_id', 'posteam']):
    y = q[(q.game_id == gm) & (q.posteam == t)]
    if not y.two.any(): continue
    for i in x.play_id:
        v = y[y.play_id < i]
        if len(v) and v.two.iloc[-1]: B[f'{gm}_{int(i)}'] = [v.nm.iloc[-1], v.fn.iloc[-1]]
assert len(P[W]) >= 30 and len(D4) == 32
json.dump({'week': W, 'punter': P, 'off': tab('posteam', z), 'def': tab('defteam', z), 'd4': D4, 'qb': B}, open('teams.json', 'w'), separators=(',', ':')); print('teams through week', W, 'backup calls', len(B)); print({t: v for t, v in list(P[W + 1].items())[:4]}, list(P[W + 1].items())[-3:])
