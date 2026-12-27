import pandas as pd,numpy as np,statsmodels.api as sm
D=pd.read_pickle('/tmp/R.pkl');D=D[~D.kn&D.to.notna()&D.dto.notna()&(D.t>=12)].reset_index(drop=True)
D['oTD']=(D.own>=6).astype(int);D['oFG']=((D.own>0)&(D.own<6)).astype(int);D['xS']=(D.opp>0).astype(int);D['xTD']=(D.opp>=6).astype(int);print(len(D),D[['oTD','oFG','xS','xTD']].mean().round(3).to_dict())
D['ds']=D.yl-35  # yards to a 52-53 yard kick
def F(d,v):
    lt=np.log(d.t);need=np.maximum(d.yl-37,0);eff=d.t+12*d.to
    M={'lin':dict(t=d.t,yl=d.yl,to=d.to,dto=d.dto,i=d.imp),
     'log':dict(lt=lt,yl=d.yl,to=d.to,dto=d.dto,i=d.imp),
     'pace':dict(lt=lt,pc=need/np.sqrt(d.t+8*d.to),yl=d.yl,to=d.to,dto=d.dto,i=d.imp),
     'pace2':dict(lt=lt,t=d.t/60,pc=need/np.sqrt(d.t+8*d.to),yl=d.yl,to=d.to,dto=d.dto,i=d.imp),
     'xlin':dict(lt=lt,t=d.t/60,yl=d.yl,dto=d.dto,i=d.oimp),'xx':dict(lt=lt,t=d.t/60,yl=d.yl,dto=d.dto,dt=d.dto*d.t/60,i=d.oimp)}[v]
    return sm.add_constant(pd.DataFrame(M),has_constant='add')
def cv(t,v):
    p=np.zeros(len(D))
    for y in D.y.unique(): a=D.y!=y;p[~a]=sm.Logit(D[t][a],F(D[a],v)).fit(disp=0).predict(F(D[~a],v))
    q=D[t];return p,-(q*np.log(p)+(1-q)*np.log(1-p)).mean()
for t in('oTD','oFG'):
    D['any']=D.oTD+D.oFG;print(t,{v:round(cv(t,v)[1],5) for v in('lin','log','pace','pace2')})
print('any',{v:round(cv('any',v)[1],5) for v in('lin','log','pace','pace2')});print('xS',{v:round(cv('xS',v)[1],5) for v in('lin','log','xlin','xx')})
D['pa']=cv('any','pace2')[0];D['px']=cv('xS','xlin')[0];D['pt']=cv('oTD','pace2')[0]
T=pd.cut(D.t,[11,30,50,75,100,125]);Y=pd.cut(D.yl,[29,50,65,78,99])
z=D.groupby([Y,T],observed=True).agg(n=('any','size'),said=('pa','mean'),real=('any','mean'),tds=('pt','mean'),td=('oTD','mean'),xs=('px','mean'),x=('xS','mean')).round(3);print(z.to_string())
print(D.groupby(['to'])[['pa','any']].mean().round(3).T);print(D.groupby(['dto'])[['px','xS']].mean().round(3).T)
P=pd.read_pickle('/tmp/P.pkl');P=P[P.t<=300];print(P.groupby(pd.cut(P.yl,[34,45,55,65,75,85,99])).agg(n=('nyl','size'),nyl=('nyl','mean'),med=('nyl','median'),el=('t',lambda x:(x-P.loc[x.index,'nt']).median())).round(1))
