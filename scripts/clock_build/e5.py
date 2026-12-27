import pandas as pd,numpy as np
d=pd.read_pickle('pc.pkl');d['i']=np.arange(len(d));g=d.groupby('game_id')
for k in('posteam','down','ydstogo','yardline_100','posteam_timeouts_remaining','defteam_timeouts_remaining','score_differential','play_type'): d['n_'+k]=g[k].shift(-1)
t=d[(d.timeout==1)&~d.desc.str.contains('challeng|njur',na=False)&(d.half_seconds_remaining>300)&(d.season>=2022)&(d.qtr<=4)&(d.timeout_team==d.n_posteam)&d.n_down.notna()&d.spread_line.notna()].copy()
t['num']=t.desc.str.extract(r'Timeout #(\d)')[0].astype(float)
h=(t.n_posteam==t.home_team).values
o=pd.DataFrame(dict(gid=t.game_id,se=t.season,q=t.qtr.astype(int),t=t.quarter_seconds_remaining.fillna(0).astype(int),dn=t.n_down.astype(int),ytg=t.n_ydstogo.astype(int),yl=t.n_yardline_100.astype(int),sd=t.n_score_differential.fillna(0).astype(int),n=(4-t.num).astype(int),spread=np.where(h,t.spread_line,-t.spread_line),total=t.total_line,home=h.astype(int),out=(t.roof=='outdoors').astype(int),recv=np.where(h,t.home_opening_kickoff==0,t.home_opening_kickoff==1).astype(int),since=t.since.round(1).fillna(-1)))
o.to_csv('e5.csv',index=False);print(len(o))
