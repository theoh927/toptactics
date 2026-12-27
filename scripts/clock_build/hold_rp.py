import pandas as pd,numpy as np
d=pd.read_pickle('d.pkl')
d['k']=np.where(d.qb_dropback==1,'p',np.where(d.play_type=='run','r',None));d.loc[(d.qb_kneel==1)|(d.qb_spike==1),'k']=None
d.loc[d.play_type=='no_play','k']=None
d['pen']=(d.penalty==1)
x=d[(d.qtr==4)&d.k.notna()&d.down.isin([1,2,3])&d.spread_line.notna()].copy()
x['t']=x.quarter_seconds_remaining;x['b']=np.select([x.ydstogo<=3,x.ydstogo<=7,x.ydstogo<=12],[0,1,2],3)
x['z']=np.select([x.yardline_100<=10,x.yardline_100<=20,x.yardline_100<=40],[0,1,2],3)
x['conv']=((x.yards_gained>=x.ydstogo)|(x.touchdown==1))&(x.interception!=1)&(x.fumble_lost!=1)
x['inb']=(x.incomplete_pass!=1)&(x.out_of_bounds!=1)
x['sit']=np.select([x.score_differential.between(1,8),x.score_differential==0,x.score_differential.between(-2,-1)],['lead','tied','d12'],'o')
L=x[(x.t<=300)&(x.sit!='o')&~x.pen]
print(L.groupby(['sit','k']).size())
print(L.groupby(['sit','down','b','k']).agg(n=('conv','size'),conv=('conv','mean'),y=('yards_gained','mean'),inb=('inb','mean'),to=('interception','mean')).round(3).unstack('k').to_string())
# is the league-wide rate a fair stand-in? 3rd down, all of the game vs late with a lead
a=d[d.k.notna()&(d.penalty!=1)&(d.down==3)&(d.qtr<=4)].copy();a['b']=np.select([a.ydstogo<=3,a.ydstogo<=7,a.ydstogo<=12],[0,1,2],3);a['conv']=(a.yards_gained>=a.ydstogo)&(a.interception!=1)&(a.fumble_lost!=1)
print(a.groupby(['b','k']).conv.agg(['size','mean']).round(3).unstack())
print('usual pass rate, lead <=300 by def timeouts');print(x[(x.t<=300)&(x.sit=='lead')].assign(tb=lambda v:pd.cut(v.t,[0,120,180,240,300])).groupby(['down','tb','defteam_timeouts_remaining'],observed=True).k.agg(n='size',p=lambda s:(s=='p').mean()).round(2).unstack().to_string())
x.to_pickle('rp.pkl')
