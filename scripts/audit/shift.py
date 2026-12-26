import pandas as pd,numpy as np
c=['season','game_id','play_id','qtr','play_type','posteam','defteam','home_team','score_differential','game_seconds_remaining','result']
d=pd.concat([pd.read_parquet(f'/tmp/pbp/p{y}.parquet',columns=c) for y in range(2015,2027)]);d=d[d.result.notna()]
ot=set(d[d.qtr>4].game_id)
k=d[(d.play_type=='kickoff')&(d.qtr==4)].copy();k['lead']=-k.score_differential
k['fin']=np.where(k.game_id.isin(ot),0,np.where(k.defteam==k.home_team,k.result,-k.result));k['rest']=k.fin-k.lead
rng=np.random.default_rng(1)
def W(x):return (x>0)+.5*(x==0)
for lo,hi in((720,900),(480,800),(240,480),(120,240)):
  z=k[k.game_seconds_remaining.between(lo,hi)&k.lead.between(4,8)];r=z.rest.values
  f=lambda r:[W(r+a).mean() for a in(4,5,6,7,8)]
  v=f(r);B=np.array([f(rng.choice(r,len(r))) for _ in range(2000)]);D=np.diff(B,axis=1)
  be=(.943*B[:,2]+.057*B[:,1]-B[:,1])/(B[:,3]-B[:,1])
  print(lo,hi,'n',len(r),'win up 4..8',np.round(v,3),'steps',np.round(np.diff(v),3),'se',D.std(0).round(3),'| 6->7 bigger than 5->6 in %.0f%%'%(100*(D[:,2]>D[:,1]).mean()),'breakeven %.2f (%.2f-%.2f)'%(np.median(be),*np.quantile(be,[.05,.95])))
