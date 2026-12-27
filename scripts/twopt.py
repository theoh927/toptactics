# Every try after a touchdown, with the kind of play on the ones where a team went for 2. scripts/twopt.js grades them next.
# With arguments (one play-by-play file per past season) it writes the past seasons instead, which only needs doing once a year. Files: play_by_play_YYYY.csv.gz, and ftn_charting_YYYY.csv beside them for the kind of formation.
import pandas as pd, json, sys, os, re
C = 'game_id play_id season week posteam defteam home_team away_team home_coach away_coach qtr quarter_seconds_remaining score_differential two_point_attempt two_point_conv_result extra_point_attempt extra_point_result play_type pass rush yardline_100 rusher_player_id passer_player_id roof spread_line total_line posteam_timeouts_remaining defteam_timeouts_remaining home_opening_kickoff home_score away_score'.split()
FX = json.load(open('scripts/coach_fix.json'))['fix']; who = lambda y, t, w, c: next((x[3] for x in FX if x[0] == y and x[1] == t and w >= x[2]), c); fix = lambda t: {'LA': 'LAR'}.get(t, t); src = sys.argv[1:] or ['data/pbp.csv.gz']; out = []; yes = lambda s: s.astype(str).str.lower().isin(['true', '1', '1.0'])
for f in src:
    d = pd.read_csv(f, usecols=C, low_memory=False).rename(columns={'pass': 'drop'}); y = int(d.season.iloc[0]); ch = 'data/ftn.csv' if not sys.argv[1:] else f.replace('pbp/', '').rsplit('/', 1)[0] + f'/f{y}.csv'; F = {}
    if os.path.exists(ch):
        c = pd.read_csv(ch, low_memory=False, usecols=['nflverse_game_id', 'nflverse_play_id', 'qb_location', 'is_qb_sneak']); F = {(g, p): (q, s) for g, p, q, s in zip(c.nflverse_game_id, c.nflverse_play_id, c.qb_location, yes(c.is_qb_sneak))}
    qbs = set(d[d['drop'] == 1].groupby('passer_player_id').size().loc[lambda s: s >= 15].index)
    t = d[(d.qtr <= 4) & ((d.two_point_attempt == 1) | (d.extra_point_attempt == 1)) & (d.play_type != 'no_play')].dropna(subset=['posteam', 'score_differential', 'spread_line', 'total_line', 'posteam_timeouts_remaining', 'defteam_timeouts_remaining'])
    for r in t.itertuples():
        h = r.posteam == r.home_team; two = r.two_point_attempt == 1; q, s = F.get((r.game_id, r.play_id), (None, None)); yl = int(r.yardline_100) if pd.notna(r.yardline_100) else 2
        o = dict(id=f'{r.game_id}_{int(r.play_id)}', y=y, w=int(r.week), tm=fix(r.posteam), op=fix(r.defteam), c=who(y, fix(r.posteam), int(r.week), r.home_coach if h else r.away_coach), q=int(r.qtr), t=int(r.quarter_seconds_remaining), sd=int(r.score_differential), pt=int(r.posteam_timeouts_remaining), dt=int(r.defteam_timeouts_remaining), spread=float(r.spread_line if h else -r.spread_line), total=float(r.total_line), home=int(h), out=bool(r.roof == 'outdoors'), recv=bool((r.home_opening_kickoff == 0) if h else (r.home_opening_kickoff == 1)), two=int(two), yl=yl, ok=int(r.two_point_conv_result == 'success' if two else r.extra_point_result == 'good'))
        # kind: 0 pass (sacks and scrambles too), 1 run by the quarterback, 2 any other run. A try that started as a kick from the 15 and went wrong is not a real attempt
        if two: o['kind'] = 0 if r.drop == 1 else 1 if r.rusher_player_id in qbs else 2; o['bad'] = int(yl >= 15); o['loc'] = q if isinstance(q, str) and q in 'SUP' else None; o['sn'] = int(bool(s))
        if pd.notna(r.home_score): o['fin'] = [int(r.home_score), int(r.away_score)] if h else [int(r.away_score), int(r.home_score)]
        out.append(o)
json.dump(out, open('data/twopt_past.json' if sys.argv[1:] else 'data/twopt.json', 'w')); print('tries', len(out), 'went for 2', sum(o['two'] for o in out), 'botched kicks', sum(o.get('bad', 0) for o in out))
