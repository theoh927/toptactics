import pandas as pd,numpy as np
r=pd.read_csv('ld.csv').join(pd.concat([pd.read_csv(f'ld{i}.csv',names=['k','t','wait','tout','real']) for i in(0,1)]).set_index('k'));r['dw']=np.where(r.win==1,0,np.where(r.win==.5,.5,1.));r['e']=r.tout-r.wait
b=pd.cut(r.t,[0,60,90,120,150,180,210,240,270,300,360,420,480])
print('calibration');print(r.groupby(b,observed=True).agg(n=('e','size'),pred=('real','mean'),won=('dw','mean'),called=('to','mean'),best_to=('e',lambda v:(v>0).mean()),clear_to=('e',lambda v:(v>.01).mean()),clear_wait=('e',lambda v:(v<-.01).mean()),edge=('e',lambda v:v.abs().mean()*100)).round(3))
print(r.groupby(pd.cut(r.real,[-.01,.02,.05,.1,.2,.3,.5,1])).agg(n=('e','size'),pred=('real','mean'),won=('dw','mean')).round(3))
for a,bb in((121,180),(181,240),(241,300),(301,480)):
    x=r[r.t.between(a,bb)];print(a,bb);print(x.groupby(['n',np.where(x.sd<=3,'1-3','4-8')]).agg(k=('e','size'),called=('to','mean'),best=('e',lambda v:(v>0).mean()),e=('e',lambda v:v.mean()*100)).round(2))
r.to_pickle('ld.pkl')
