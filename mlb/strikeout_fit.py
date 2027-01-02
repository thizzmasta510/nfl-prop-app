import pandas as pd,numpy as np
from scipy.optimize import minimize
from scipy.stats import binom
R=pd.read_pickle('/tmp/mlb/rows.pkl');S=lambda x:1/(1+np.exp(-x))
R=R[(R.BF>0)]
tr=R[R.y.isin([2023,2024,2025])];te=R[R.y==2026]
FK=['lp','lps','lb','lu','lpk','home'];
def X(d):return np.c_[np.ones(len(d)),d[FK]]
def nll(b,d):
    e=d.lgk.values+X(d)@b;p=S(e);return -(d.K*np.log(p)+(d.BF-d.K)*np.log(1-p)).sum()/len(d)
b=minimize(nll,np.zeros(len(FK)+1),args=(tr,)).x;print('K-rate weights',dict(zip(['int']+FK,b.round(3))))
BFc=lambda d:np.c_[np.ones(len(d)),d.b1,d.b2,d.home,(d.rest<=4),(d.rest>=10),d.starts<5]
c=np.linalg.lstsq(BFc(tr),tr.BF,rcond=None)[0];print('batters-faced weights',c.round(3))
m=BFc(tr)@c;res=(tr.BF-m).values
# spread of batters faced: residuals, bucketed by expected BF; extra K-rate spread: day-to-day form
qs=np.quantile(m,[.15,.4,.7]);B=np.digitize(m,qs);hist=[np.histogram(res[B==i],bins=np.arange(-30.5,21.5))[0]/(B==i).sum() for i in range(4)];off=np.arange(-30,21)
gh,gw=np.polynomial.hermite.hermgauss(9)
def dist(d,sd,b=b):
    p0=d.lgk.values+X(d)@b;mm=BFc(d)@c;bb=np.digitize(mm,qs);out=np.zeros((len(d),21));n=np.arange(1,46)
    for j in range(len(d)):
        w=np.zeros(45);v=np.clip(np.round(mm[j]+off).astype(int),1,45);np.add.at(w,v-1,hist[bb[j]])
        for h,q in zip(gh,gw): out[j]+=q/np.sqrt(np.pi)*(w@binom.pmf(np.arange(21)[None,:],n[:,None],S(p0[j]+sd*np.sqrt(2)*h)))
    return out
s=tr.sample(1500,random_state=1)
best=min((-np.log(dist(s,sd)[np.arange(len(s)),np.minimum(s.K,20)]).mean(),sd) for sd in(0,.1,.15,.2,.25,.3));print('day-to-day K spread',best)
P=dist(te,best[1]);tail=np.c_[[P[:,n:].sum(1) for n in range(0,13)]].T
from sklearn.linear_model import LogisticRegression as LR
LT=lambda p:np.log(np.clip(p,.002,.998)/(1-np.clip(p,.002,.998)));Pt=dist(tr,best[1]);raw=tail.copy()
for n in range(2,13):     # small lean correction learned on 2023-2025 only
    tail[:,n]=LR(C=1e6).fit(LT(Pt[:,n:].sum(1))[:,None],tr.K>=n).predict_proba(LT(raw[:,n])[:,None])[:,1]
te=te.copy();te['mu']=(P*np.arange(21)).sum(1);np.save('/tmp/mlb/tail.npy',tail);te.to_pickle('/tmp/mlb/te.pkl')
print('\n2026 starts',len(te),'| mean K actual %.3f model %.3f | error (MAE) model %.3f, pitcher average only %.3f | corr %.3f vs %.3f'%(te.K.mean(),te.mu.mean(),abs(te.K-te.mu).mean(),abs(te.K-te.avg).mean(),np.corrcoef(te.K,te.mu)[0,1],np.corrcoef(te.K,te.avg)[0,1]))
print('\nline  actual  model   Brier model / constant')
for n in range(3,10):
    y=(te.K>=n).astype(int);p=tail[:,n];print(f'{n}+   {y.mean():.3f}   {p.mean():.3f}   {((p-y)**2).mean():.4f} / {((y.mean()-y)**2).mean():.4f}')
a=np.concatenate([tail[:,n] for n in range(3,10)]);y=np.concatenate([(te.K>=n) for n in range(3,10)])
print('\nmodel said  happened  n')
for lo in np.arange(0,1,.1):
    q=(a>=lo)&(a<lo+.1)
    if q.sum()>50:print(f'{a[q].mean():.3f}  {y[q].mean():.3f}  {q.sum()}')
# what each input adds: refit without it
base=nll(b,te);full=-np.log(P[np.arange(len(te)),np.minimum(te.K,20)]).mean()
FK0=FK[:]
for f in FK0[:5]:
    i=FK0.index(f)+1;con=[{'type':'eq','fun':lambda z,i=i:z[i]}];bb=minimize(nll,b,args=(tr,),constraints=con,method='SLSQP').x
    print(f'without {f}: K-rate log loss per start worse by {1000*(nll(bb,te)-base):+.2f} /1000')
z=te[(te.name=='Braxton Ashcraft')&(te.date=='2026-08-06')];print(z[['date','name','K','BF','mu']])
