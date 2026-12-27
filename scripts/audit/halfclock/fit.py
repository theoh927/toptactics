exec(open('/tmp/fit.py').read().split("def F(d,v)")[0])
D['any']=D.oTD+D.oFG
def F(d,v):
    lt=np.log(d.t);e=d.t+8*d.to;need=np.maximum(d.yl-37,0);r=need/e;i=d.imp
    B=dict(lt=lt,t=d.t/60,pc=need/np.sqrt(e),yl=d.yl,to=d.to,dto=d.dto,i=i)
    M={'now':B,'r':{**B,'r':r},'r2':{**B,'r':np.minimum(r,2),'dp':np.maximum(d.yl-78,0)},'dt':{**B,'dp':np.maximum(d.yl-78,0),'dq':np.maximum(d.yl-78,0)*(d.t<50)},'small':dict(lt=lt,r=r,pc=need/np.sqrt(e),yl=d.yl,to=d.to,i=i),
     'smooth':dict(lt=lt,t=d.t/60,pc=need/np.sqrt(e),yl=d.yl,to=d.to,i=i,dx=np.maximum(d.yl-72,0)/10,dl=np.maximum(d.yl-72,0)/10*np.maximum(60-d.t,0)/60),
     'x0':dict(lt=lt,t=d.t/60,yl=d.yl,dto=d.dto,i=d.oimp),'x1':dict(lt=lt,t=d.t/60,yl=d.yl,dto=d.dto,i=d.oimp,dl=np.maximum(d.yl-72,0)/10),'x2':dict(lt=lt,t=d.t/60,yl=d.yl,dto=d.dto,i=d.oimp,dl=np.maximum(d.yl-72,0)/10*np.maximum(75-d.t,0)/60),'x3':dict(lt=lt,yl=d.yl,dto=d.dto,i=d.oimp,dl=np.maximum(d.yl-72,0)/10)}[v]
    return sm.add_constant(pd.DataFrame(M),has_constant='add')
def cv(t,v):
    p=np.zeros(len(D))
    for y in D.y.unique(): a=D.y!=y;p[~a]=sm.Logit(D[t][a],F(D[a],v)).fit(disp=0,maxiter=200).predict(F(D[~a],v))
    q=D[t];p=np.clip(p,1e-4,1);return p,-(q*np.log(p)+(1-q)*np.log(1-p)).mean()
a=(D.yl>=78)&D.t.between(30,50);b=(D.yl>=78)&D.t.between(51,75);c=(D.yl>=78)&D.t.between(76,100);e=D.yl.between(66,77)&D.t.between(30,50);f=D.yl.between(66,77)&D.t.between(60,100);hi=D.imp>=23.5
for t,V in(('any',['now','r','r2','dt','small','smooth']),('oTD',['now','r','small','smooth']),('xS',['x0','x1','x2','x3'])):
    print(t,'real',[round(D[t][m].mean(),3) for m in(a,b,c,e,f,a&hi,c&hi|b&hi)],[int(m.sum()) for m in(a,b,c,e,f,a&hi,c&hi|b&hi)])
    for v in V: p,l=cv(t,v);p=pd.Series(p,index=D.index);print('  ',v,round(l,5),[round(p[m].mean(),3) for m in(a,b,c,e,f,a&hi,c&hi|b&hi)])
for n,m in(('0:30-50 deep',a),('0:51-1:40 deep',b|c)):
    for k,h in(('strong',hi),('weak',~hi)): z=D[m&h];print(n,k,len(z),'net %.2f se %.2f'%((z.own-z.opp).mean(),(z.own-z.opp).std()/len(z)**.5))
print('=====')
for t,v in(('any','smooth'),('oTD','smooth'),('xS','x2')):
    m=sm.Logit(D[t],F(D,v)).fit(disp=0);print(t,list(m.params.index),[round(x,5) for x in m.params])
P={t:cv(t,v)[0] for t,v in(('any','smooth'),('oTD','smooth'),('xS','x2'))}
T=pd.cut(D.t,[11,30,50,75,100,125]);Y=pd.cut(D.yl,[59,65,78,99]);D['pa']=P['any'];D['px']=P['xS']
z=D.groupby([Y,T],observed=True).agg(n=('any','size'),said=('pa','mean'),real=('any','mean'),xs=('px','mean'),x=('xS','mean')).round(3);print(z.to_string());print('avg miss any',(abs(z.said-z.real)*z.n).sum()/z.n.sum(),'opp',(abs(z.xs-z.x)*z.n).sum()/z.n.sum())
