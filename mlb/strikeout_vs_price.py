"""Strikeout model vs Kalshi prices, 2026. Rules written 2027-01-02 before any price comparison was run:
 - Model trained on 2023-2025 only. Price = hourly reading 1 hour before first pitch (lineups are usually out). Each pitcher-game-line once.
 - Lines with a bid and ask, spread 10c or less, mid 5-95c. Starters matched by name and date; the result must agree with Retrosheet.
 - TEST A (information): fit the weight on the model in log-odds on the first half of days, score the second half. Pass = log-loss gain interval, by game, above 0.
 - TEST B (money): second half of days, buy the side whose corrected chance (price moved by that weight) is 3+ points above its ask.
   Pass = 100+ bets and the interval for hit - price, by game, above 0. No fee; fee shown next to it.
 - Anything else printed is detail and cannot turn a fail into a pass."""
import sys,re,unicodedata,collections,random,numpy as np,pandas as pd
LK=lambda p:np.log(p/(1-p));S=lambda x:1/(1+np.exp(-x))
def nm(s):
    s=''.join(c for c in unicodedata.normalize('NFD',str(s).lower()) if not unicodedata.combining(c));s=re.sub(r"[.'’,-]",' ',s);return ' '.join(re.sub(r'\b(jr|sr|ii|iii|iv)\b',' ',s).split())
te=pd.read_pickle(sys.argv[2]).reset_index(drop=True);ix=collections.defaultdict(list)      # core.py, trained 2023-2025, 2026 rows
for i,(n,d) in enumerate(zip(te.name,te.date)):ix[(nm(n),d)].append(i)
P=pd.read_csv(sys.argv[1]);assert len(P)>5000 and P.start.min()<'2026-05-01','price file is not complete';C=collections.Counter();rows=[]
for r in P.itertuples():
    C['markets']+=1;day=r.start[:10];i=ix.get((nm(r.player),day))
    if not i:C['no start matched']+=1;continue
    if len(i)>1:C['doubleheader, skipped']+=1;continue
    i=i[0];n=int(r.line+.5);y=int(r.result=='yes')
    if (te.K[i]>=n)!=bool(y):C['result disagrees, skipped']+=1;continue
    if n<2:C['1+ line, not modelled']+=1;continue
    b,a=r.bid1,r.ask1
    if not(b>0 and a<1 and 0<a-b<=.1001) or n>12:C['no usable price']+=1;continue
    m=(a+b)/2
    if not .05<=m<=.95:C['price outside 5-95c']+=1;continue
    rows.append(dict(g=te.id[i],day=day,y=y,bid=b,ask=a,mid=m,mod=min(max(te[f'k{n}'][i],.005),.995),n=n,vol=r.volume,name=r.player,b0=r.bid0,a0=r.ask0))
D=pd.DataFrame(rows);print(dict(C),'| used',len(D),'games',D.g.nunique(),D.day.min(),D.day.max())
days=sorted(D.day.unique());cut=days[len(days)//2];E,T=D[D.day<cut],D[D.day>=cut];print('second half starts',cut,len(E),len(T))
ll=lambda p,y:-(y*np.log(p)+(1-y)*np.log(1-p));mix=lambda d,w:S(LK(d.mid)+w*(LK(d['mod'])-LK(d.mid)))
def ci(v,g,R=4000):
    z=pd.DataFrame(dict(v=np.asarray(v,float),g=np.asarray(g))).groupby('g').v.agg(['sum','count']).values;k=np.random.default_rng(7).integers(0,len(z),(R,len(z)));e=z[k,0].sum(1)/z[k,1].sum(1);return z[:,0].sum()/z[:,1].sum(),*np.quantile(e,[.025,.975])
wf=lambda d:min((ll(mix(d,w),d.y).mean(),w) for w in np.arange(-.5,1.51,.02))[1]
w=wf(E);g=ci(ll(T.mid,T.y)-ll(mix(T,w),T.y),T.g)
print(f'TEST A: weight on model {w:.2f}; log loss x1000 price {1e3*ll(T.mid,T.y).mean():.2f}, model {1e3*ll(T["mod"],T.y).mean():.2f}, mix {1e3*ll(mix(T,w),T.y).mean():.2f}; gain {1e3*g[0]:+.2f} [{1e3*g[1]:+.2f}, {1e3*g[2]:+.2f}] ->','PASS' if g[1]>0 else 'FAIL')
def bets(d,f,th):
    o=[d[f-d.ask>=th].assign(pr=lambda x:x.ask,hit=lambda x:x.y,side='over'),d[(1-f)-(1-d.bid)>=th].assign(pr=lambda x:1-x.bid,hit=lambda x:1-x.y,side='under')];return pd.concat(o)
def show(t,b):
    if len(b)<10:print(t,len(b),'bets');return None
    e=ci(b.hit-b.pr,b.g);print(f'{t}: {b.hit.sum()}-{len(b)-b.hit.sum()} hit {b.hit.mean():.1%} price {b.pr.mean():.1%} edge {1e2*e[0]:+.1f} [{1e2*e[1]:+.1f}, {1e2*e[2]:+.1f}] after fee {1e2*(b.hit-b.pr-.07*b.pr*(1-b.pr)).mean():+.1f} return {((b.hit-b.pr)/b.pr).mean():+.1%}');return e
b=bets(T,mix(T,w),.03);e=show('TEST B',b);print('->','TOO FEW BETS' if len(b)<100 else 'PASS' if e[1]>0 else 'FAIL')
print('\n-- detail --');print('best weight per half',wf(E),wf(T),'all',wf(D))
for th in(.01,.02,.05):show(f'corrected, {th*100:.0f}+ pts, second half',bets(T,mix(T,w),th))
for th in(.03,.05,.10):show(f'raw model, {th*100:.0f}+ pts, all',bets(D,D['mod'],th))
for s in('over','under'):x=bets(D,D['mod'],.05);show('raw 5+ '+s,x[x.side==s])
print('all lines: hit',D.y.mean().round(4),'mid',D.mid.mean().round(4),'model',D['mod'].mean().round(4),'| median spread',(D.ask-D.bid).median(),'median volume',D.vol.median())

