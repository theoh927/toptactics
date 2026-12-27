# Every 3rd and 4th down with 1 to 3 yards to go this season, so a call can show how the defense and the offense have done in the same spot, by kind of play.
# Also when a team used its timeouts, for 4th downs in the last 5:00. Sneak flags: FTN Data via nflverse, CC BY-SA 4.0, so short.json is shared under that licence too.
# short.json: p = [week, offense, defense, down, to go, kind, made it, yards from the end zone], kind 0 pass (sacks and scrambles too), 1 QB sneak, 2 any other run, 3 a run nobody has charted yet
import pandas as pd, json, os
L = {'LA': 'LAR'}; fix = lambda t: L.get(t, t)
d = pd.read_csv('data/pbp.csv.gz', low_memory=False)
p = d[d.play_type.isin(['run', 'pass']) & (d.two_point_attempt != 1) & d.posteam.notna() & d.down.isin([3, 4]) & d.ydstogo.between(1, 3)]
S = {}
if os.path.exists('data/ftn.csv'):
    f = pd.read_csv('data/ftn.csv', low_memory=False, usecols=['nflverse_game_id', 'nflverse_play_id', 'is_qb_sneak'])
    S = dict(zip(zip(f.nflverse_game_id, f.nflverse_play_id), f.is_qb_sneak.astype(str).str.lower().isin(['true', '1', '1.0'])))
rows = []
for r in p.itertuples():
    ok = int(r.first_down == 1 or r.touchdown == 1 and r.td_team == r.posteam); s = S.get((r.game_id, r.play_id))
    kind = 1 if s else 0 if r.qb_dropback == 1 or r.play_type == 'pass' else 3 if s is None else 2
    rows.append([int(r.week), fix(r.posteam), fix(r.defteam), int(r.down), int(r.ydstogo), kind, ok, int(r.yardline_100)])
# timeouts used in the second half before each late 4th down: [quarter, clock, 1 if it was a lost challenge]
T = {}; to = d[(d.timeout == 1) & d.timeout_team.notna() & d.qtr.between(3, 4)]; by = {k: v for k, v in to.groupby('game_id')}
for r in d[(d.down == 4) & (d.qtr == 4) & (d.quarter_seconds_remaining <= 300) & d.posteam.notna()].itertuples():
    x = by.get(r.game_id)
    if x is None: continue
    u = [[int(z.qtr), int(z.quarter_seconds_remaining), int('challenged' in str(z.desc).lower())] for z in x[(x.index < r.Index) & (x.timeout_team == r.defteam)].itertuples()]
    if u and len(u) == 3 - r.defteam_timeouts_remaining: T[f'{r.game_id}_{int(r.play_id)}'] = u
json.dump({'week': int(d.week.max()), 'p': rows, 'to': T}, open('short.json', 'w'), separators=(',', ':'))
print('short yardage plays', len(rows), 'uncharted runs', sum(r[5] == 3 for r in rows), 'late 4th downs with timeouts', len(T), os.path.getsize('short.json'))
