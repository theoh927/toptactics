# Keeps plays.bin current: past seasons stay as they are, this season is rebuilt from the graded weeks.
import json,struct
S=json.load(open('spots.json'));T=S['teams'];info=json.load(open('season.json'));Y=info['season'];b=open('plays.bin','rb').read()
old=[b[i:i+10] for i in range(0,len(b),10)];keep=[x for x in old if 2015+(struct.unpack('<H',x[5:7])[0]>>8)<Y]
band=lambda e:0 if e>=.02 else 1 if e>=.01 else 2 if e>0 else 3 if e>-.01 else 4 if e>-.02 else 5
new=[]
for w in info['weeks']:
    for r in json.load(open(f'weeks/{w}.json')):
        if r['k']!='4':continue
        new.append(struct.pack('<BBBHHBBB',min(r['ytg'],60),r['yl'],r['sd']+80,(r['q']-1)<<10|r['t'],(Y-2015)<<8|w<<3|{'go':0,'fg':1,'punt':2}[r['ch']]<<1|int(bool(r['ok'])),T.index(r['tm']),T.index(r['op']),band(r['e']) if .03<r['wp']<.97 else 7))
assert len(keep)>40000 and new
open('plays.bin','wb').write(b''.join(keep+new));S.update(through=f"week {info['weeks'][-1]} of {Y}",n=len(keep)+len(new));json.dump(S,open('spots.json','w'),separators=(',',':'));print('plays',len(old),'->',len(keep)+len(new),'this season',len(new))
