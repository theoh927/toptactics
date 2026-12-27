# Numbers behind each team page: how the coach decides, what the formation gives away, short yardage, 2-point tries, kicker and punter.
# Formations and sneaks: nflverse, and FTN Data via nflverse, CC BY-SA 4.0.
import json, os
import pandas as pd
fix = lambda t: {'LA': 'LAR'}.get(t, t)
info = json.load(open('season.json')); Y = info['season']; W = info['weeks'][-1]
R = [r for w in info['weeks'] for r in json.load(open(f'weeks/{w}.json'))]; F = [r for r in R if r['k'] == '4']; TM = sorted({r['tm'] for r in F})
CO = json.load(open('coaches.json')); H = json.load(open('scripts/coach_history.json')); TC = json.load(open('teams.json')); who = {}
for c in sorted(CO['coaches'], key=lambda c: c['wk'][1]): who[c['tm']] = c
band0 = lambda r: r['e'] >= .02
d = pd.read_csv('data/pbp.csv.gz', low_memory=False); d = d[d.posteam.notna()].copy(); d['tm'] = d.posteam.map(fix)
scr = d[(d['pass'] == 1) | (d.rush == 1)]; scr = scr[(scr.play_type != 'no_play') & (scr.two_point_attempt != 1) & (scr.qb_kneel != 1) & (scr.qb_spike != 1)].copy()
scr['ok'] = ((scr.first_down == 1) | ((scr.touchdown == 1) & (scr.td_team == scr.posteam))).astype(int)
ftn = pd.read_csv('data/ftn.csv', low_memory=False).rename(columns=dict(nflverse_game_id='game_id', nflverse_play_id='play_id')) if os.path.exists('data/ftn.csv') else None
b = lambda s: s.astype(str).str.lower().isin(['true', '1', '1.0'])
if ftn is not None:
    f = ftn[['game_id', 'play_id']].copy(); f['snk'] = b(ftn.is_qb_sneak); f['pa'] = b(ftn.is_play_action); f['ch'] = True; scr = scr.merge(f, on=['game_id', 'play_id'], how='left')
else: scr['snk'] = scr['pa'] = scr['ch'] = None
for c in ('snk', 'pa', 'ch'): scr[c] = scr[c].map(lambda v: v is True)
n = lambda x: [int(x.sum()), int(len(x))]
rec = {}
for g, r in d[d.home_score.notna()].drop_duplicates('game_id').set_index('game_id').iterrows():
    h, a = fix(r.home_team), fix(r.away_team); x, y = r.home_score, r.away_score
    if r.season_type != 'REG': continue
    for t, u, v in ((h, x, y), (a, y, x)): z = rec.setdefault(t, [0, 0, 0]); z[0 if u > v else 1 if u < v else 2] += 1
out = {}
early = scr[scr.down.isin([1, 2]) & (scr.qtr <= 3) & (scr.score_differential.abs() <= 14)]
def tells(q):
    s, u = q[q.shotgun == 1], q[q.shotgun == 0]; P = lambda x: n(x['pass'] == 1)
    return dict(gun=P(s), uc=P(u), pa=n(u[(u['pass'] == 1) & u.ch].pa), d1=P(q[(q.down == 1) & (q.ydstogo == 10)]), d2l=P(q[(q.down == 2) & (q.ydstogo >= 7)]), d2s=P(q[(q.down == 2) & (q.ydstogo <= 3)]))
def short(q):
    k = q.ch; return dict(run=n(q[~q.snk & (q['pass'] != 1)].ok), snk=n(q[q.snk].ok), pas=n(q[~q.snk & (q['pass'] == 1)].ok), ch=int(k.sum()))
one = scr[scr.down.isin([3, 4]) & (scr.ydstogo == 1)]; two = scr[scr.down.isin([3, 4]) & (scr.ydstogo == 2)]
T2 = d[(d.two_point_attempt == 1) & (d.play_type != 'no_play')]
KK = json.load(open('kickers.json'))
for t in TM:
    a = [r for r in F if r['tm'] == t]; g = [r for r in a if band0(r)]; goes = [r for r in a if r['ch'] == 'go']; gm = len({r['w'] for r in a}); C = who[t]
    ref = lambda r: dict(w=r['w'], op=r['op'], g=r['g'], q=r['q'], t=r['t'], ytg=r['ytg'], yl=r['yl'], sd=r['sd'], ch=r['ch'], ok=r['ok'], e=r['e'], cost=r['cost'], id=r['id'])
    e, ep, q2 = early[early.tm == t], one[one.tm == t], T2[T2.tm == t]
    out[t] = dict(tm=t, c=C['c'], since=C['wk'][0], rec=rec.get(t), games=gm, clear=[sum(r['ch'] == 'go' for r in g), len(g)], exp=C['bands'][0]['e'], expn=C['bands'][0]['n'], conv=[sum(bool(r['ok']) for r in goes), len(goes)],
        lost=round(100 * sum(r['cost'] or 0 for r in a) / gm, 2), trig=round(C['trig'] * 100, 2), worst=[ref(r) for r in sorted(a, key=lambda r: -(r['cost'] or 0))[:4] if (r['cost'] or 0) >= .01], best=[ref(r) for r in sorted([r for r in goes if r['e'] >= .02], key=lambda r: -r['e'])[:3]],
        tell=tells(e), one=short(ep), two=short(two[two.tm == t]), try2=[dict(w=int(r.week), op=fix(r.defteam), ok=r.two_point_conv_result == 'success', p='pass' if r['pass'] == 1 else 'run', s=str(r.desc)) for _, r in q2.iterrows()], kick=KK['g'].get(t, {}).get(str(max([int(x) for x in KK['g'].get(t, {'0': 0})]))), punt=TC['punter'].get(str(W + 1), {}).get(t), hist={y: v for y, v in H['coaches'].get(C['c'], {}).items()})
for t in out:
    k = out[t]['kick']; a = KK['k'].get(k, {}).get('a', []); z = [x for x in a if x[0] // 100 == Y]
    out[t]['kick'] = dict(n=KK['k'][k]['n'], yr=[sum(x[2] for x in z), len(z)], far=[sum(x[2] for x in a if x[1] >= 50), sum(x[1] >= 50 for x in a)], lng=max([x[1] for x in a if x[2]], default=0)) if a else None
def rank(f, hi=True):
    s = sorted(out, key=lambda t: f(out[t]), reverse=hi); v = [f(out[t]) for t in s]; return {t: [v.index(f(out[t])) + 1, v.count(f(out[t]))] for t in s}
r1 = rank(lambda x: x['clear'][0] / max(1, x['clear'][1])); r2 = rank(lambda x: x['lost'], False); gap = lambda x: x['tell']['gun'][0] / max(1, x['tell']['gun'][1]) - x['tell']['uc'][0] / max(1, x['tell']['uc'][1]); r3 = rank(gap)
for t in out: out[t].update(rk=dict(clear=r1[t], lost=r2[t], gap=r3[t]))
S = lambda k: [sum(x[k][0] for x in out.values()), sum(x[k][1] for x in out.values())]
lg = dict(clear=S('clear'), conv=S('conv'), lost=round(sum(x['lost'] * x['games'] for x in out.values()) / sum(x['games'] for x in out.values()), 2), trig=round(CO['league']['trig'] * 100, 2), tell=tells(early), one=short(one), two=short(two), hist={**H['league'], str(Y): S('clear')}, gap=round(sum(gap(x) for x in out.values()) / len(out), 3))
# timeouts, from scripts/timeouts.js
try:
    TO = json.load(open('timeouts.json')); al = {t: (sum(x['e']) + x['c']) / x['g'] for t, x in TO['teams'].items()}; so = sorted(al.values(), reverse=True)
    if TO['season'] == Y:
        lg['tmo'] = dict(e=TO['lg']['e'], c=TO['lg']['c'], left=TO['lg']['left'])
        for t in out:
            if t in al: x = TO['teams'][t]; out[t]['tmo'] = dict(e=x['e'], c=x['c'], g=x['g'], left=[round(a / max(1, b), 2) for a, b in x['left']], w=x['w'], rk=[so.index(al[t]) + 1, so.count(al[t])])
except (OSError, KeyError) as err: print('no timeouts', err)
try:
    CK = json.load(open('clock.json')); n = sum(x['n'] for x in CK['teams'].values())
    if CK['season'] == Y:
        if 'tmo' in lg: lg['tmo']['clk'] = round(CK['lg']['clk'] / n, 3)
        for t in out:
            if 'tmo' in out[t] and t in CK['teams']: x = CK['teams'][t]; out[t]['tmo'].update(clk=x['clk'], lost=round(x['cost'] + x['bill'] + x.get('rp', 0), 4), top=next((dict(k=m['k'], w=m['w'], g=m['g'], q=m['q'], t=m['t'], sd=m['sd'], cost=m['cost'], used=m.get('used'), did=m.get('did')) for m in CK['list'] if m['tm'] == t and m['cost'] >= .01), None))
except (OSError, KeyError) as err: print('no clock review', err)
json.dump(dict(season=Y, week=W, league=lg, teams=out), open('teampages.json', 'w'), separators=(',', ':')); print('team pages through week', W, len(out), os.path.getsize('teampages.json'))
