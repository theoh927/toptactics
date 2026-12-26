import re
exec(open('/home/claude/q2.py').read().split('for n,V in S.items()')[0]);a=pd.read_pickle('/home/claude/tries3.pkl')
s=open('/home/claude/toptactics/engine.js').read();A={k:float(re.search(r'\b%s:\s*(-?[\d.]+)'%k,s)[1]) for k in('backup20','rz','rain')};print(A)
T=(a.two==1).values;y=a.s.values
sd=lambda v:(a[v]-a[v][T].mean())/a[v].std();X=np.c_[np.ones(len(a)),a[base].values,sd('fav'),sd('tot')].astype(float);b,_=fit(X,y.astype(float),20) if 'fit' in globals() else (None,None)
e=X@b;ll=lambda e:-(y*np.log(1/(1+np.exp(-e)))+(1-y)*np.log(1-1/(1+np.exp(-e))))
O={'rain':A['rain']*a.wet,'backup':A['backup20']*a.qbk,'red zone defense':A['rz']*a.z};O['all three']=sum(O.values())
for k,o in O.items():
    print(k,'effect on success: %.1f points where it applies'%(25*(o[o!=0].abs().mean())),end=' | ')
    for n,J in(('tries',T),('tries + goal line',np.ones(len(a),bool))):
        d=(ll(e+o)-ll(e))[J];print(n,'%+.2f (z %.1f)'%(-d.sum(),-d.sum()/(d.std()*len(d)**.5)),end='  ')
    print()
