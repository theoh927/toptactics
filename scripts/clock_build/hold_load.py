import pandas as pd,numpy as np
c='game_id season week season_type play_id qtr quarter_seconds_remaining half_seconds_remaining time_of_day end_clock_time posteam defteam home_team away_team down ydstogo yardline_100 desc play_type timeout timeout_team penalty out_of_bounds incomplete_pass posteam_timeouts_remaining defteam_timeouts_remaining score_differential touchdown yards_gained spread_line total_line roof home_opening_kickoff home_score away_score qb_dropback qb_scramble qb_spike qb_kneel fixed_drive interception fumble_lost safety sack air_yards pass_length'.split()
d=pd.concat([pd.read_parquet(f'p{y}.parquet',columns=c) for y in range(2016,2027)],ignore_index=True)
d=d[d.season_type.isin(['REG','POST'])].reset_index(drop=True)
for a,b in(('time_of_day','w'),('end_clock_time','e')):
    x=pd.to_datetime(d[a],errors='coerce',utc=True,format='ISO8601');d[b]=(x-pd.Timestamp('2015-01-01',tz='UTC')).dt.total_seconds()
g=d.groupby('game_id')
for k in('e','w','play_type','incomplete_pass','out_of_bounds','penalty','touchdown','interception','fumble_lost','timeout','posteam','quarter_seconds_remaining','desc','qtr','qb_spike'): d['p_'+k]=g[k].shift(1)
d.to_pickle('d.pkl')
