import numpy as np,pandas as pd,sys
from sklearn.linear_model import LogisticRegression
R=pd.read_pickle('/tmp/mlb/bat.pkl');R=R[R.PA>0].reset_index(drop=True);tr=R[R.y.between(2023,2025)];te=R[R.y==2026].reset_index(drop=True)
from scipy.optimize import minimize
H=pd.read_pickle('/tmp/mlb/bat.pkl')
# multiplicative rate model per hit type: log rate = log league + a + b.x ; Poisson likelihood on counts with PA exposure
cnt={}
def X(d,i):
    return np.c_[np.ones(len(d)),d[f'r{i}'],d[f'f{i}'],d[f's{i}'],d[f'q{i}'],d[f'k{i}'],d.plat,d.home]
def rate(d,b,i):return np.exp(np.log(d[f'L{i}'].values)+X(d,i)@b)
def fit(d,y,i):
    x=X(d,i);o=np.log(d[f'L{i}'].values)+np.log(d.PA.values);pen=np.array([0]+[20]*7)
    f=lambda b:(np.exp(o+x@b).sum()-(y*(x@b)).sum()+(pen*b*b).sum()/2);j=lambda b:x.T@(np.exp(o+x@b)-y)+pen*b
    return minimize(f,np.zeros(x.shape[1]),jac=j,method='BFGS').x
# counts by type are needed
import pickle
T=pd.read_pickle('/tmp/mlb/types.pkl');key=lambda d:list(zip(d.id,d.b))
W=[]
for i in range(4):
    y=np.array([T.get(k,(0,0,0,0))[i] for k in key(tr)],float);W.append(fit(tr,y,i));print('type',['1B','2B','3B','HR'][i],W[-1].round(2))
# plate appearances given slot/home: empirical spread around expectation
tr_e=np.clip(np.round(tr.ePA*4)/4,3,5);pad={}
for v in np.unique(tr_e):
    z=tr.PA[tr_e==v];pad[v]=np.bincount(np.minimum(z,9),minlength=10)/len(z)
ks=np.array(sorted(pad))
def dist(d,M=17):
    p=np.c_[[rate(d,W[i],i) for i in range(4)]].T;q0=1-p.sum(1);e=np.clip(np.round(d.ePA.values*4)/4,3,5);w=np.array([pad[ks[abs(ks-x).argmin()]] for x in e])
    tb=np.zeros((len(d),M));tb[:,0]=1;h=np.zeros((len(d),10));h[:,0]=1;o=np.ones(len(d));TB=w[:,[0]]*tb;HH=w[:,[0]]*h;HR=w[:,0]*1.;ph=p.sum(1)[:,None]
    for n in range(1,10):
        t=tb*q0[:,None]
        for i,b in enumerate((1,2,3,4)):t[:,b:]+=tb[:,:-b]*p[:,[i]]
        tb=t;h2=h*(1-ph);h2[:,1:]+=h[:,:-1]*ph;h=h2;o=o*(1-p[:,3]);TB+=w[:,[n]]*tb;HH+=w[:,[n]]*h;HR=HR+w[:,n]*o
    return HH,TB,HR
from sklearn.linear_model import LogisticRegression as LR
def cols(d):
    HH,TB,HR=dist(d);o={'hr1':1-HR}
    for n in(1,2,3):o[f'h{n}']=HH[:,n:].sum(1)
    for n in(1,2,3,4,5,6):o[f'tb{n}']=TB[:,n:].sum(1)
    return pd.DataFrame(o).clip(.002,.998)
ct,ce=cols(tr),cols(te);lk=lambda p:np.log(p/(1-p))
for c in ct:      # small lean correction learned on 2023-2025 only
    n=int(c[-1]);y=((tr.HR if c[:2]=='hr' else tr.H if c[0]=='h' else tr.TB)>=n).astype(int);m=LR(C=1e6).fit(lk(ct[[c]].values),y);te[c]=m.predict_proba(lk(ce[[c]].values))[:,1]
te.to_pickle('/tmp/mlb/bte.pkl')
def rep(nm,p,y):
    y=y.astype(int);b=((p-y)**2).mean();c=((y.mean()-y)**2).mean();q=pd.qcut(p,5,duplicates='drop');g=pd.DataFrame(dict(p=p,y=y)).groupby(q,observed=True).mean()
    print(f'{nm}: happened {y.mean():.3f} model {p.mean():.3f} Brier gain {100*(1-b/c):.2f}% | fifths said/hit',' '.join(f'{a:.3f}/{z:.3f}' for a,z in g.values))
print('batter-games',len(te))
for n in(1,2,3):rep(f'hits {n}+',te[f'h{n}'],te.H>=n)
for n in(2,3,4,5):rep(f'bases {n}+',te[f'tb{n}'],te.TB>=n)
rep('home run 1+',te.hr1,te.HR>=1)
