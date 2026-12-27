import pandas as pd,numpy as np,json
r=pd.read_csv('ld.csv');r['t']=(r.t0-r.dur).clip(1);r['dw']=np.where(r.win==1,0,np.where(r.win==.5,.5,1.));a=r[r.se>=2021]
v=pd.read_pickle('ld.pkl');v=v[v.e.notna()];B=[120,150,180,210,240,270,300,360];o=[]
for x,y in zip(B,B[1:]):
    p=a[(a.t>x)&(a.t<=y)];q=v[(v.t>x)&(v.t<=y)];o.append([x,y,len(p),round(p.to.mean(),3),len(q),round((q.e>0).mean(),3),round(q.e.mean()*100,2),round((q.e>=.01).mean(),3)])
print(o)
w=r[(r.t.between(180,240))&(r.n>=2)];
import itertools
X=np.c_[np.ones(len(w)),w.to,w.sd,w.sd>3,w.yl/100,w.dn,w.t/60,w.spread/7];b=np.linalg.lstsq(X,w.dw,rcond=None)[0];e=w.dw-X@b;V=np.linalg.inv(X.T@X)*e.var();print('real effect of calling 3:00-4:00',len(w),round(b[1]*100,2),'+-',round(V[1,1]**.5*100,2))
j=json.load(open('clock_plays.json'));j['late']=o;json.dump(j,open('clock_plays.json','w'),separators=(',',':'))
