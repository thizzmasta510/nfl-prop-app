"""Retrosheet play-by-play -> one row per starting pitcher per game, plus each opposing starter's plate appearances."""
import glob,re,json,csv
NO=re.compile(r'^(NP|SB|CS|WP|PB|BK|DI|OA|PO|FLE)')
games=[]
for y in range(2022,2027):
    names={}
    for f in glob.glob(f'rs/seasons/{y}/*.ROS'):
        for r in csv.reader(open(f,encoding='latin1')): names[r[0]]=(r[2]+' '+r[1],r[3],r[4])
    for f in sorted(glob.glob(f'rs/seasons/{y}/*.EV?')):
        g=None
        for r in csv.reader(open(f,encoding='latin1')):
            if r[0]=='id':
                g=dict(id=r[1],y=y,info={},pit={},sp={},lu={0:[],1:[]},pa=[],hand=names);games.append(g)
            elif r[0]=='info': g['info'][r[1]]=r[2]
            elif r[0] in('start','sub'):
                t=int(r[3])
                if r[0]=='start' and int(r[4])>0: g['lu'][t].append(r[1])
                if r[5]=='1':
                    if r[0]=='start': g['sp'][t]=r[1]
                    g['pit'][t]=r[1]
            elif r[0]=='play':
                half=int(r[2]);e=r[6]
                if NO.match(e): continue
                g['pa'].append((half,r[3],g['pit'][1-half],int(e[0]=='K'),int(e[0]=='W' or e[0]=='I' ),int(e[:2]=='HR' or bool(re.match(r'H(/|\.|$|\d)',e)))  ,int(bool(re.match(r'(S\d|S/|S\.|S$|D\d|DGR|D/|T\d|H(R|/|\.|$|\d))',e))),r[5]))
out=[]
for g in games:
    i=g['info'];hand=g.pop('hand')
    out.append(dict(id=g['id'],y=g['y'],date=i['date'].replace('/','-'),time=i.get('starttime'),type=i.get('gametype','regular'),vis=i['visteam'],home=i['hometeam'],site=i['site'],ump=i.get('umphome'),temp=i.get('temp'),sp=g['sp'],lu=g['lu'],pa=g['pa'],names={p:hand.get(p) for p in set(g['lu'][0]+g['lu'][1]+list(g['sp'].values()))}))
out.sort(key=lambda g:(g['date'],g['id']));json.dump(out,open('games.json','w'))
import collections
for y in range(2022,2027):
    z=[g for g in out if g['y']==y];pa=[p for g in z for p in g['pa']];k=[sum(p[3] for p in g['pa'] if p[2]==s and p[0]==1-t) for g in z for t,s in g['sp'].items()]
    print(y,collections.Counter(g['type'] for g in z),'PA',len(pa),'K%',round(sum(p[3] for p in pa)/len(pa),4),'hits',sum(p[6] for p in pa),'HR',sum(p[5] for p in pa),'K per start',round(sum(k)/len(k),3))
