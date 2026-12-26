import pandas as pd,numpy as np,glob,warnings;warnings.filterwarnings('ignore')
import pyarrow.parquet as pq
c=['season','week','game_id','play_id','qtr','posteam','defteam','home_team','spread_line','total_line','roof','temp','wind','weather','down','ydstogo','yardline_100','play_type','pass','rush','epa','success','yards_gained','touchdown','td_team','two_point_attempt','two_point_conv_result','qb_kneel','qb_spike','goal_to_go','penalty','first_down']
D=[]
for y in range(2015,2027):
    f=f'/tmp/pbp/p{y}.parquet';h=set(pq.read_schema(f).names);D.append(pd.read_parquet(f,columns=[x for x in c if x in h]))
d=pd.concat(D,ignore_index=True);d=d[d.posteam.notna()]
# season-to-date quality before this game, shrunk toward league average with last season as the prior
n=d[(d.down.notna())&((d['pass']==1)|(d.rush==1))&d.epa.notna()].copy()
n['gl']=((n.yardline_100<=5)|(n.ydstogo<=2)).astype(int)
def rate(df,who,col,K):
    g=df.groupby(['season',who,'week'])[col].agg(['sum','count']).reset_index().sort_values('week')
    g['cs']=g.groupby(['season',who])['sum'].cumsum()-g['sum'];g['cn']=g.groupby(['season',who])['count'].cumsum()-g['count']
    L=df.groupby('season')[col].mean();p=df.groupby(['season',who])[col].agg(['sum','count']).reset_index();p['season']+=1
    g=g.merge(p,on=['season',who],how='left',suffixes=('','_p'));m=g.season.map(L)
    prior=(g.sum_p-g.count_p*m)/(g.count_p+K)*.5;prior=prior.fillna(0)
    g['v']=(g.cs-g.cn*m+K*prior)/(g.cn+K);return g[['season',who,'week','v']]
for nm,col,df,K in(('epa','epa',n,300),('pass','epa',n[n['pass']==1],250),('run','epa',n[n.rush==1],250),('sy','success',n[n.gl==1],80)):
    for who,s in(('posteam','o'),('defteam','d')):
        r=rate(df,who,col,K).rename(columns={'v':f'{s}_{nm}'});d=d.merge(r,on=['season',who,'week'],how='left')
d['fav']=np.where(d.posteam==d.home_team,d.spread_line,-d.spread_line);d['imp']=(d.total_line+d.fav)/2;d['home']=(d.posteam==d.home_team).astype(int)
d['out']=(~d.roof.isin(['dome','closed'])).astype(int);w=d.weather.fillna('').str.lower()
d['wet']=((w.str.contains('rain|shower|snow|drizzle|sleet|flurr|storm'))&~w.str.contains('0% chance|no rain|chance of rain')&(d.out==1)).astype(int)
d['wnd']=np.where(d.out==1,d.wind.fillna(d.wind.median()),0);d['cold']=np.where((d.out==1)&(d.temp<=32),1,0);d['tmp']=np.where(d.out==1,d.temp.fillna(60),70)
t=d[d.two_point_conv_result.notna()].copy();t['s']=(t.two_point_conv_result=='success').astype(int);t['two']=1
g=d[(d.down.isin([3,4]))&(d.goal_to_go==1)&(d.yardline_100<=3)&((d['pass']==1)|(d.rush==1))&(d.qb_kneel!=1)&(d.two_point_attempt!=1)&(d.penalty!=1)].copy();g['s']=((g.touchdown==1)&(g.td_team==g.posteam)).astype(int);g['two']=0
t['yl']=2;g['yl']=g.yardline_100
pd.concat([t,g]).to_pickle('/home/claude/tries.pkl');print(len(t),t.s.mean(),len(g),g.groupby('yl').s.agg(['size','mean']))
print(t[['wind','temp','weather','o_epa','d_epa']].isna().mean())
V=['fav','imp','o_epa','d_epa','o_pass','d_pass','o_run','d_run','o_sy','d_sy','wet','wnd','cold','out','home']
def fit(X,y,l=0):
    X=np.c_[np.ones(len(X)),X];b=np.zeros(X.shape[1]);P=np.eye(len(b))*l;P[0,0]=0
    for _ in range(40):p=1/(1+np.exp(-X@b));H=(X*(p*(1-p))[:,None]).T@X+P+1e-9*np.eye(len(b));b+=np.linalg.solve(H,X.T@(y-p)-P@b)
    return b,np.sqrt(np.diag(np.linalg.inv(H)))
print('\neach on its own: change in success chance per typical step (1 sd; yes/no for wet, cold, outdoors, home), +- 1 se.   REAL TRIES | 3rd/4th & goal from the 1-3')
for v in V:
    o=[]
    for x in(t,g):
        z=x[x[v].notna()];sd=1 if z[v].nunique()<=2 else z[v].std();X=(z[[v]].values-z[v].mean())/sd
        if x is g:X=np.c_[X,(z.yl==1),(z.yl==2),(z.down==4)].astype(float)
        b,s=fit(X.astype(float),z.s.values);o.append('%+5.1f ±%.1f'%(25*b[1],25*s[1]))
    print('%-7s'%v,o[0],' | ',o[1],'  n yes',int(t[v].sum()) if t[v].nunique()<=2 else '')
for v in('wet','cold'):print(v,t.groupby(v).s.agg(['size','mean']).round(3).to_dict())
print(t.assign(b=pd.cut(t.wnd,[-1,0,7,14,60])).groupby('b').s.agg(['size','mean']).round(3))
print(t.assign(b=pd.qcut(t.o_epa,4)).groupby('b').s.agg(['size','mean']).round(3));print(t.assign(b=pd.qcut(t.d_epa,4)).groupby('b').s.agg(['size','mean']).round(3))
