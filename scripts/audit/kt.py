import numpy as np,json
z=np.load('/home/claude/ko.npz');e,d,P,t,lead=[z[k] for k in('e','d','P','t','lead')]
cl=lambda p:np.clip(p,.003,.997);L=lambda p:np.log(cl(p)/(1-cl(p)));S=lambda x:1/(1+np.exp(-x))
h=S(L(e)+.5*d);s=S(L(e)+d)
print('after a score, value of each added point for the KICKING team')
for lo,hi in((480,900),(240,480),(120,240),(10,120)):
    print('\n',lo,hi);T=(t>=lo)&(t<hi)
    for a in range(-16,16):
        c=[np.concatenate([(X[i+1]-X[i])[T&(lead+i-3==a)] for i in range(6)])*100 for X in(P,e,h,s)]
        if len(c[0])<60:continue
        er=[((c[0]-c[j])**2).mean() for j in(1,2,3)]
        print('%4d>%-4d n%4d real %5.1f ±%.1f model %5.1f half %5.1f full %5.1f | err change half %+.2f full %+.2f'%(a,a+1,len(c[0]),c[0].mean(),c[0].std()/len(c[0])**.5*1.3,c[1].mean(),c[2].mean(),c[3].mean(),(er[1]-er[0])/100,(er[2]-er[0])/100))
R=np.array(json.load(open('/home/claude/tp.json')))
import subprocess
print('\nBLEND SIZE')
win=z['win'];ok=[a for a in range(-16,16) if a not in(-4,-1,0,3)]
for lab,T in(('8-15',t>480),('4-8',(t>240)&(t<=480)),('2-4',(t>120)&(t<=240)),('<2',t<=120),('all',t>0)):
  for b in(.25,.5,.75,1):
    q=S(L(e)+b*d);v=[];u=[]
    for i in range(6):
      a=lead+i-3;I=T&np.isin(a,ok);sq=lambda X:((P[i+1]-P[i])-(X[i+1]-X[i]))**2
      v+=list((sq(q)-sq(e))[I]);I=T&(~np.isin(a,ok))&(abs(a)<17);u+=list((sq(q)-sq(e))[I])
    l=lambda p:-(win*np.log(cl(p))+(1-win)*np.log(1-cl(p)));w=(l(q[3])-l(e[3]))[T]
    print(lab,b,'steps x1000 %+.2f'%(1000*np.mean(v)),'lead-change steps %+.2f'%(1000*np.mean(u)),'winner %+.2f (%.1f)'%(1000*w.mean(),w.mean()/w.std()*len(w)**.5))
