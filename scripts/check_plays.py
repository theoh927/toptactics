# Every morning, before anything is graded: does our play-by-play match ESPN's box scores, game by game?
# A game that differs is left out until it matches, and the rest of the site updates as usual. More than 3 at once means something bigger is wrong, so the whole update waits.
# If a difference was looked at and is fine, list it in check_ok.json.
# If ESPN cannot be reached the update goes ahead, with a warning, because that says nothing about our data.
import json, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import pandas as pd
P = sys.argv[1] if len(sys.argv) > 1 else 'data/pbp.csv.gz'; BOX = sys.argv[2] if len(sys.argv) > 2 else None
U = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/'
NAMES = ['4th downs converted', '4th down tries', 'field goals made', 'field goals tried', 'punts', 'points']
fix = lambda t: {'LA': 'LAR', 'WSH': 'WAS'}.get(t, t)

def ours(p):
    d = pd.read_csv(p, low_memory=False); o = {}
    for g, x in d.groupby('game_id'):
        h, a = x.home_team.iloc[0], x.away_team.iloc[0]
        for t, s in ((h, 'total_home_score'), (a, 'total_away_score')):
            y = x[x.posteam == t]; c, f, fg = y.fourth_down_converted.sum(), y.fourth_down_failed.sum(), y.field_goal_result
            o['|'.join(['REG' if x.season_type.iloc[0] == 'REG' else 'POST', fix(a), fix(h), fix(t)])] = [int(v) for v in (c, c + f, (fg == 'made').sum(), fg.notna().sum(), y.punt_attempt.sum(), x[s].max())]
    return int(d.season.max()), o

def get(path):
    for i in range(3):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(U + path, headers={'User-Agent': 'Mozilla/5.0'}), timeout=20))
        except Exception as e:
            err = e; time.sleep(2 * i + 1)
    raise err

def box(job):
    kind, i = job; s = get('summary?event=' + i); C = s['header']['competitions'][0]['competitors']; nm = {c['homeAway']: c['team']['abbreviation'] for c in C}; out = {}
    for t in s['boxscore']['teams']:
        A = t['team']['abbreviation']; st = {x['name']: x['displayValue'] for x in t['statistics']}; pl = next((p['statistics'] for p in s['boxscore'].get('players', []) if p['team']['abbreviation'] == A), [])
        def tot(n, k):
            b = next((x for x in pl if x['name'] == n), None); return b['totals'][b['keys'].index(k)] if b and b.get('totals') else None
        c, n = st['fourthDownEff'].split('-'); m, k = (tot('kicking', 'fieldGoalsMade/fieldGoalAttempts') or '0/0').split('/')
        out['|'.join([kind, fix(nm['away']), fix(nm['home']), fix(A)])] = [int(c), int(n), int(m), int(k), int(tot('punting', 'punts') or 0), int(next(x['score'] for x in C if x['team']['abbreviation'] == A))]
    return out

season, us = ours(P)
if BOX: them = json.load(open(BOX))
else:
    try:
        jobs = []
        for st, kind, weeks in ((2, 'REG', 18), (3, 'POST', 5)):
            for w in range(1, weeks + 1): jobs += [(kind, e['id']) for e in get(f'scoreboard?dates={season}&seasontype={st}&week={w}').get('events', []) if e['status']['type']['completed']]
        with ThreadPoolExecutor(8) as ex: them = {k: v for r in ex.map(box, jobs) for k, v in r.items()}
    except Exception as e:
        print(f'::warning::Could not read ESPN ({type(e).__name__}: {e}), so the plays were not checked today'); sys.exit(0)
ok = json.load(open('scripts/check_ok.json')); both = [k for k in us if k in them]; bad = []
for k in both:
    for n, a, b in zip(NAMES, us[k], them[k]):
        if a != b and f'{k}|{n}|{a}|{b}' not in ok: bad.append(f'{k}|{n}|{a}|{b}')
late = sorted({k.rsplit('|', 1)[0] for k in them if k not in us})
if late: print('Finished on ESPN, not in our data yet:', ', '.join(late))
games = sorted({b.rsplit('|', 4)[0] for b in bad}); held = []
if len(both) < .8 * len(us) or len(games) > 3:
    print(f'::error::Update held, the site stays on its last good numbers. {len(both)} of our {len(us)} team games were found on ESPN and {len(games)} games disagree (ours, then ESPN): ' + '; '.join(bad[:12])); sys.exit(1)
if games:  # leave out only those games, everything else is updated
    d = pd.read_csv(P, dtype=str, keep_default_na=False); k = d.season_type.where(d.season_type == 'REG', 'POST') + '|' + d.away_team.map(fix) + '|' + d.home_team.map(fix); d[~k.isin(games)].to_csv(P, index=False)
    held = [dict(game=g.split('|')[1] + ' at ' + g.split('|')[2], week=int(d[k == g].week.iloc[0]), why=['{2}, {3}: we have {4}, ESPN has {5}'.format(*(['', ''] + b.split('|')[3:])) for b in bad if b.startswith(g + '|')]) for g in games]
    print('::warning::Left out until they match ESPN: ' + '; '.join(h['game'] + ' (' + ', '.join(h['why']) + ')' for h in held))
json.dump(held, open('held.json', 'w'))
print(f'plays match ESPN: {len(both) // 2 - len(games)} of {len(both) // 2} games, {len(NAMES)} numbers for each team')
