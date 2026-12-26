# correction table: sim shape minus model shape, by time, lead, spot. leave-3-seasons-out test on real wins
import numpy as np,pandas as pd,json,subprocess,sys
sys.path.insert(0,'/home/claude');import sv
TG=np.array([10,20,30,40,60,80,100,120,150,180,210,240,300,360,420,480,540,600,660,720,780,840,900,1050,1200,1500,1800]);MG=np.arange(-20,21)
cl=lambda p:np.clip(p,.003,.997);L=lambda p:np.log(cl(p)/(1-cl(p)));S=lambda x:1/(1+np.exp(-x))
def grid():
    rows=[[int(m),int(y),int(t),0,45,.5,3,3,1] for t in TG for m in MG for y in sv.YB]
    json.dump(rows,open('/home/claude/q.json','w'));subprocess.run(['node','/home/claude/ev.js'],check=True)
    return np.array(json.load(open('/home/claude/qo.json')))[:,1].reshape(len(TG),len(MG),len(sv.YB))
E0=grid();np.save('/home/claude/E0.npy',E0)
def table(v,lump=True,tcap=None):
    s=v[TG//10][:,MG+30,:]
    from scipy.ndimage import gaussian_filter1d as gf
    s=gf(s,.8,axis=2);d=L(s)-L(E0)
    if lump: # remove the smooth part (cubic in lead) so only the shape is corrected, not who is ahead by how much
        x=MG/14;X=np.c_[np.ones_like(x),x,x**2,x**3,np.tanh(x*2)];w=np.exp(-.5*(MG/9)**2)
        for i in range(d.shape[0]):
            for j in range(d.shape[2]):
                b=np.linalg.lstsq(X*w[:,None]**.5,d[i,:,j]*w**.5,rcond=None)[0];d[i,:,j]-=X@b
    d*=np.clip((17-np.abs(MG))/4,0,1)[None,:,None]
    return d
def tame(D):
    D=D.copy();z=20;o=D.copy();D[:,z]=(o[:,z-1]+o[:,z+1])/2
    for k in(3,-3):D[:,z+k]=.5*o[:,z+k]+.25*(o[:,z+k-1]+o[:,z+k+1])
    w=np.clip((TG-60)/40,0,1)[:,None,None];return w*D+(1-w)*o
def look(D,sd,t,yl):
    t=np.clip(t,10,1800);i=np.clip(np.searchsorted(TG,t,side='right')-1,0,len(TG)-2);w=(t-TG[i])/(TG[i+1]-TG[i])
    yl=np.clip(yl,1,98);j=np.clip(np.searchsorted(sv.YB,yl,side='right')-1,0,len(sv.YB)-2);u=(yl-sv.YB[j])/(sv.YB[j+1]-sv.YB[j])
    m=np.clip(sd,-20,20).astype(int)+20
    f=lambda a,b:D[a,m,b];return (1-w)*((1-u)*f(i,j)+u*f(i,j+1))+w*((1-u)*f(i+1,j)+u*f(i+1,j+1))
full=pd.read_pickle('/home/claude/st.pkl')
if __name__=='__main__':
    q=pd.read_pickle('/home/claude/ev.pkl').reset_index(drop=True);q=q[(q.w!=.5)].reset_index(drop=True)
    for lump in(True,False):
        q['D']=0.
        for a in(2015,2018,2021,2024):
            sv.pd.read_pickle=lambda p,a=a:full[~full.season.between(a,a+2)];D=table(sv.V(),lump);k=q.season.between(a,a+2)
            q.loc[k,'D']=look(D,q.score_differential.values,q.game_seconds_remaining.values,q.yardline_100.values)[k.values]
        ll=lambda p:-(q.w*np.log(cl(p))+(1-q.w)*np.log(1-cl(p)))
        base=ll(q.e);T=q.game_seconds_remaining
        print('\nshape only' if lump else '\nfull sim',"log loss change per play x1000 (z, negative = better)")
        for lab,I in(('10-15 min',T>600),('5-10',T.between(300,600)),('2-5',T.between(120,300)),('0:30-2',T.between(30,120)),('<0:30',T<30),('ALL',T>0),('ALL within 8',q.score_differential.abs()<=8)):
            r=[]
            for b in(.25,.5,.75,1):
                g=(ll(S(L(q.e)+b*q.D))-base)[I].groupby(q.game_id[I]).sum();r.append('%+.2f (%.1f)'%(1000*g.sum()/I.sum(),g.sum()/(g.std()*len(g)**.5)))
            print('%-14s'%lab,'  '.join(r))
    # is the model too timid overall? scale its log odds
    for lab,I in(('10-15 min',T>600),('5-10',T.between(300,600)),('2-5',T.between(120,300)),('0:30-2',T.between(30,120))):
        r=[]
        for a in(1.05,1.1,1.15,1.2,1.3):
            g=(ll(S(a*L(q.e)))-base)[I].groupby(q.game_id[I]).sum();r.append('%.2f %+.2f (%.1f)'%(a,1000*g.sum()/I.sum(),g.sum()/(g.std()*len(g)**.5)))
        print('confidence x',lab,'  '.join(r))
