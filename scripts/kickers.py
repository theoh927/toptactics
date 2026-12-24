# Field goals by kicker since 2019, and who kicked for each team each week this season.
import json, sys
import pandas as pd
H = 'scripts/kick_history.json'
C = 'season week posteam roof play_type field_goal_result kick_distance kicker_player_id kicker_player_name extra_point_attempt game_id play_id'.split()
def rows(p):
    d = pd.read_csv(p, usecols=C, low_memory=False); return d[d.kicker_player_id.notna()].sort_values(['week', 'game_id', 'play_id'])
def kicks(d):
    d = d[(d.play_type == 'field_goal') & d.kick_distance.notna() & d.field_goal_result.notna()]
    return [[r.kicker_player_id, r.kicker_player_name, int(r.season) * 100 + int(r.week), int(r.kick_distance), int(r.field_goal_result == 'made'), int(r.roof == 'outdoors')] for r in d.itertuples()]
if len(sys.argv) > 1:
    json.dump([k for p in sys.argv[1:] for k in kicks(rows(p))], open(H, 'w'), separators=(',', ':'))
else:
    d = rows('data/pbp.csv.gz'); g = {}; act = {}
    for r in d[(d.play_type == 'field_goal') | (d.extra_point_attempt == 1)].itertuples():
        t = {'LA': 'LAR'}.get(r.posteam, r.posteam); g.setdefault(t, {})[int(r.week)] = r.kicker_player_id; act[r.kicker_player_id] = r.kicker_player_name
    K = {i: {'n': n, 'a': []} for i, n in act.items()}
    for i, n, *a in json.load(open(H)) + kicks(d):
        if i in K: K[i]['a'].append(a)
    assert len(K) > 20
    json.dump({'k': K, 'g': g}, open('kickers.json', 'w'), separators=(',', ':')); print('kickers', len(K), sum(len(v['a']) for v in K.values()))
