import pandas as pd,numpy as np,json
d=pd.read_pickle('d.pkl')
# passing today before this play: net yards per dropback, interceptions -45, touchdowns +20, like the site
w=pd.concat([pd.read_parquet(f'p{y}.parquet',columns=['game_id','play_id','weather','temp','wind']) for y in range(2016,2027)],ignore_index=True)
d=d.merge(w,on=['game_id','play_id'],how='left')
db=(d.qb_dropback==1)&(d.play_type!='no_play')
d['pv']=np.where(db,d.yards_gained.fillna(0)-45*(d.interception==1)+20*((d.touchdown==1)&(d.interception!=1)&(d.fumble_lost!=1)),0.);d['pn']=db*1
g=d.groupby(['game_id','posteam']);d['cpv']=g.pv.cumsum()-d.pv;d['cpn']=g.pn.cumsum()-d.pn
lg=d.pv.sum()/d.pn.sum();d['today']=(d.cpv+lg*15)/(d.cpn+15)-lg
d['rain']=(d.roof.isin(['outdoors','open'])&d.weather.str.contains(r'\brain|shower|drizzle|snow',case=False,na=False)&~d.weather.str.contains('chance|0%',case=False,na=False))*1
d['k']=np.where(d.qb_dropback==1,'p',np.where(d.play_type=='run','r',None));d.loc[(d.qb_kneel==1)|(d.qb_spike==1)|(d.play_type=='no_play'),'k']=None
x=d[(d.qtr==4)&(d.quarter_seconds_remaining<=360)&d.k.notna()&d.down.isin([1,2,3])&d.score_differential.between(-2,11)&(d.penalty!=1)&d.spread_line.notna()].copy()
x['t']=x.quarter_seconds_remaining;x['sd']=x.score_differential;h=x.posteam==x.home_team;x['sp']=np.where(h,x.spread_line,-x.spread_line)
x['to']=((x.interception==1)|(x.fumble_lost==1))*1;x['conv']=(((x.yards_gained>=x.ydstogo)|(x.touchdown==1))&(x.to==0))*1
def F(z,ex=()):
    ly=np.log(z.ydstogo.clip(1,25));c=[np.ones(len(z)),ly,(z.yardline_100<=20)*1.,(z.yardline_100<=10)*1.,(z.down==3)*1.,(z.sd>0)*1.]
    for e in ex:c.append({'sp':z.sp/7,'today':z.today,'rain':z.rain*1.,'tot':(z.total_line-45)/7}[e])
    return np.column_stack(c).astype(float)
def fit(X,y,l=1.):
    b=np.zeros(X.shape[1]);P=np.eye(len(b))*l;P[0,0]=0
    for _ in range(50):
        p=1/(1+np.exp(-X@b));W=p*(1-p);H=(X*W[:,None]).T@X+P;s=np.linalg.solve(H,X.T@(y-p)-P@b);b+=s
        if abs(s).max()<1e-9:break
    return b,np.sqrt(np.diag(np.linalg.inv(H)))
ll=lambda y,p:-(y*np.log(p)+(1-y)*np.log(1-p)).mean()
for k in 'rp':
    z=x[x.k==k];print(k,len(z))
    for ex in((),('sp',),('today',),('rain',),('sp','today'),('sp','today','rain')):
        L=[]
        for y in sorted(z.season.unique()):
            tr,te=z[z.season!=y],z[z.season==y];b,_=fit(F(tr,ex),tr.conv.values);p=1/(1+np.exp(-F(te,ex)@b));L+=list(-(te.conv*np.log(p)+(1-te.conv)*np.log(1-p)))
        b,s=fit(F(z,ex),z.conv.values);print(ex,round(np.mean(L),5),np.round(b,3),'last se',np.round(s[-1],3))
    b,s=fit(F(z),z.conv.values);p=1/(1+np.exp(-F(z)@b));print(z.assign(p=p).groupby([pd.cut(z.ydstogo,[0,1,2,3,5,7,9,10,15,40]),'down'],observed=True).agg(n=('p','size'),fit=('p','mean'),real=('conv','mean')).round(3).unstack().to_string())
x.to_pickle('late.pkl')
