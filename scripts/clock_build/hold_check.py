import pandas as pd,numpy as np
r=pd.read_csv('hv.csv').join(pd.concat([pd.read_csv('good.csv').set_index('i'),pd.read_csv('redo_out.csv',names=['i','R','P','u']).set_index('i')]),how='inner')
r['real']=np.where(r.k=='r',r.R,r.P);r['mix']=r.R*(1-r.u)+r.P*r.u;r['e']=(r.P-r.R)*100
print(len(r),r.gid.nunique());A=dict(n=('e','size'),games=('gid','nunique'),said=('real','mean'),won=('win','mean'))
def t(b):
    q=r.groupby(b,observed=True).agg(**A);q['gap']=q.won-q.said;return (q.round(3)).to_string()
print(t(np.where(r.sd>0,'lead',np.where(r.sd==0,'tied','down12'))));print(t(pd.cut(r.real,[0,.3,.5,.6,.7,.8,.9,.97,1.01])))
print(t([np.where(r.sd>3,'4-8',np.where(r.sd>0,'1-3','<=0')),pd.cut(r.t,[0,60,120,180,240,300])]))
s=((r.win-r.real)**2).mean();print('brier',s,'base',((r.win-r.win.mean())**2).mean())
r['side']=pd.cut(r.e,[-50,-2,-1,1,2,50]);print(r.groupby('side',observed=True).agg(n=('e','size'),threw=('k',lambda v:(v=='p').mean()),usual=('u','mean')).round(2))
# did teams that made our choice win more than those that did not, against the same expected number?
c=r[r.e.abs()>=2].copy();c['ok']=(c.k=='p')==(c.e>0);b=np.maximum(c.R,c.P);print(c.assign(d=c.win-b,b=b).groupby('ok').agg(n=('d','size'),best=('b','mean'),won=('win','mean'),d=('d','mean'),se=('d',lambda v:v.std()/len(v)**.5)).round(3))
print(r[r.se==2026].e.abs().ge(2).mean())

cs=r.assign(d=r.win-r.real).groupby('gid').d.agg(['sum','size']);print('gap',cs['sum'].sum()/cs['size'].sum(),'se by game',(((cs['sum']-cs['size']*cs['sum'].sum()/cs['size'].sum())**2).sum())**.5/cs['size'].sum())
q=r[r.sd.between(1,3)&r.t.between(121,240)];cs=q.assign(d=q.win-q.real).groupby('gid').d.agg(['sum','size']);print('worst group',cs['sum'].sum()/cs['size'].sum(),'se',(((cs['sum']-cs['size']*cs['sum'].sum()/cs['size'].sum())**2).sum())**.5/cs['size'].sum(),len(q),len(cs))
