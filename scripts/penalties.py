# Finds every real accept or decline choice, and every flag on a touchdown, this season. Writes data/penalties.json for scripts/penalties.js
import pandas as pd,numpy as np,json,re,sys
# to rebuild scripts/penalty_history.json: python scripts/penalties.py history <season files>
HIST=len(sys.argv)>2 and sys.argv[1]=='history'
d=pd.concat([pd.read_parquet(f) for f in sys.argv[2:]]) if HIST else pd.read_csv('data/pbp.csv.gz',low_memory=False)
d=d[d.season_type.isin(['REG','POST'])].reset_index(drop=True)
L=dict(LA='LAR');N=lambda t:L.get(t,t)
TEN=['Offensive Holding','Offensive Pass Interference','Illegal Use of Hands','Tripping'];FIVE=['Illegal Shift','Illegal Motion','Illegal Formation','Ineligible Downfield Pass','Offensive Too Many Men on Field','Offensive Offside']
DEF={'Defensive Holding':(5,1),'Illegal Contact':(5,1),'Defensive Offside':(5,0),'Defensive Too Many Men on Field':(5,0),'Neutral Zone Infraction':(5,0)}
need=['spread_line','total_line','posteam_timeouts_remaining','defteam_timeouts_remaining','score_differential']
def base(r):
    h=r.posteam==r.home_team
    return dict(se=int(r.season),id=f'{r.game_id}_{int(r.play_id)}',w=int(r.week),g=f'{N(r.away_team)} at {N(r.home_team)}',tm=N(r.posteam),op=N(r.defteam),q=int(r.qtr),t=int(r.quarter_seconds_remaining),sd=int(r.score_differential),pt=int(r.posteam_timeouts_remaining),dt=int(r.defteam_timeouts_remaining),spread=float(r.spread_line if h else -r.spread_line),total=float(r.total_line),home=int(h),out=bool(r.roof=='outdoors'),recv=bool((r.home_opening_kickoff==0) if h else (r.home_opening_kickoff==1)),fin=[int(r.home_score),int(r.away_score)] if h else [int(r.away_score),int(r.home_score)],cp=(r.home_coach if h else r.away_coach),cd=(r.away_coach if h else r.home_coach),desc=re.sub(r'^\(\d*:?\d+\)\s*','',str(r.desc)))
# what our number needs: who was throwing, how well both teams throw today, rain, and the hour for the airport reading
if not HIST:
    _m=(d['pass']==1)&(d.play_type!='no_play')&(d.qb_spike!=1)&(d.two_point_attempt!=1)&d.epa.notna();_y=d.yards_gained.fillna(0)
    PS=pd.DataFrame(dict(g=d.game_id,t=d.posteam,n=_m*1,y=_y.where(_m,0),a=(_y-45*d.interception.fillna(0)+20*((d.touchdown==1)&(d.td_team==d.posteam))).where(_m,0)))
    PS={k:(v.index.values,v[['n','y','a']].cumsum().values) for k,v in PS[PS.t.notna()].groupby(['g','t'])}
    QN={k:(v.index.values,v.passer_player_name.values) for k,v in d[_m&d.passer_player_name.notna()].groupby(['game_id','posteam'])}
def rain(w):
    w=str(w).lower()
    if re.search('chance|no rain|no snow|possible',w): return 0
    return 1 if re.search('rain|shower|drizzle|storm',w) else 2 if re.search('snow|sleet|wintry',w) and not re.search('light snow|flurr',w) else 0
def extra(r):
    if HIST: return {}
    def ps(t):
        ix,c=PS.get((r.game_id,t),(np.array([]),None));i=np.searchsorted(ix,r.name);return [int(x) for x in c[i-1]] if i else [0,0,0]
    o=dict(po=ps(r.posteam),pd=ps(r.defteam));ix,n=QN.get((r.game_id,r.posteam),([],[]));i=int(np.searchsorted(ix,r.name))
    if len(n): o['qn']=n[max(0,i-1)]
    if i>2 and n[i-1]==n[i-2]!=n[0]: o['bk']=[n[i-1],n[0]]
    if r.roof in('outdoors','open') and rain(r.weather): o['rn']=rain(r.weather)
    if r.roof=='outdoors' and (pd.notna(r.temp) or pd.notna(r.wind)): o['kw']=[None if pd.isna(r.temp) else round(r.temp),None if pd.isna(r.wind) else round(r.wind)]
    if isinstance(r.time_of_day,str): o['h']=int(pd.Timestamp(r.time_of_day[:19]).timestamp()//3600)
    return o
def gained(s):
    # what the play did before the flag, from the play description
    s=re.split(r'penalty on',s,flags=re.I)[0]
    if re.search('INTERCEPT|FUMBLE|MUFF|TOUCHDOWN|SAFETY|REVERSED|NULLIFIED',s): return None
    if 'incomplete' in s: return 0
    m=re.search(r'for (-?\d+) yards?',s)
    if m: return int(m[1])
    return 0 if 'for no gain' in s else None
# the clock stops until the snap late in a half whether the flag is accepted or declined (the last 2:00 of the 1st half and 5:00 of the game), so both choices cost the same time.
# Under 40 seconds the model is not reliable enough, and 10-second runoffs come in
LAST=40
out=[];skip={}
def no(k): skip[k]=skip.get(k,0)+1
for i,r in d[d.down.isin([1,2,3])&d.desc.str.contains('penalty on',case=False,na=False)&(d.qtr<=4)].dropna(subset=need).iterrows():
    s=str(r.desc)
    fl=re.findall(r'penalty on ([A-Z]{2,3})(?:-[^,]*)?, ([^,]+), (declined|offsetting|superseded|\d+ yards?)',s,flags=re.I)
    if len(re.findall('penalty on',s,flags=re.I))!=1 or len(fl)!=1: no('more than one flag');continue
    team,foul,what=fl[0];team={'JAC':'JAX','LAR':'LA'}.get(team,team);by='off' if team==r.posteam else 'def'
    if by=='off': y=10 if foul in TEN else 5 if foul in FIVE else 0;first=0
    else: y,first=DEF.get(foul,(0,0))
    if not y: no('other foul');continue
    run=foul in('Offensive Holding','Tripping','Illegal Use of Hands') and r['pass']!=1 and not re.search('pass|sacked|scramble',s) # penalties.js keeps these only when the choice was close
    if what.startswith(('off','sup','Off','Sup')): continue
    if r.qtr in(2,4) and r.quarter_seconds_remaining<=LAST: no('clock');continue
    g=gained(s) if what!='declined' else (None if (r.touchdown==1 or r.interception==1 or r.fumble==1 or pd.isna(r.yards_gained)) else int(r.yards_gained))
    if g is None: no('score, turnover or unclear');continue
    if r.down==1 and r.yardline_100<=20: no('1st down near the goal, too few plays to judge');continue
    b=dict(base(r),**extra(r));b.update(k='p',dn=int(r.down),ytg=int(r.ydstogo),yl=int(r.yardline_100),gain=g,by=by,foul=foul,yds=y,first=first,ch='decline' if what=='declined' else 'accept')
    if run: b['run']=1
    if b['ch']=='accept':
        n=d.loc[i+1:i+4];n=n[n.down.notna()]
        if not len(n) or n.iloc[0].posteam!=r.posteam: no('next play unclear');continue
        n=n.iloc[0]
        if by=='off' and int(n.down)!=int(r.down) and not(run and int(n.down)==1): no('next play unclear');continue # a hold far enough down the field can still leave a 1st down
        b['at']=dict(dn=int(n.down),ytg=int(n.ydstogo),yl=int(n.yardline_100))
    out.append(b)
# personal fouls on a touchdown: the scoring team kicks from about the 7 or goes for 2 from the 1
BIG='Unnecessary Roughness|Roughing the Passer|Face Mask|Unsportsmanlike Conduct|Taunting|Horse Collar|Low Block|Leaping|Disqualification|Lowering the Head'
for i,r in d[((d.extra_point_attempt==1)|(d.two_point_attempt==1))&(d.play_type!='no_play')&(d.qtr<=4)].dropna(subset=need).iterrows():
    two=r.two_point_attempt==1;y=r.yardline_100
    if (two and y!=1) or (not two and y not in(7,8)): continue
    p=d.loc[max(0,i-3):i-1];p=p[p.game_id==r.game_id]
    if (p.extra_point_attempt.eq(1)|p.two_point_attempt.eq(1)|p.desc.str.contains('extra point|TWO-POINT',na=False)).any(): continue
    f=re.findall(r'PENALTY on '+re.escape(str(r.defteam))+r'[^,]*, ('+BIG+')',' '.join(p.desc.dropna().astype(str)))
    if not f: continue
    b=dict(base(r),**extra(r));b.update(k='t',ch='two' if two else 'kick',yds=15,foul=f[-1],ok=bool(r.two_point_conv_result=='success') if two else r.extra_point_result=='good');out.append(b)
# points already on the board: a made field goal or extra point with a flag on the defense. Keep them, or take them off?
P5='Defensive Offside|Illegal Formation|Running Into the Kicker|Defensive Too Many Men on Field|Neutral Zone Infraction'.split('|');P5F=['Defensive Holding','Illegal Use of Hands']
P15='Leverage|Leaping|Roughing the Kicker|Unnecessary Roughness|Unsportsmanlike Conduct|Disqualification|Taunting|Face Mask|Low Block'.split('|');DURING=['Leverage','Leaping','Roughing the Kicker']
for i,r in d[d.desc.str.contains('(?:field goal|extra point) is GOOD',na=False)&d.desc.str.contains('penalty on',case=False,na=False)&(d.qtr<=4)].dropna(subset=need).iterrows():
    s=str(r.desc);fl=re.findall(r'penalty on ([A-Z]{2,3})(?:-[^,]*)?, ([^,]+), (declined|offsetting|superseded|\d+ yards?)(, enforced at|, enforced between)?',s,flags=re.I)
    if len(fl)!=1 or len(re.findall('penalty on',s,flags=re.I))!=1: no('kick, more than one flag');continue
    team,foul,what,how=fl[0];team={'JAC':'JAX','LAR':'LA'}.get(team,team);fg='field goal is GOOD' in s
    if team!=r.defteam or what[0] in 'osOS' : continue
    y,first,ko=(5,0,0) if foul in P5 else (5,1,0) if foul in P5F else (15,1,1) if foul in P15 else (0,0,0)
    if not y: no('kick, other foul');continue
    took='at' in how
    if not took and ko and foul not in DURING: no('kick, foul may have come after the play');continue
    if r.qtr in(2,4) and r.quarter_seconds_remaining<=LAST: no('kick, clock');continue
    b=dict(base(r),**extra(r));b.update(k='f' if fg else 'x',foul=foul,yds=y,first=first,ko=ko,ch='take' if took else 'keep')
    if fg:
        b.update(dn=int(r.down),ytg=int(r.ydstogo),yl=int(r.yardline_100))
        if took:
            n=d.loc[i+1:i+4];n=n[n.down.notna()&(n.game_id==r.game_id)]
            if not len(n) or n.iloc[0].posteam!=r.posteam: no('kick, next play unclear');continue
            n=n.iloc[0];b['at']=dict(dn=int(n.down),ytg=int(n.ydstogo),yl=int(n.yardline_100));b['res']=str(r.fixed_drive_result)
    else:
        # the score on a wiped-out try can come through without the touchdown's points settled, so read it from the row itself
        if took:
            n=d.loc[i+1:i+3];n=n[(n.game_id==r.game_id)&((n.two_point_attempt==1)|(n.extra_point_attempt==1))]
            if not len(n): no('try, next play unclear');continue
            n=n.iloc[0]
            if n.two_point_attempt!=1: b['ch']='keep'  # kicked again
            else: b['ok']=bool(n.two_point_conv_result=='success')
    out.append(b)
# what happened next: the first real play after the choice, and how that drive ended
if not HIST:
    ix={f'{g}_{int(p)}':i for i,g,p in zip(d.index,d.game_id,d.play_id)}
    for b in out:
        i=ix[b['id']];r=d.loc[i];n=d.loc[i+1:i+8];n=n[(n.game_id==r.game_id)&n.play_type.isin(['pass','run','punt','field_goal','extra_point','qb_kneel','qb_spike','kickoff'])]
        if len(n): b['nx']=re.sub(r'\s+',' ',re.sub(r'\b\d{1,2}-(?=[A-Z])','',re.sub(r'^\(\d*:?\d+\)\s*|\((Shotgun|No Huddle|No Huddle, Shotgun)\)\s*','',str(n.iloc[0].desc)))).strip()[:260]
        if pd.notna(r.fixed_drive_result): b['dr']=str(r.fixed_drive_result)
if HIST: json.dump([b for b in out if b['k'] in ('f','x')],open('scripts/penalty_history.json','w'),separators=(',',':'))
else: json.dump(out,open('data/penalties.json','w'))
print(len(out),skip)
