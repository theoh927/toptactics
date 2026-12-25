# Each quarterback's passing before each week: points added per pass play against the league, pulled toward a weak backup when he has little history.
# qb_history.json holds where everyone stood at the end of last season. Older games fade (5% a game).
import json, pandas as pd
K, PRIOR, DECAY, MID = 200, -.05, .95, -.006
d = pd.read_csv('data/pbp.csv.gz', low_memory=False, usecols='week game_id game_date posteam pass play_type qb_spike epa passer_player_id passer_player_name'.split())
d = d[(d['pass'] == 1) & (d.play_type != 'no_play') & (d.qb_spike != 1) & d.epa.notna() & d.passer_player_id.notna()]; m = d.epa.mean(); C = json.load(open('scripts/qb_history.json')); out = {}
rate = lambda q: round((C.get(q, [0, 0])[1] + K * PRIOR) / (C.get(q, [0, 0])[0] + K) - MID, 3)
for (dt, w, g, q), x in d.groupby(['game_date', 'week', 'game_id', 'passer_player_id'], sort=True):
    k = x.posteam.iloc[0] + '|' + x.passer_player_name.iloc[0]; o = out.setdefault(k, {}); o.setdefault(int(w), rate(q))
    a, b = C.get(q, [0, 0]); C[q] = [a * DECAY + len(x), b * DECAY + x.epa.sum() - m * len(x)]; o[int(w) + 1] = rate(q)
json.dump({'none': round(PRIOR - MID, 3), 'q': out}, open('qbs.json', 'w'), separators=(',', ':')); print('quarterbacks', len(out), 'PHI', {k: v for k, v in out.items() if k.startswith('PHI')})
