# Finds every real accept or decline choice, and every flag on a touchdown, this season. Writes data/penalties.json for scripts/penalties.js
import pandas as pd,json,re
d=pd.read_csv('data/pbp.csv.gz',low_memory=False);d=d[d.season_type.isin(['REG','POST'])].reset_index(drop=True)
L=dict(LA='LAR');N=lambda t:L.get(t,t)
TEN=['Offensive Holding','Offensive Pass Interference','Illegal Use of Hands','Tripping'];FIVE=['Illegal Shift','Illegal Motion','Illegal Formation','Ineligible Downfield Pass','Offensive Too Many Men on Field','Offensive Offside']
DEF={'Defensive Holding':(5,1),'Illegal Contact':(5,1),'Defensive Offside':(5,0),'Defensive Too Many Men on Field':(5,0),'Neutral Zone Infraction':(5,0)}
need=['spread_line','total_line','posteam_timeouts_remaining','defteam_timeouts_remaining','score_differential']
def base(r):
    h=r.posteam==r.home_team
    return dict(id=f'{r.game_id}_{int(r.play_id)}',w=int(r.week),g=f'{N(r.away_team)} at {N(r.home_team)}',tm=N(r.posteam),op=N(r.defteam),q=int(r.qtr),t=int(r.quarter_seconds_remaining),sd=int(r.score_differential),pt=int(r.posteam_timeouts_remaining),dt=int(r.defteam_timeouts_remaining),spread=float(r.spread_line if h else -r.spread_line),total=float(r.total_line),home=int(h),out=bool(r.roof=='outdoors'),recv=bool((r.home_opening_kickoff==0) if h else (r.home_opening_kickoff==1)),fin=[int(r.home_score),int(r.away_score)] if h else [int(r.away_score),int(r.home_score)],cp=(r.home_coach if h else r.away_coach),cd=(r.away_coach if h else r.home_coach),desc=re.sub(r'^\(\d*:?\d+\)\s*','',str(r.desc)))
def gained(s):
    # what the play did before the flag, from the play description
    s=re.split(r'penalty on',s,flags=re.I)[0]
    if re.search('INTERCEPT|FUMBLE|MUFF|TOUCHDOWN|SAFETY|REVERSED|NULLIFIED',s): return None
    if 'incomplete' in s: return 0
    m=re.search(r'for (-?\d+) yards?',s)
    if m: return int(m[1])
    return 0 if 'for no gain' in s else None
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
    if foul in('Offensive Holding','Tripping','Illegal Use of Hands') and r['pass']!=1 and not re.search('pass|sacked|scramble',s): no('run, spot of foul unknown');continue
    if what.startswith(('off','sup','Off','Sup')): continue
    if (r.qtr==2 and r.quarter_seconds_remaining<=120) or (r.qtr==4 and r.quarter_seconds_remaining<=300): no('clock');continue
    g=gained(s) if what!='declined' else (None if (r.touchdown==1 or r.interception==1 or r.fumble==1) else int(r.yards_gained))
    if g is None: no('score, turnover or unclear');continue
    if r.down==1 and r.yardline_100<=20: no('1st down near the goal, too few plays to judge');continue
    b=base(r);b.update(k='p',dn=int(r.down),ytg=int(r.ydstogo),yl=int(r.yardline_100),gain=g,by=by,foul=foul,yds=y,first=first,ch='decline' if what=='declined' else 'accept')
    if b['ch']=='accept':
        n=d.loc[i+1:i+4];n=n[n.down.notna()]
        if not len(n) or n.iloc[0].posteam!=r.posteam: no('next play unclear');continue
        n=n.iloc[0]
        if by=='off' and int(n.down)!=int(r.down): no('next play unclear');continue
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
    b=base(r);b.update(k='t',ch='two' if two else 'kick',yds=15,foul=f[-1],ok=bool(r.two_point_conv_result=='success') if two else r.extra_point_result=='good');out.append(b)
json.dump(out,open('data/penalties.json','w'));print(len(out),skip)
