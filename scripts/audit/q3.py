import pandas as pd,numpy as np,json,warnings;warnings.filterwarnings('ignore')
exec(open('/home/claude/q2.py').read().split('for n,V in S.items()')[0])
c=['season','week','game_id','play_id','posteam','defteam','passer_player_id','qb_dropback','epa','yardline_100','pass','rush','two_point_attempt','yards_gained','play_type','qb_spike']
d=pd.concat([pd.read_parquet(f'/tmp/pbp/p{y}.parquet',columns=c) for y in range(2015,2027)],ignore_index=True);d=d[d.posteam.notna()].sort_values(['game_id','play_id'])
r=d[(d.yardline_100<=20)&((d['pass']==1)|(d.rush==1))&d.epa.notna()];m=r.groupby('season').epa.mean()
w=r.groupby(['season','defteam','week']).epa.agg(['sum','size']).reset_index();P=r.groupby(['season','defteam']).epa.agg(['sum','size']);
def z(s,t,k):
    x=w[(w.season==s)&(w.defteam==t)&(w.week<k)];p=(P.loc[(s-1,t),'sum']/P.loc[(s-1,t),'size']-m[s-1]) if (s-1,t) in P.index else 0
    return (x['sum'].sum()-m[s]*x['size'].sum()+.4*max(0,(8-k)/7)*p*250)/(x['size'].sum()+250)
a['z']=[z(*k) for k in zip(a.season,a.defteam,a.week)]
# quarterback: first passer of the game is the starter; last passer before the try is who is in
q=d[(d['pass']==1)&d.passer_player_id.notna()&(d.two_point_attempt!=1)&(d.play_type!='no_play')&(d.qb_spike!=1)&d.epa.notna()];G={k:x for k,x in q.groupby(['game_id','posteam'])}
R={};C={};M=q.epa.mean()
for (s,wk,g,p),x in q.groupby(['season','week','game_id','passer_player_id'],sort=True):
    n,b=C.get(p,(0,0));R[g,p]=(b-10)/(n+200)+.006;C[p]=(n*.95+len(x),b*.95+x.epa.sum()-M*len(x))
B=[];E=[];Y=[]
for g,p,i in zip(a.game_id,a.posteam,a.play_id):
    x=G.get((g,p));x=x[x.play_id<i] if x is not None else x
    if x is None or len(x)==0:B.append(0);E.append(0);Y.append(0);continue
    B.append(int(x.passer_player_id.iloc[-1]!=x.passer_player_id.iloc[0]));E.append(R.get((g,x.passer_player_id.iloc[-1]),-.044));Y.append((x.yards_gained.fillna(0).sum()-5.9*len(x))/(len(x)+20))
a['qbk'],a['qe'],a['py']=B,E,Y;a.to_pickle('/home/claude/tries3.pkl')
print('backup in:',int(a.qbk[T].sum()),'tries, success',a.s[T&(a.qbk==1)].mean())
S={'spread+total':['fav','tot'],'+rain':['fav','tot','wet'],'+rz defense':['fav','tot','z'],'+cold backup':['fav','tot','qbk'],'+qb record':['fav','tot','qe'],'+passing today':['fav','tot','py'],'+rain,rzD,backup':['fav','tot','wet','z','qbk']}
exec("for n,V in S.items()"+open('/home/claude/q2.py').read().split('for n,V in S.items()')[1].split("a[T][[")[0].replace("out['flat']","out['spread+total']").replace('gain vs flat','gain vs spread+total'))
print({v:float(a[v].std()) for v in('fav','tot','z','qe','py')})
