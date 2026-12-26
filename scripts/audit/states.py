import pandas as pd,numpy as np
c=['season','week','game_id','play_id','qtr','posteam','defteam','home_team','score_differential','game_seconds_remaining','half_seconds_remaining','result','spread_line','total_line','yardline_100','fixed_drive','fixed_drive_result','down','ydstogo','posteam_timeouts_remaining','defteam_timeouts_remaining','roof','play_type','wp','vegas_wp','two_point_conv_result','fourth_down_converted','fourth_down_failed','goal_to_go']
d=pd.concat([pd.read_parquet(f'/tmp/pbp/p{y}.parquet',columns=c) for y in range(2015,2027)])
d=d[d.result.notna()&d.posteam.notna()&d.down.notna()&(d.qtr<=4)&d.score_differential.notna()&d.yardline_100.notna()].sort_values(['game_id','play_id'],kind='stable')
f=d.groupby(['game_id','fixed_drive'],sort=False).first().reset_index()[['game_id','fixed_drive','game_seconds_remaining','yardline_100','posteam','score_differential']]
n=f.groupby('game_id').shift(-1);f['ng']=n.game_seconds_remaining;f['nyl']=n.yardline_100;f['npos']=n.posteam
d=d.merge(f[['game_id','fixed_drive','ng','nyl','npos']],on=['game_id','fixed_drive'],how='left')
h=d.posteam==d.home_team
m=np.where(h,d.result,-d.result);d['w']=np.where(m>0,1,np.where(m==0,.5,0));d['sp']=np.where(h,d.spread_line,-d.spread_line);d['home']=h.astype(int)
d['r']=d.fixed_drive_result.map({'Touchdown':1,'Field goal':2,'Opp touchdown':3,'Safety':4}).fillna(0).astype(int)
d['same']=(d.npos==d.posteam)
d=d.reset_index(drop=True);d.to_pickle('/home/claude/st.pkl')
q=d[(d.qtr>=3)&(d.down==1)];print(len(d),len(q),q.r.value_counts(normalize=True).to_dict());print((q[q.r==0].same).mean(),q.ng.isna().mean())
