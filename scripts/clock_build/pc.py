import pandas as pd,numpy as np
c='game_id season week season_type play_id qtr quarter_seconds_remaining half_seconds_remaining time_of_day end_clock_time posteam defteam home_team away_team down ydstogo yardline_100 desc play_type timeout timeout_team penalty penalty_type penalty_team out_of_bounds incomplete_pass posteam_timeouts_remaining defteam_timeouts_remaining score_differential touchdown yards_gained no_huddle spread_line total_line roof home_opening_kickoff home_score away_score pass rush qb_spike qb_kneel fixed_drive fixed_drive_result epa success field_goal_result interception fumble_lost'.split()
L=[]
for y in range(2018,2027):
    d=pd.read_parquet(f'data/p{y}.parquet',columns=c);L.append(d);print(y,d.end_clock_time.notna().mean().round(3),d.time_of_day.notna().mean().round(3))
d=pd.concat(L,ignore_index=True)
for a,b in(('time_of_day','w'),('end_clock_time','e')): d[b]=pd.to_datetime(d[a],errors='coerce',utc=True,format='ISO8601').astype('datetime64[ms, UTC]').astype('int64')/1000; d.loc[d[a].isna(),b]=np.nan
g=d.groupby('game_id')
for k in('e','w','play_type','incomplete_pass','penalty','timeout','posteam','quarter_seconds_remaining','desc','qtr','out_of_bounds'): d['p_'+k]=g[k].shift(1)
d['since']=d.w-d.p_e
d.to_pickle('pc.pkl')
s=d[d.play_type.isin(['run','pass'])&d.p_play_type.isin(['run','pass'])&(d.posteam==d.p_posteam)&(d.p_penalty!=1)&(d.qtr<=4)]
print(s.groupby('season').since.describe(percentiles=[.05,.25,.5,.75,.95,.99]).round(1))
print(np.histogram(s.since[(s.season>=2024)],bins=[-50,0,5,10,15,20,25,30,35,38,40,41,42,43,45,50,60,1000]))
z=d[(d.penalty_type=='Delay of Game')&d.p_play_type.isin(['run','pass'])&(d.p_penalty!=1)&(d.season>=2022)&(d.play_type=='no_play')];print('delay flags since prev end');print(z.groupby('season').since.describe().round(1));print(np.histogram(z.since,bins=[-50,20,30,35,38,40,41,42,43,45,50,60,1000]))
t=d[(d.timeout==1)&~d.desc.str.contains('challeng',case=False,na=False)&d.p_play_type.isin(['run','pass'])&(d.half_seconds_remaining>300)&(d.season>=2021)&(d.qtr<=4)]
nx=g.posteam.shift(-1);t=t.assign(off=t.timeout_team==nx.loc[t.index]);print(len(t),t.since.notna().mean());print(t.groupby(['season','off']).since.describe().round(1))
for o in(True,False): print(o,np.histogram(t.since[t.off==o],bins=[-50,10,20,25,30,33,35,37,40,42,45,50,60,1000]))
