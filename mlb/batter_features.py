"""Batter props: hits, total bases, home runs for every starting batter. Point-in-time features, then a per-plate-appearance outcome model."""
import json,csv,glob,re,collections,numpy as np,pandas as pd
NO=re.compile(r'^(NP|SB|CS|WP|PB|BK|DI|OA|PO|FLE)')
def base(e):
    if re.match(r'(S\d|S/|S\.|S$|S!|S\+)',e):return 1
    if re.match(r'(D\d|DGR|D/|D\.|D$)',e):return 2
    if re.match(r'(T\d|T/|T\.|T$)',e):return 3
    if re.match(r'(HR|H/|H\.|H$|H\d)',e):return 4
    return 0
H=collections.defaultdict(list)     # game id -> [(half,batter,pitcher,bases,isAB)]
B={};P={};names={}
for y in range(2022,2027):
    for f in glob.glob(f'/tmp/mlb/rs/seasons/{y}/*.ROS'):
        for r in csv.reader(open(f,encoding='latin1')):names[r[0]]=r[2]+' '+r[1];B[r[0]]=r[3];P[r[0]]=r[4]
    for f in glob.glob(f'/tmp/mlb/rs/seasons/{y}/*.EV?'):
        g=None;pit={}
        for r in csv.reader(open(f,encoding='latin1')):
            if r[0]=='id':g=r[1];pit={}
            elif r[0] in('start','sub') and r[5]=='1':pit[int(r[3])]=r[1]
            elif r[0]=='play' and not NO.match(r[6]):H[g].append((int(r[2]),r[3],pit.get(1-int(r[2])),base(r[6])))
G=[g for g in json.load(open('/tmp/mlb/games.json')) if g['type']!='allstar']
class D:
    def __init__(s,half):s.h=half;s.v={}
    def get(s,k,d):
        a=s.v.get(k)
        if a is None:return np.zeros(5)
        return a[0]*.5**((d-a[1])/s.h)
    def add(s,k,d,x):s.v[k]=(s.get(k,d)+x,d)
bat,batf,bs,pi,pk,lg,pam=D(450),D(45),D(500),D(450),D(900),D(200),D(60);rows=[]
def sm(x,p,n):return (x[:4]+p*n)/(x[4]+n)          # rates of 1B,2B,3B,HR per PA, pulled toward p
N=np.array([250,400,600,220.]);NP=np.array([500,700,900,400.])
for g in G:
    d=pd.Timestamp(g['date']).toordinal();L=lg.get('l',d);L=L[:4]/L[4] if L[4]>500 else np.array([.143,.044,.0035,.029]);pa=H[g['id']]
    pv=pk.get(g['site'],d);pf=sm(pv,L,2500)
    for t in(0,1):
        lu=(g['lu'].get(str(t)) or [])[:9];sp=g['sp'].get(str(1-t));ph=P.get(sp,'R');q=sm(pi.get(sp,d),L,NP)
        for o,b in enumerate(lu):
            mine=[x[3] for x in pa if x[0]==t and x[1]==b];r=sm(bat.get(b,d),L,N);f=sm(batf.get(b,d),r,np.full(4,120.));s=sm(bs.get((b,ph),d),r,np.full(4,250.))
            a=pam.get((t,o),d);e=a[0]/a[4] if a[4]>5 else 4.5-.11*o
            hb=B.get(b,'R');plat=int((hb=='L' and ph=='R')or(hb=='R' and ph=='L')or hb=='B')
            rows.append((g['id'],g['date'],g['y'],b,names.get(b,b),g['vis'] if t==0 else g['home'],t,o+1,len(mine),sum(x>0 for x in mine),sum(mine),sum(x==4 for x in mine),e,plat,*np.log(r/L),*np.log(f/r),*np.log(s/r),*np.log(q/L),*np.log(pf/L),*L))
            if mine:pam.add((t,o),d,np.array([len(mine),0,0,0,1.]))
    for h,b,p,x in pa:
        v=np.array([x==1,x==2,x==3,x==4,1.],float)
        bat.add(b,d,v);batf.add(b,d,v);bs.add((b,P.get(p,'R')),d,v);pi.add(p,d,v);pk.add(g['site'],d,v);lg.add('l',d,v)
c='id date y b name team home slot PA H TB HR ePA plat'.split()+[a+str(i) for a in('r','f','s','q','k','L') for i in range(4)]
R=pd.DataFrame(rows,columns=c);R.to_pickle('/tmp/mlb/bat.pkl');print(len(R),R.groupby('y')[['PA','H','TB','HR']].mean().round(3))
T=collections.defaultdict(lambda:[0,0,0,0])
for g,v in H.items():
    for h,b,p,x in v:
        if x:T[(g,b)][x-1]+=1
import pickle;pickle.dump(dict(T),open('/tmp/mlb/types.pkl','wb'))
