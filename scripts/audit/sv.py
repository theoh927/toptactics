# independent value: play the rest of the game drive by drive with what offenses really did from the same lead, clock and spot
import numpy as np,pandas as pd,numba as nb,sys
G=[(-99,-17),(-16,-9),(-8,-4),(-3,-3),(-2,-1),(0,0),(1,3),(4,8),(9,16),(17,99)]
YB=np.array([1,3,6,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,98]);DT=10;TM=1800
def build(lo=2015,hi=2026,ht=.18,hy=6):
    d=pd.read_pickle('/home/claude/st.pkl');q=d[(d.down==1)&(d.game_seconds_remaining<=2300)&d.season.between(lo,hi)&(d.qtr>=3)]
    q=q[~((q.r==0)&q.same)]
    t=q.game_seconds_remaining.values;y=q.yardline_100.values;ng=q.ng.fillna(-1).values
    end=(ng<0)|((q.r.values==0)&(ng<=0));dur=np.where(ng<0,t,t-ng);frac=np.where(t>0,dur/np.maximum(t,1),1)
    r=q.r.values;nyl=q.nyl.fillna(70).values;sd=q.score_differential.values
    ny=np.abs(YB[None]-nyl[:,None]).argmin(1);NT=TM//DT+1
    P=[];ST=np.zeros((NT,10,len(YB),2),np.int64);A=[];n=0
    gi=[np.where((sd>=a)&(sd<=b))[0] for a,b in G]
    for ti in range(1,NT):
        tt=ti*DT;w=max(20,ht*tt)
        for g in range(10):
            I=gi[g];k=np.exp(-.5*((t[I]-tt)/w)**2);J=k>.05;I2=I[J];k2=k[J]
            # outcome code: r, steps, next spot
            st=np.clip(np.round(dur[I2]/DT),1,NT).astype(np.int64);st=np.where(end[I2],9999,st)
            nn=np.where(r[I2]==0,ny[I2],0);code=r[I2]*10**7+st*100+nn
            uc,inv=np.unique(code,return_inverse=True)
            for yi,yy in enumerate(YB):
                hh=hy if yy>12 else max(1.5,yy/3);ww=k2*np.exp(-.5*((y[I2]-yy)/hh)**2)
                b=np.bincount(inv,ww,len(uc));s=b.sum();b=b/s;K=b>1e-5
                A.append(np.c_[uc[K]//10**7,uc[K]%10**7//100,uc[K]%100,b[K]/b[K].sum()]);ST[ti,g,yi]=(n,n+K.sum());n+=K.sum()
    A=np.concatenate(A);return ST,A[:,:3].astype(np.int64),A[:,3].copy()
GM=np.array([next(i for i,(a,b) in enumerate(G) if a<=max(-99,min(99,m))<=b) for m in range(-40,41)])
@nb.njit
def solve(ST,O,P,GM,KO,c1,c2,NT,nY):
    M=30;V=np.zeros((NT,2*M+1,nY))
    def_=0
    for m in range(-M,M+1):V[0,m+M,:]=1. if m>0 else (0. if m<0 else .5)
    def koV(V,t,m): # m: margin of the kicking team
        m=max(-M,min(M,m));return 1-V[t,-m+M,KO]
    for t in range(1,NT):
        for m in range(-M,M+1):
            g=GM[m+40]
            for y in range(nY):
                s=0.;a,b=ST[t,g,y]
                for k in range(a,b):
                    r,st,ny=O[k];n=t-st
                    if n<0:n=0
                    if r==0:v=1-V[n,-m+M,ny]
                    elif r==2:v=koV(V,n,m+3)
                    elif r==4:v=1-koV(V,n,-m+2)
                    else:
                        x=m+6 if r==1 else -m+6
                        z0=koV(V,n,x);v=max(c1*koV(V,n,x+1)+(1-c1)*z0,c2*koV(V,n,x+2)+(1-c2)*z0)
                        if r==3:v=1-v
                    s+=P[k]*v
                V[t,m+M,y]=s
    return V
def V(lo=2015,hi=2026,c1=.943,c2=.48,**k):
    ST,O,P=build(lo,hi,**k);return solve(ST,O,P,GM,int(np.abs(YB-70).argmin()),c1,c2,ST.shape[0],len(YB))
if __name__=='__main__':
    import time;t0=time.time();v=V();np.save('/home/claude/simV.npy',v);print(time.time()-t0,v.shape)
    for t in(900,640,480,300,180,120,60):print(t,[round(float(1-v[t//10,-m+30,15]),3) for m in range(-9,12)])
