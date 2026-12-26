import sys;sys.path.insert(0,'/home/claude')
exec(open('/home/claude/fix.py').read().split("if __name__")[0].replace("E0=grid();np.save('/home/claude/E0.npy',E0)","E0=np.load('/home/claude/E0.npy')"))
sv.pd.read_pickle=lambda p:full
D=tame(table(sv.V(),False));j=[look(D,MG,np.full(41,int(t)),np.full(41,69)) for t in TG if t<=1200]
# for the team that just scored, lead -20..20
o=[[round(float(-r[40-i])*.75,3) for i in range(41)] for r in j]
json.dump({'t':[int(t) for t in TG if t<=1200],'d':o},open('/home/claude/late.json','w'),separators=(',',':'))
import os;print(os.path.getsize('/home/claude/late.json'));print(np.abs(np.array(o)).max(1).round(2))
