# how often real defenses call a timeout here: trailing by 1 to 8, clock running after an in-bounds play, 4th quarter, 2021 on
import pandas as pd,numpy as np,json
r=pd.read_csv('ld.csv');r=r[r.se>=2021];r['t']=(r.t0-r.dur).clip(1)
K=[60,90,118,122,135,150,165,180,195,210,225,240,270,300,360,420,475]
def X(t,n,sd,dn):
    t=np.asarray(t,float);B=np.zeros((len(t),len(K)));t=np.clip(t,K[0],K[-1]);i=np.clip(np.searchsorted(K,t,side='right')-1,0,len(K)-2);f=(t-np.take(K,i))/(np.take(K,i+1)-np.take(K,i));B[np.arange(len(t)),i]=1-f;B[np.arange(len(t)),i+1]+=f
    late=(t<=240)*1.
    return np.c_[B,(n==1)*1.,(n==2)*1.,(sd>=4)*late,(dn>=3)*1.,(dn==4)*1.]
y=r.to.values;M=X(r.t.values,r.n.values,r.sd.values,r.dn.values);b=np.zeros(M.shape[1]);P=np.eye(len(b))*.3
for _ in range(60):
    p=1/(1+np.exp(-M@b));W=p*(1-p);st=np.linalg.solve((M*W[:,None]).T@M+P,M.T@(y-p)-P@b);b+=st
    if abs(st).max()<1e-8:break
p=1/(1+np.exp(-M@b));print(len(r));print(pd.DataFrame(dict(p=p,y=y)).groupby(pd.cut(p,[0,.05,.1,.25,.4,.6,.75,.9,1])).agg(['size','mean']).round(3))
print(r.assign(p=p).groupby(pd.cut(r.t,K)).agg(n=('to','size'),called=('to','mean'),fit=('p','mean')).round(2))
j=json.load(open('clock_plays.json'));j['con']=dict(k=K,b=[round(float(x),3) for x in b],n=len(r));json.dump(j,open('clock_plays.json','w'),separators=(',',':'))
