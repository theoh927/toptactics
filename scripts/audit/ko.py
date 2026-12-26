import sys;sys.path.insert(0,'/home/claude')
exec(open('/home/claude/fix.py').read().split("if __name__")[0].replace("E0=grid();np.save('/home/claude/E0.npy',E0)","E0=np.load('/home/claude/E0.npy')"))
import glob
c=['season','game_id','play_id','qtr','play_type','posteam','defteam','home_team','score_differential','game_seconds_remaining','result','spread_line','total_line','roof','posteam_timeouts_remaining','defteam_timeouts_remaining']
d=pd.concat([pd.read_parquet(f'/tmp/pbp/p{y}.parquet',columns=c) for y in range(2015,2027)]);d=d[d.result.notna()]
ot=set(d[d.qtr>4].game_id);k=d[(d.play_type=='kickoff')&(d.qtr==4)&(d.game_seconds_remaining>=10)].copy();h=k.defteam==k.home_team
k['lead']=(-k.score_differential).astype(int);k['fin']=np.where(k.game_id.isin(ot),0,np.where(h,k.result,-k.result));k['win']=np.where(h,k.result,-k.result);k['win']=(k.win>0)+.5*(k.win==0);k['rest']=k.fin-k.lead
k=k[k.lead.abs()<=20].reset_index(drop=True);h=k.defteam==k.home_team;k['sp']=np.where(h,-k.spread_line,k.spread_line) # kicker spread
SH=range(-3,4);R=[]
for s in SH:R+= [[int(-(l+s)),69,float(t),-float(sp),float(tt),int(1-a),float(dt),float(pt),int(o)] for l,t,sp,tt,a,pt,dt,o in zip(k.lead,k.game_seconds_remaining,k.sp,k.total_line,h.loc[k.index] if False else (k.defteam==k.home_team),k.defteam_timeouts_remaining.fillna(3),k.posteam_timeouts_remaining.fillna(3),~k.roof.isin(['dome','closed']))]
json.dump(R,open('/home/claude/q.json','w'));subprocess.run(['node','/home/claude/ev.js'],check=True)
e=1-np.array(json.load(open('/home/claude/qo.json')))[:,0].reshape(7,len(k))
C={}
for lump in(False,True):
    D=np.zeros_like(e)
    for a in(2015,2018,2021,2024):
        sv.pd.read_pickle=lambda p,a=a:full[~full.season.between(a,a+2)];T_=tame(table(sv.V(),lump));K=k.season.between(a,a+2).values
        for i,s in enumerate(SH):D[i,K]=-look(T_,-(k.lead.values+s),k.game_seconds_remaining.values,np.full(len(k),69))[K]
    C[lump]=D
W=lambda x:(x>0)+.5*(x==0);P=np.array([W(k.rest.values+k.lead.values+s) for s in SH]);t=k.game_seconds_remaining.values;g=k.game_id.values
np.savez('/home/claude/ko.npz',e=e,d=C[False],dl=C[True],P=P,t=t,lead=k.lead.values,win=k.win.values)
z=lambda x:'%+.2f (%.1f)'%(1000*x.mean(),(lambda s:s.sum()/(s.std()*len(s)**.5))(pd.Series(x).groupby(g[I]).sum()))
for lump in(False,True):
  print('\n',['full','shape'][lump],'| predicts winner (log loss) | predicts value of kick vs 2 [w1-w0, w2-w1] (squared error); negative is better')
  for lab,I in(('8-15 min',t>480),('4-8',(t>240)&(t<=480)),('2-4',(t>120)&(t<=240)),('<2',t<=120),('all',t>0),('all, within 14',np.abs(k.lead.values)<=14)):
    for b in(.5,1):
        p=S(L(e)+b*C[lump]);y=k.win.values;l=lambda q:-(y*np.log(cl(q))+(1-y)*np.log(1-cl(q)))
        sq=lambda q:(((P[1:]-P[:-1])-(q[1:]-q[:-1]))**2).mean(0)
        print('%-15s b%.1f n%5d'%(lab,b,I.sum()),z((l(p[3])-l(e[3]))[I]),'|',z((sq(p)-sq(e))[I]))
