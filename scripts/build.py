import pandas as pd,numpy as np,json,re
d=pd.read_csv('data/pbp.csv.gz',low_memory=False).copy()
d['dropback']=d['pass']
d=d[d.season_type.isin(['REG','POST'])]; WK=int(d.week.max())
L=dict(LA='LAR')
def base(r):
    home=r.posteam==r.home_team; sp=r.spread_line if home else -r.spread_line
    return dict(q=int(r.qtr),t=int(r.quarter_seconds_remaining),sd=int(r.score_differential),pt=int(r.posteam_timeouts_remaining),dt=int(r.defteam_timeouts_remaining),spread=float(sp),total=float(r.total_line),home=int(home),out=bool(r.roof=='outdoors'),recv=bool((r.home_opening_kickoff==0) if home else (r.home_opening_kickoff==1)))
rows=[];skip=0
need=['posteam','score_differential','spread_line','total_line','posteam_timeouts_remaining','defteam_timeouts_remaining']
f=d[(d.down==4)&(d.qtr<=4)&(d.game_seconds_remaining>15)].dropna(subset=need+['ydstogo','yardline_100'])
for r in f.itertuples():
    pn=str(r.play_type_nfl); desc=str(r.desc)
    if pn=='PUNT' : ch='punt'
    elif pn=='FIELD_GOAL': ch='fg'
    elif r.aborted_play==1 and 'Punt formation' in desc: ch='punt'
    elif (r.rush==1 or r.dropback==1) and r.play_type not in('no_play','qb_kneel','qb_spike'): ch='go'
    elif (r.rush==1 or r.dropback==1) and r.play_type=='no_play' and r.first_down_penalty==1 and r.penalty_team!=r.posteam: ch='go' # a penalty on the defense gave them the first down
    else: skip+=1; continue
    b=base(r); ok=None
    if ch=='go': ok=bool(r.first_down_penalty==1 or r.fourth_down_converted==1 or r.touchdown==1 and r.td_team==r.posteam)
    if ch=='fg': ok=r.field_goal_result=='made'
    b.update(k='4',ytg=int(r.ydstogo),yl=int(r.yardline_100),ch=ch,ok=ok); rows.append((r,b))
p=d[(d.qtr<=4)&((d.two_point_attempt==1)|(d.extra_point_attempt==1))].dropna(subset=need)
for r in p.itertuples():
    if r.play_type=='no_play': continue
    b=base(r); two=r.two_point_attempt==1
    b.update(k='2',ytg=2,yl=2,ch='two' if two else 'kick',ok=bool(r.two_point_conv_result=='success') if two else r.extra_point_result=='good'); rows.append((r,b))
print('skip',skip)
def ctx(g,r,team):
    x=g[(g.index<r.Index)]; o=x[x.posteam==team]; 
    pl=o[(o['pass']==1)|(o.rush==1)]; pl=pl[pl.two_point_attempt!=1]
    dr=o[o.fixed_drive!=r.fixed_drive].drop_duplicates('fixed_drive')
    S={'Touchdown':'TD','Field goal':'FG','Punt':'Punt','Turnover':'Turnover','Turnover on downs':'Downs','Missed field goal':'Missed FG','End of half':'Half','Opp touchdown':'Def. TD','Safety':'Safety'}
    out=dict(t=L.get(team,team),dr=[S.get(z,str(z)) for z in dr.fixed_drive_result],ypp=round(float(pl.yards_gained.mean()),1) if len(pl) else None,td=[int(o.third_down_converted.sum()),int(o.third_down_converted.sum()+o.third_down_failed.sum())],pl=[])
    q=o[(o.pass_attempt==1)&(o.sack!=1)&(o.two_point_attempt!=1)&o.passer_player_name.notna()]
    if len(q):
        n=q.passer_player_name.value_counts().index[0];z=q[q.passer_player_name==n]
        out['pl'].append(f"{n} {int(z.complete_pass.sum())}/{len(z)}, {int(z.passing_yards.sum())} yds, {int(z.pass_touchdown.sum())} TD, {int(z.interception.sum())} INT")
    q=o[(o.rush_attempt==1)&(o.two_point_attempt!=1)&o.rusher_player_name.notna()]
    if len(q):
        z=q.groupby('rusher_player_name').rushing_yards.agg(['count','sum']).sort_values('sum').iloc[-1];out['pl'].append(f"{z.name} {int(z['count'])} rush, {int(z['sum'])} yds")
    q=o[(o.complete_pass==1)&(o.two_point_attempt!=1)&o.receiver_player_name.notna()]
    if len(q):
        z=q.groupby('receiver_player_name').receiving_yards.agg(['count','sum']).sort_values('sum').iloc[-1];out['pl'].append(f"{z.name} {int(z['count'])} rec, {int(z['sum'])} yds")
    return out
# only the columns the summaries read, which makes this several times faster
G={k:v for k,v in d[['game_id','posteam','td_team','pass','rush','two_point_attempt','fixed_drive','fixed_drive_result','yards_gained','third_down_converted','third_down_failed','pass_attempt','sack','passer_player_name','complete_pass','passing_yards','pass_touchdown','interception','rush_attempt','rusher_player_name','rushing_yards','receiver_player_name','receiving_yards','down','qtr','yardline_100']].groupby('game_id')}
# pass plays before each snap, sacks and scrambles included: [plays, yards, yards with interceptions -45 and touchdowns +20]
_m=(d['pass']==1)&(d.play_type!='no_play')&(d.qb_spike!=1)&(d.two_point_attempt!=1)&d.epa.notna();_y=d.yards_gained.fillna(0)
PS=pd.DataFrame(dict(g=d.game_id,t=d.posteam,n=_m*1,y=_y.where(_m,0),a=(_y-45*d.interception.fillna(0)+20*((d.touchdown==1)&(d.td_team==d.posteam))).where(_m,0)))
PS={k:(v.index.values,v[['n','y','a']].cumsum().values) for k,v in PS[PS.t.notna()].groupby(['g','t'])}
def passing(g,r,team):
    ix,c=PS.get((r.game_id,team),(np.array([]),None)); i=np.searchsorted(ix,r.Index); return [int(x) for x in c[i-1]] if i else [0,0,0]
QN=d[_m&d.passer_player_name.notna()][['game_id','posteam','passer_player_name']]
QN={k:(v.index.values,v.passer_player_name.values) for k,v in QN.groupby(['game_id','posteam'])}
def passer(r):
    # who was throwing: the last passer before this play, or the first one of the game
    ix,n=QN.get((r.game_id,r.posteam),(None,None)); return None if n is None else n[max(0,np.searchsorted(ix,r.Index)-1)]
def rain(w):
    # 1 rain, 2 real snow, 0 dry or only flurries
    w=str(w).lower()
    if re.search('chance|no rain|no snow|possible',w): return 0
    return 1 if re.search('rain|shower|drizzle|storm',w) else 2 if re.search('snow|sleet|wintry',w) and not re.search('light snow|flurr',w) else 0
def landed(g,r):
    # where the next snap starts after a punt: [yards from the other team's goal line, 1 if the punting team kept it]
    if r.touchdown==1 and pd.notna(r.td_team): return [0,1] if r.td_team==r.posteam else [100,0]
    if r.safety==1: return None
    half=(1,2) if r.qtr<=2 else (3,4)
    n=g[(g.index>r.Index)&g.down.notna()&g.posteam.notna()&g.yardline_100.notna()]
    if not len(n): return None
    n=n.iloc[0]
    if n.qtr not in half or n.down!=1: return None
    y=int(n.yardline_100); return [y,1] if n.posteam==r.posteam else [100-y,0]
out=[]
for r,b in rows:
    b.update(w=int(r.week),tm=L.get(r.posteam,r.posteam),op=L.get(r.defteam,r.defteam),c=r.home_coach if r.posteam==r.home_team else r.away_coach,id=f"{r.game_id}_{int(r.play_id)}")
    if pd.notna(r.posteam_score) and pd.notna(r.defteam_score): b['pts']=int(r.posteam_score+r.defteam_score)
    if b['out'] and (pd.notna(r.temp) or pd.notna(r.wind)): b['kw']=[None if pd.isna(r.temp) else round(r.temp),None if pd.isna(r.wind) else round(r.wind)]
    if isinstance(r.time_of_day,str): b['h']=int(pd.Timestamp(r.time_of_day[:19]).timestamp()//3600)
    if b['ch']=='punt':
        x=landed(G[r.game_id],r)
        if x: b['px']=x
    if pd.notna(r.home_score) and pd.notna(r.away_score): b['fin']=[int(r.home_score),int(r.away_score)] if r.posteam==r.home_team else [int(r.away_score),int(r.home_score)]
    if True:
        g=G[r.game_id]; b['po'],b['pd']=passing(g,r,r.posteam),passing(g,r,r.defteam)
        if passer(r): b['qn']=passer(r)
        if r.roof in('outdoors','open') and rain(r.weather): b['rn']=rain(r.weather)
        b['desc']=re.sub(r'^\(\d*:?\d+\)\s*','',str(r.desc)); b['cx']=[ctx(g,r,r.posteam),ctx(g,r,r.defteam)]
        b['g']=f"{L.get(r.away_team,r.away_team)} at {L.get(r.home_team,r.home_team)}"
    out.append(b)
json.dump(out,open('data/rows.json','w'));print(WK,len(out),sum(x['w']==WK for x in out))
