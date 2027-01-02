import json,collections,numpy as np,pandas as pd
from sklearn.linear_model import Ridge
G=[g for g in json.load(open('/tmp/mlb/games.json')) if g['type']!='allstar']
# point-in-time state, decayed by day so old form counts less
class D:
    def __init__(s,half): s.h=half;s.v=collections.defaultdict(lambda:[0.,0.,None])
    def get(s,k,d):
        a=s.v.get(k)
        if not a:return 0.,0.
        w=.5**((d-a[2])/s.h);return a[0]*w,a[1]*w
    def add(s,k,d,x,n):
        a,b=s.get(k,d);s.v[k]=[a+x,b+n,d]
LK=lambda p:np.log(p/(1-p))
pk,pks,bk,bhand,ub,park,tm=D(400),D(60),D(400),D(500),D(700),D(900),D(250)
bf,bfs=D(200),D(40);last={};cnt=collections.Counter();lg=D(200);rows=[]
for g in G:
    d=pd.Timestamp(g['date']).toordinal();a,b=lg.get('k',d);L=a/b if b else .225
    byp=collections.defaultdict(list)
    for p in g['pa']: byp[p[2]].append(p)
    for t in('0','1'):
        sp=g['sp'].get(t) or g['sp'].get(int(t))
        if not sp: continue
        o='1' if t=='0' else '0';lu=(g['lu'].get(o) or [])[:9];hand=(g['names'].get(sp) or [0,0,'R'])[2]
        mine=[p for p in byp[sp] if p[0]==1-int(t)];K=sum(p[3] for p in mine)
        x,n=pk.get(sp,d);xs,ns=pks.get(sp,d)
        pr=(x+L*90)/(n+90);prs=(xs+pr*60)/(ns+60)
        bq=[]
        for h in lu:
            u,m=bk.get(h,d);q=(u+L*80)/(m+80);u,m=bhand.get((h,hand),d);bq.append((u+q*120)/(m+120))
        bq=np.mean(bq) if bq else L
        u,m=ub.get(g['ump'],d);um=(u+L*600)/(m+600);u,m=park.get(g['site'],d);pa=(u+L*1500)/(m+1500)
        u,m=bf.get(sp,d);b1=(u+21.5*3)/(m+3);u,m=bfs.get(sp,d);b2=(u+b1*2)/(m+2)
        rest=min(d-last.get(sp,d-10),15)
        rows.append(dict(id=g['id'],date=g['date'],y=g['y'],type=g['type'],sp=sp,name=(g['names'].get(sp) or [sp])[0],team=g['vis'] if t=='0' else g['home'],opp=g['home'] if t=='0' else g['vis'],home=int(t),K=K,BF=len(mine),starts=cnt[sp],
          lp=LK(pr)-LK(L),lps=LK(prs)-LK(pr),lb=LK(bq)-LK(L),lu=LK(um)-LK(L),lpk=LK(pa)-LK(L),b1=b1,b2=b2,rest=rest,L=L,lgk=LK(L),avg=(x/max(n,1))*b1 if n else L*21.5))
    for s,z in byp.items():
        k=sum(p[3] for p in z);pk.add(s,d,k,len(z));pks.add(s,d,k,len(z))
    for s in g['sp'].values(): bf.add(s,d,len([p for p in byp[s]]),1);bfs.add(s,d,len(byp[s]),1);last[s]=d;cnt[s]+=1
    hd={s:(g['names'].get(s) or [0,0,'R'])[2] for s in g['sp'].values()}
    for h,bt,s,k,*_ in g['pa']:
        bk.add(bt,d,k,1)
        if s in hd: bhand.add((bt,hd[s]),d,k,1)
    k=sum(p[3] for p in g['pa']);n=len(g['pa'])
    ub.add(g['ump'],d,k,n);park.add(g['site'],d,k,n);lg.add('k',d,k,n)
R=pd.DataFrame(rows);R.to_pickle('/tmp/mlb/rows.pkl')
