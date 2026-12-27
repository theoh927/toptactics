import pandas as pd,numpy as np
d=pd.read_pickle('d.pkl')
real=d.play_type.isin(['run','pass'])
m=real&d.p_play_type.isin(['run','pass'])&(d.posteam==d.p_posteam)&(d.qtr==d.p_qtr)&(d.p_incomplete_pass!=1)&(d.p_out_of_bounds!=1)&(d.p_penalty!=1)&(d.p_touchdown!=1)&(d.p_interception!=1)&(d.p_fumble_lost!=1)&(d.p_qb_spike!=1)&(d.season>=2022)&~d.p_desc.str.contains('REVERSED|challenged|njur',na=False)&(d.qtr==4)
x=d[m].copy();x['wall']=x.w-x.p_w;x['ran']=x.p_quarter_seconds_remaining-x.quarter_seconds_remaining;x['left']=42-(x.w-x.p_e)
print('clean share',((x.wall-x.ran).abs()<=8).mean(),x.left.notna().mean())
x=x[((x.wall-x.ran).abs()<=8)&x.left.between(-6,38)];x['left']=x.left.clip(lower=0)
# the two-minute warning: snaps that beat it or wait for it
q=x.quarter_seconds_remaining
x['sdb']=pd.cut(x.score_differential,[-60,-9,-1,0,3,8,16,60]);x['tb']=pd.cut(q,[0,120,300,480,900])
print(x.pivot_table(index='sdb',columns='tb',values='left',aggfunc=['median','mean','size'],observed=True).round(1))
z=x[x.score_differential.between(1,16)&q.between(8,480)];print(z.left.describe(percentiles=[.1,.25,.5,.75,.9]))
print('share snapped with 10+ left',(z.left>=10).mean(),z.groupby('season').left.agg(['mean','median','size']))
z=z.assign(t2=pd.cut(z.quarter_seconds_remaining,[0,125,300,480]),early=(z.left>=10)*1.)
base=z.groupby(['t2',pd.cut(z.score_differential,[0,8,16])],observed=True).left.transform('mean');z['adj']=z.left-base
t=z.groupby(['season','posteam']).agg(n=('left','size'),left=('left','mean'),adj=('adj','mean'),early=('early','mean')).reset_index()
print(t.n.describe());
# does it hold: odd against even weeks in a season, and one year to the next
h=z.assign(o=z.week%2).groupby(['season','posteam','o']).agg(a=('adj','mean'),n=('adj','size')).unstack('o');h=h[(h['n']>=10).all(axis=1)];print('split half r',h['a'].corr().iloc[0,1],len(h))
a=t.merge(t.assign(season=t.season+1),on=['season','posteam']);a=a[(a.n_x>=20)&(a.n_y>=20)];print('year to year r',a.adj_x.corr(a.adj_y),len(a))
print(t[t.season==2026].sort_values('left').round(2).to_string())
z.to_pickle('hab.pkl')
