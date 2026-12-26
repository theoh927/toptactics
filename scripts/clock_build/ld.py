import pandas as pd,numpy as np,json
d=pd.read_pickle('pc.pkl')
B=lambda y: np.where(y<=3,0,np.where(y<=7,1,2))
x=d[(d.qtr==4)&(d.quarter_seconds_remaining<=330)&d.score_differential.between(1,11)&d.play_type.isin(['run','pass','qb_kneel'])&d.down.isin([1,2,3])&(d.yardline_100>15)].copy();x['b']=B(x.ydstogo)
print(len(x),x.play_type.value_counts().to_dict())
mix={}
for dn in(1,2,3):
    for b in(0,1,2):
        y=x[(x.down==dn)&(x.b==b)&(x.play_type!='qb_kneel')];mix[f'{dn}{b}']=round(float((y.play_type=='pass').mean()),3);print(dn,b,len(y),mix[f'{dn}{b}'])
O={}
mix['10']=mix['11']
for k in('run','pass'):
    for b in(0,1,2):
        y=x[(x.play_type==k)&(x.b==b)&(x.penalty!=1)];N=len(y);to=(y.interception==1)|(y.fumble_lost==1);inc=y.incomplete_pass==1;o=[['i',0,round(inc.sum()/N,5)],['x',0,round(to.sum()/N,5)]]
        for t,m in(('o',y.out_of_bounds==1),('n',y.out_of_bounds!=1)):
            z=np.sort(y[m&~inc&~to].yards_gained.values)
            for c in np.array_split(z,min(7 if t=='n' else 2,max(1,len(z)//8))):
                if len(c): o.append([t,int(round(c.mean())),round(len(c)/N,5)])
        O[k[0]+str(b)]=o
j=json.load(open('clock_plays.json'));j['lead']=dict(mix=mix,o=O);json.dump(j,open('clock_plays.json','w'),separators=(',',':'))
# test decisions: clock running after an in-bounds play, trailing defense by 1 to 8 has a timeout
g=d.groupby('game_id')
for k in('w','posteam','quarter_seconds_remaining','play_type','timeout','timeout_team','down','ydstogo','yardline_100','qtr','desc'): d['n_'+k]=g[k].shift(-1)
for k in('w','posteam','quarter_seconds_remaining','play_type','down','ydstogo','yardline_100'): d['m_'+k]=g[k].shift(-2)
y=d[(d.qtr==4)&d.quarter_seconds_remaining.between(20,480)&d.play_type.isin(['run','pass','qb_kneel'])&d.score_differential.between(1,8)&(d.incomplete_pass!=1)&(d.out_of_bounds!=1)&(d.penalty!=1)&(d.touchdown!=1)&(d.interception!=1)&(d.fumble_lost!=1)&d.spread_line.notna()&(d.defteam_timeouts_remaining>0)].copy()
y['to']=((y.n_timeout==1)&(y.n_timeout_team==y.defteam)).astype(int);y['oto']=((y.n_timeout==1)&(y.n_timeout_team!=y.defteam)).astype(int)
nt=np.where(y.to==1,1,0)
for k in('quarter_seconds_remaining','down','ydstogo','yardline_100','posteam','w','play_type'): y['x_'+k]=np.where(y.to==1,y['m_'+k],y['n_'+k])
y['tto']=np.where(y.to==1,y.n_quarter_seconds_remaining,np.nan)
y=y[(y.oto==0)&(y.x_posteam==y.posteam)&y.x_down.notna()]
y['dur']=(y.e-y.w).clip(2,12).fillna(5)
h=(y.posteam==y.home_team).values
R=pd.DataFrame(dict(gid=y.game_id,se=y.season,wk=y.week,off=y.posteam,de=y.defteam,t0=y.quarter_seconds_remaining.astype(int),dur=y.dur.round(1),dn=y.x_down.astype(int),ytg=y.x_ydstogo.astype(int),yl=y.x_yardline_100.astype(int),n=y.defteam_timeouts_remaining.astype(int),on=y.posteam_timeouts_remaining.astype(int),sd=y.score_differential.astype(int),to=y.to,tn=y.x_quarter_seconds_remaining.astype(int),wall=np.where(y.to==1,-1,(pd.to_numeric(y.x_w)-y.w)).round(1),spread=np.where(h,y.spread_line,-y.spread_line),total=y.total_line,home=h.astype(int),out=(y.roof=='outdoors').astype(int),win=np.where(y.home_score==y.away_score,.5,np.where(h,y.home_score>y.away_score,y.away_score>y.home_score))))
R.to_csv('ld.csv',index=False);print(len(R),R.to.mean())
