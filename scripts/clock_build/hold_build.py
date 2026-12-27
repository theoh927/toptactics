# Tables for the late run or throw review (hold.json): how often runs and throws get a first down late in close games, what else happens, and how often teams throw.
import pandas as pd,numpy as np,json,sys
x=pd.read_pickle('late.pkl');upto=int(sys.argv[1]) if len(sys.argv)>1 else 2026;x=x[x.season<=upto]
x['today']=(x.cpv-5.9*x.cpn)/(x.cpn+20)
K=[1,2,3.5,6,10,15,22]
def B(v,K):
    v=np.clip(np.asarray(v,float),K[0],K[-1]);i=np.clip(np.searchsorted(K,v,side='right')-1,0,len(K)-2);f=(v-np.take(K,i))/(np.take(K,i+1)-np.take(K,i));M=np.zeros((len(v),len(K)));r=np.arange(len(v));M[r,i]=1-f;M[r,i+1]+=f;return M
def fit(X,y,P):
    b=np.zeros(X.shape[1])
    for _ in range(80):
        p=1/(1+np.exp(-X@b));W=p*(1-p);s=np.linalg.solve((X*W[:,None]).T@X+P,X.T@(y-p)-P@b);b+=s
        if abs(s).max()<1e-9:break
    return b
def smooth(n,l):  # neighbours stay close
    D=np.diff(np.eye(n),2,axis=0);return l*D.T@D
o={'k':K,'c':{},'s':{},'f':{}}
Z=lambda z:np.column_stack([B(z.ydstogo,K),(z.yardline_100<=20)*1.,(z.yardline_100<=10)*1.,(z.down==3)*1.,z.sp/7,z.today,z.rain*1.])
for k in 'rp':
    z=x[x.k==k];X=Z(z);P=np.zeros((X.shape[1],)*2);P[:7,:7]=smooth(7,3)+np.eye(7)*.05;P[7:,7:]=np.eye(6)*2;P[12,12]=30;b=fit(X,z.conv.values,P);o['c'][k]=[round(float(v),3) for v in b]
    p=1/(1+np.exp(-X@b));print(k,o['c'][k]);print(z.assign(p=p).groupby(pd.cut(z.ydstogo,[0,1,2,3,5,7,9,10,15,40])).agg(n=('p','size'),fit=('p','mean'),real=('conv','mean')).round(3).T.to_string())
    # given a first down: yards past the sticks and whether the clock keeps going
    def lst(q,v,typ,m):
        out=[];N=len(z_)
        for t,s in typ:
            y=np.sort(v[s].values)
            if len(y)==0:continue
            n=1 if t=='t' else max(1,min(m,int(round(len(y)/N*14))));
            for c in np.array_split(y,n):out.append([t,int(round(np.median(c))),round(len(c)/N,4)])
        return out
    oob=z.out_of_bounds==1
    for zi,m in(('n',z.yardline_100>20),('g',z.yardline_100<=20)):
        z_=z[m&(z.conv==1)&(z.ydstogo<z.yardline_100)];q=oob[z_.index];o['s'][k+zi]=lst(z_,(z_.yards_gained-z_.ydstogo).where(z_.touchdown!=1,99),[('t',z_.touchdown==1),('o',q&(z_.touchdown!=1)),('n',~q&(z_.touchdown!=1))],6)
    for b_,(a,c) in enumerate(((1,3),(4,7),(8,12),(13,40))):
        z_=z[(z.conv==0)&z.ydstogo.between(a,c)];q=oob[z_.index];inc=z_.incomplete_pass==1;t_=z_.to==1;gn=z_.yards_gained.clip(-15,None)
        o['f'][k+str(b_)]=[['i',0,round(float((inc&~t_).mean()),4)],['x',0,round(float(t_.mean()),4)]]+lst(z_,gn,[('o',q&~inc&~t_),('n',~q&~inc&~t_)],6)
        o['f'][k+str(b_)]=[e for e in o['f'][k+str(b_)] if e[2]>0]
# how often teams throw. sit: lead, tied, down 1 or 2
T=[20,60,119,121,160,200,240,300,360];u=x[x.season>=2019];y=(u.k=='p').values*1
def U(z):
    L=(z.sd>0).values;t=z.t.clip(20,360);R=[B(t,T)*L[:,None],B(t,T)*(~L)[:,None]];Y=B(z.ydstogo,K);m=z.defteam_timeouts_remaining.clip(0,3)
    c=[((z.down==1)*1.).values,((z.down==3)*1.).values,(z.sd<0).values*1.,(z.sd>8).values*1.,(z.sd.between(4,8)).values*1.]
    for j in(1,2,3):c.append(((m==j)&L).values*1.)
    return np.column_stack(R+[Y*((z.down>1).values)[:,None]*(L)[:,None],Y*((z.down>1).values)[:,None]*(~L)[:,None]]+c+[((z.yardline_100<=35)&~L).values*1.,((z.yardline_100<=20)).values*1.])
X=U(u);P=np.eye(X.shape[1])*.5;b=fit(X,y,P);p=1/(1+np.exp(-X@b));o['u']={'t':T,'b':[round(float(v),3) for v in b],'n':len(u)}
print('usual',len(u));print(pd.DataFrame(dict(p=p,y=y)).groupby(pd.cut(p,[0,.05,.1,.25,.4,.6,.75,.9,1])).agg(['size','mean']).round(3).to_string())
json.dump(o,open('hold.json' if upto==2026 else f'hold{upto}.json','w'),separators=(',',':'));print(len(json.dumps(o)));print(json.dumps(o)[:3500])
