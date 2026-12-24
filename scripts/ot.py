# every overtime played with both teams guaranteed the ball: playoffs since 2022, regular season since 2025
import json, os, sys
import pandas as pd
F = 'scripts/ot_history.json'
C = 'game_id season season_type week qtr home_team away_team posteam total_home_score total_away_score fixed_drive fixed_drive_result two_point_attempt extra_point_attempt two_point_conv_result yardline_100 down home_score away_score play_id'.split()
def games(path):
    d = pd.read_csv(path, usecols=C, low_memory=False).sort_values(['game_id', 'play_id'])
    d = d[(d.qtr >= 5) & ((d.season >= 2025) | ((d.season_type == 'POST') & (d.season >= 2022)))]
    out = []
    for g, x in d.groupby('game_id'):
        s = x[x.down.notna() & x.posteam.notna()]
        if not len(s): continue
        dr = s.groupby('fixed_drive').agg(tm=('posteam', 'first'), res=('fixed_drive_result', 'first'))
        a = x.iloc[0]; f = dr.tm.iloc[0]; hs, as_ = int(a.home_score), int(a.away_score)
        w = 'tie' if hs == as_ else 'first' if (f == a.home_team) == (hs > as_) else 'second'
        t = x[x.two_point_attempt == 1]
        out.append(dict(y=int(a.season), w=int(a.week), p=int(a.season_type == 'POST'), g=f'{a.away_team} at {a.home_team}', f=f, s=a.away_team if f == a.home_team else a.home_team, win=w, d=[[r.tm, r.res] for r in dr.itertuples()],
                        two=[t.posteam.iloc[0], int(t.two_point_conv_result.iloc[0] == 'success')] if len(t) else None, fin=[as_, hs]))
    return out
if __name__ == '__main__':
    if len(sys.argv) > 1: json.dump([g for p in sys.argv[1:] for g in games(p)], open(F, 'w'), separators=(',', ':'))
    else:
        a = json.load(open(F)) + games('data/pbp.csv.gz'); json.dump(a, open('otgames.json', 'w'), separators=(',', ':')); print(len(a), 'overtime games')
