import pandas as pd,numpy as np,json
d=pd.read_pickle('pc.pkl');g=d.groupby('game_id')
for k in('w','posteam','quarter_seconds_remaining','play_type','fixed_drive','timeout','half_seconds_remaining','qtr'): d['n_'+k]=g[k].shift(-1)
half=lambda q:(q>2)*1
d['dur']=d.e-d.w;d['off_clock']=np.where(half(d.qtr)==half(d.n_qtr),d.half_seconds_remaining-d.n_half_seconds_remaining,np.nan)
H=d[(d.half_seconds_remaining<=120)&(d.half_seconds_remaining>4)&d.qtr.isin([2,4])&((d.qtr==2)|(d.score_differential.between(-16,0)))&d.play_type.isin(['run','pass'])&(d.penalty!=1)]
print(len(H),H.play_type.value_counts().to_dict())
P=H[(H.play_type=='pass')&(H.qb_spike!=1)];R=H[(H.play_type=='run')]
print('pass inc',P.incomplete_pass.mean(),'int',P.interception.mean(),'oob|c',P[P.incomplete_pass!=1].out_of_bounds.mean(),'gain|c',P[P.incomplete_pass!=1].yards_gained.describe().round(1).to_dict())
P=P.assign(z=pd.cut(P.yardline_100,[0,5,10,20,35,50,99]));print(P.groupby('z',observed=True).agg(n=('epa','size'),inc=('incomplete_pass','mean'),i=('interception','mean'),td=('touchdown','mean'),oob=('out_of_bounds','mean'),y=('yards_gained','mean'),dur=('dur','median')).round(3))
R=R.assign(z=pd.cut(R.yardline_100,[0,5,10,20,35,50,99]));print(R.groupby('z',observed=True).agg(n=('epa','size'),td=('touchdown','mean'),oob=('out_of_bounds','mean'),y=('yards_gained','mean'),dur=('dur','median'),fum=('fumble_lost','mean')).round(3))
# gap after a play that left the clock running, next snap same team no timeout
C=d[d.qtr.isin([2,4])&d.play_type.isin(['run','pass'])&(d.incomplete_pass!=1)&(d.out_of_bounds!=1)&(d.penalty!=1)&(d.touchdown!=1)&(d.n_posteam==d.posteam)&d.n_play_type.isin(['run','pass','qb_spike'])&d.e.notna()&(d.half_seconds_remaining<=120)&((d.qtr==2)|(d.score_differential.between(-16,-1)))].copy()
C['gap']=C.n_w-C.e;sp=C.n_play_type=='qb_spike'
print('n',len(C),'spikes',sp.sum())
for nm,m in{'snap':~sp,'spike':sp}.items():
    x=C[m];print(nm);print(x.groupby([ 'qtr',pd.cut(x.half_seconds_remaining,[0,20,30,45,60,90,120])],observed=True).agg(n=('gap','size'),g25=('gap',lambda v:v.quantile(.25)),g50=('gap','median'),g75=('gap',lambda v:v.quantile(.75)),clk=('off_clock','median')).round(1))
x=C[~sp];print('gap by gain',x[x.half_seconds_remaining<=60].groupby(pd.cut(x.yards_gained,[-20,3,8,15,25,80]),observed=True).gap.median())
# how 1st half offenses behave: runs share, timeouts
o=d[(d.qtr==2)&(d.half_seconds_remaining<=60)&d.play_type.isin(['run','pass'])&d.yardline_100.between(10,60)]
print('run share <1:00, opp 10-60 by TOs',o.groupby('posteam_timeouts_remaining').rush.agg(['mean','size']).round(3))
