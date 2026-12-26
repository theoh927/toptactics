# 2-point success: does quality or weather predict on seasons left out?
import pandas as pd,numpy as np,json,subprocess
a=pd.read_pickle('/home/claude/tries.pkl').reset_index(drop=True)
a['gt1']=(a.two==0)*(a.yl==1)*1.;a['gt2']=(a.two==0)*(a.yl==2)*1.;a['gt3']=(a.two==0)*(a.yl==3)*1.;a['g4']=((a.two==0)&(a.down==4))*1.
a['tot']=a.total_line-45;a['deep']=0
for v in('o_epa','d_epa','o_pass','d_pass','o_run','d_run','o_sy','d_sy'):a[v]=a[v].fillna(0)
base=['gt1','gt2','gt3','g4']
S={'flat':[], 'spread+total':['fav','tot'],'offense+defense':['o_epa','d_epa'],'spread+total+off+def':['fav','tot','o_epa','d_epa'],'pass/run split':['o_pass','d_pass','o_run','d_run'],'spread+total+def':['fav','tot','d_epa'],'short yardage':['o_sy','d_sy'],'spread+total+weather':['fav','tot','wet','wnd','cold'],'all':['fav','tot','o_epa','d_epa','wet','wnd','cold'],'spread+total+home':['fav','tot','home']}
def fit(X,y,l):
    b=np.zeros(X.shape[1]);P=np.eye(len(b))*l;P[:5,:5]=0
    for _ in range(40):
        p=1/(1+np.exp(-X@b));H=(X*(p*(1-p))[:,None]).T@X+P+1e-9*np.eye(len(b));b+=np.linalg.solve(H,X.T@(y-p)-P@b)
    return b,np.sqrt(np.diag(np.linalg.inv(H)))
T=(a.two==1).values;y=a.s.values.astype(float);out={}
for n,V in S.items():
    sd=[1 if a[v].nunique()<=2 else a[v].std() for v in V]
    X=np.c_[np.ones(len(a)),a[base].values,*( [(a[v]-(0 if a[v].nunique()<=2 else a[v][T].mean()))/s for v,s in zip(V,sd)])].astype(float)
    p=np.zeros(len(a))
    for s in a.season.unique():
        k=(a.season!=s).values;b,_=fit(X[k],y[k],20);p[~k]=1/(1+np.exp(-X[~k]@b))
    l=-(y*np.log(p)+(1-y)*np.log(1-p));out[n]=l
    b,se=fit(X,y,20);d=(l-out['flat'])[T];g=pd.Series(d).groupby(a.season[T].values).sum()
    print('%-24s tries: gain vs flat %+.2f (z %.1f, better in %d of 12 seasons)  spread of predictions %.3f-%.3f | %s'%(n,-d.sum(),-d.sum()/(d.std()*len(d)**.5+1e-9),(g<0).sum(),*np.quantile(p[T],[.05,.95]),' '.join('%s %+.1f±%.1f'%(v,25*b[5+i],25*se[5+i]) for i,v in enumerate(V))))
a[T][['fav','total_line','s']].astype(float).to_json('/home/claude/tp.json',orient='values')
