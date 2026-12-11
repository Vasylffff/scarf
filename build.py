"""Discover Uni CSVs + rankings -> site/data.js. Every dimension ends up 0..100 (100 = right-hand pole)."""
import pandas as pd,numpy as np,json,re,os
from sklearn.experimental import enable_iterative_imputer
from sklearn.impute import IterativeImputer
from sklearn.linear_model import BayesianRidge
R='data/raw/'; K=['PUBUKPRN','UKPRN','KISCOURSEID','KISMODE']
rd=lambda f,**k: pd.read_csv(R+f+'.csv',dtype=str,**k)
c=rd('KISCOURSE'); c=c[c.TITLE.notna()].reset_index(drop=True)
def join(f,cols,pop):
    """population-weighted mean over the subject rows of a joint-honours course"""
    t=rd(f)[K+cols+[pop]]; v=t[cols].apply(pd.to_numeric,errors='coerce'); w=pd.to_numeric(t[pop],errors='coerce').fillna(1).clip(lower=1)
    t=t[K].copy(); 
    for x in cols: t[x]=v[x]*w; t['_'+x]=w.where(v[x].notna())
    g=t.groupby(K)[cols+['_'+x for x in cols]].sum(min_count=1)
    return pd.DataFrame({x:g[x]/g['_'+x] for x in cols}).reset_index()
T=['T%d'%i for i in range(1,8)]
tar={'T001':24,'T048':56,'T064':72,'T080':88,'T096':104,'T112':120,'T128':136,'T144':152,'T160':168,'T176':184,'T192':200,'T208':216,'T224':232,'T240':250}
for f,cols,pop in [('NSS',T+['Q3','Q5','Q9','Q26'],'NSSPOP'),('EMPLOYMENT',['WORKSTUDY','STUDY','BOTH','WORK'],'EMPPOP'),('JOBTYPE',['PROFMAN'],'JOBPOP'),('GOVOICEWORK',['GOWORKMEAN','GOWORKSKILLS'],'GOWORKPOP'),('GOSALARY',['GOINSTMED'],'GOSALPOP'),('LEO5',['LEO5INSTMED'],'LEO5POP'),('CONTINUATION',['UCONT'],'CONTPOP'),('TARIFF',list(tar),'TARPOP')]:
    c=c.merge(join(f,cols,pop),on=K,how='left')
tt=c[list(tar)]; c['tariff']=np.where(tt.sum(axis=1)>50,(tt*pd.Series(tar)).sum(axis=1)/tt.sum(axis=1),np.nan)
c['nss']=c[T].mean(axis=1)
# 25th / 75th percentile of entrants' UCAS points, interpolated inside each 16-point band
lo=np.array([0]+[48+16*i for i in range(13)]); hi=np.append(lo[1:],260)
def quant(row,q):
    v=np.nan_to_num(row); t=v.sum()
    if t<=50: return np.nan
    cum=np.cumsum(v)/t; b=int(np.searchsorted(cum,q)); prev=cum[b-1] if b else 0
    return lo[b]+(hi[b]-lo[b])*(q-prev)/(cum[b]-prev)
for q,n in ((.25,'q25'),(.75,'q75')): c[n]=[quant(r,q) for r in tt.values.astype(float)]
# --- graduate jobs -> hand-scored (teamwork, hands-on, industry) 0..1 : the only judgement table in the build
J={'Business and public service':(.6,.5,.8),'Elementary':None,'Administrative occ':None,'Sales occ':None,'Customer service':None,'Secretarial':None,'Managers':(.8,.5,.9),'Teaching Prof':(.8,.6,.3),'Business, Research':(.5,.3,.7),'Finance Prof':(.4,.3,1),'Science, engineering':(.6,.8,.6),'Artistic':(.3,.8,.7),'Information Tech':(.5,.6,1),'Skilled trades':(.4,1,.8),'Welfare and housing':(.8,.7,.3),'Teaching and Childcare S':(.8,.7,.3),'Natural and social':(.4,.4,.0),'Media Prof':(.6,.5,.8),'Leisure':(.7,.8,.7),'Engineering prof':(.7,.7,.9),'Caring':(.9,.9,.3),'Process':None,'Protective':(1,.9,.3),'Web and':(.4,.8,1),'Architects':(.7,.7,.9),'Business and Financial P':(.8,.4,1),'Sports':(.8,1,.6),'Conservation':(.5,.6,.3),'Quality':(.4,.4,.8),'Legal':(.3,.2,.6),'Design occ':(.3,.9,.9),'Therapy':(.8,.9,.3),'Teaching and Childcare A':(.8,.7,.3),'Other Health':(.8,.9,.3),'Nursing':(1,1,.3),'Welfare P':(.7,.7,.2),'Health assoc':(.9,.9,.3),'Other Educ':(.6,.4,.2),'Animal care':(.6,1,.5),'Research and Dev':(.4,.3,.0),'Librar':(.2,.3,.2),'Medical Pr':(.9,.8,.3),'Veterinary':(.8,.9,.4),'Veterinarians':(.7,.9,.4),'Community':(.6,.7,.3)}
def js(j):
    for p,v in J.items():
        if j.startswith(p): return v
    raise KeyError(j)
jl=rd('JOBLIST'); m={j:js(j) for j in jl.JOB.unique()}; jl=jl[jl.JOB.map(lambda j:m[j] is not None)].copy()
jl['w']=pd.to_numeric(jl.PERC,errors='coerce').fillna(1).clip(lower=1)
for n,x in enumerate('tpi'): jl[x]=jl.JOB.map(lambda j:m[j][n])*jl.w
g=jl.groupby(K)[['w','t','p','i']].sum(); g=g[g.w>=20]
c=c.merge(pd.DataFrame({'jt':g.t/g.w,'jp':g.p/g.w,'ji':g.i/g.w}).reset_index(),on=K,how='left')
acc=rd('ACCREDITATION')[K].drop_duplicates().assign(acc=1.); c=c.merge(acc,on=K,how='left'); c['acc']=c['acc'].fillna(0)
s=rd('SBJ'); s['g']=s.SBJ.str[:5]; c=c.merge(s.groupby(K).g.agg(lambda x:sorted(set(x))).reset_index(),on=K,how='left'); c['g']=c.g.map(lambda x:x if isinstance(x,list) else ['CAH23'])
s1=s.drop_duplicates(K)[K+['SBJ']]; c=c.merge(s1,on=K,how='left')
# --- location
C=[('London',51.51,-.12,9000,'London'),('Birmingham',52.48,-1.9,1150,'West Midlands'),('Manchester',53.48,-2.24,1200,'North West'),('Leeds',53.8,-1.55,800,'Yorkshire & Humber'),('Sheffield',53.38,-1.47,580,'Yorkshire & Humber'),('Bradford',53.79,-1.75,540,'Yorkshire & Humber'),('Liverpool',53.41,-2.98,600,'North West'),('Bristol',51.45,-2.59,550,'South West'),('Newcastle',54.98,-1.61,400,'North East'),('Nottingham',52.95,-1.15,450,'East Midlands'),('Leicester',52.63,-1.13,420,'East Midlands'),('Coventry',52.41,-1.51,400,'West Midlands'),('Southampton',50.91,-1.4,290,'South East'),('Portsmouth',50.8,-1.09,240,'South East'),('Brighton',50.83,-.14,290,'South East'),('Plymouth',50.37,-4.14,265,'South West'),('Hull',53.75,-.34,270,'Yorkshire & Humber'),('Wolverhampton',52.59,-2.13,265,'West Midlands'),('Stoke-on-Trent',53,-2.18,258,'West Midlands'),('Derby',52.92,-1.48,262,'East Midlands'),('Northampton',52.24,-.9,245,'East Midlands'),('Norwich',52.63,1.3,200,'East of England'),('Reading',51.45,-.97,240,'South East'),('Luton',51.88,-.42,225,'East of England'),('Milton Keynes',52.04,-.76,260,'South East'),('Oxford',51.75,-1.26,165,'South East'),('Cambridge',52.2,.12,150,'East of England'),('York',53.96,-1.08,145,'Yorkshire & Humber'),('Exeter',50.72,-3.53,135,'South West'),('Bath',51.38,-2.36,95,'South West'),('Bournemouth',50.72,-1.88,195,'South West'),('Cheltenham',51.9,-2.08,118,'South West'),('Canterbury',51.28,1.08,55,'South East'),('Durham',54.78,-1.57,50,'North East'),('Sunderland',54.9,-1.38,170,'North East'),('Middlesbrough',54.57,-1.23,145,'North East'),('Lancaster',54.05,-2.8,50,'North West'),('Preston',53.76,-2.7,150,'North West'),('Chester',53.19,-2.89,90,'North West'),('Carlisle',54.89,-2.93,75,'North West'),('Lincoln',53.23,-.54,105,'East Midlands'),('Loughborough',52.77,-1.2,60,'East Midlands'),('Worcester',52.19,-2.22,103,'West Midlands'),('Hereford',52.06,-2.72,60,'West Midlands'),('Telford',52.68,-2.45,150,'West Midlands'),('Colchester',51.89,.9,130,'East of England'),('Ipswich',52.06,1.16,140,'East of England'),('Peterborough',52.57,-.24,200,'East of England'),('Southend',51.54,.71,180,'East of England'),('Chelmsford',51.74,.47,110,'East of England'),('Guildford',51.24,-.57,78,'South East'),('Winchester',51.06,-1.31,45,'South East'),('Chichester',50.84,-.78,27,'South East'),('Medway',51.39,.54,275,'South East'),('High Wycombe',51.63,-.75,75,'South East'),('Hastings',50.86,.57,92,'South East'),('Falmouth',50.15,-5.07,24,'South West'),('Truro',50.26,-5.05,22,'South West'),('Taunton',51.01,-3.1,60,'South West'),('Swindon',51.56,-1.78,185,'South West'),('Huddersfield',53.65,-1.78,160,'Yorkshire & Humber'),('Scarborough',54.28,-.4,60,'Yorkshire & Humber'),('Grimsby',53.57,-.08,88,'Yorkshire & Humber'),('Blackpool',53.82,-3.05,140,'North West'),('Edinburgh',55.95,-3.19,525,'Scotland'),('Glasgow',55.86,-4.25,635,'Scotland'),('Aberdeen',57.15,-2.1,200,'Scotland'),('Dundee',56.46,-2.97,150,'Scotland'),('St Andrews',56.34,-2.8,18,'Scotland'),('Stirling',56.12,-3.94,37,'Scotland'),('Inverness',57.48,-4.22,48,'Scotland'),('Cardiff',51.48,-3.18,365,'Wales'),('Swansea',51.62,-3.94,240,'Wales'),('Newport',51.58,-3,150,'Wales'),('Aberystwyth',52.41,-4.08,15,'Wales'),('Bangor',53.23,-4.13,18,'Wales'),('Wrexham',53.05,-2.99,65,'Wales'),('Carmarthen',51.86,-4.3,15,'Wales'),('Lampeter',52.11,-4.08,3,'Wales'),('Belfast',54.6,-5.93,345,'Northern Ireland'),('Derry',55,-7.31,85,'Northern Ireland'),('Coleraine',55.13,-6.67,25,'Northern Ireland')]
cn=np.array([x[0] for x in C]); cl=np.array([[x[1],x[2]] for x in C]); cp=np.array([x[3] for x in C])
CC={'XG':'Northern Ireland','XH':'Scotland','XI':'Wales'}
L=rd('LOCATION'); la=L[['LATITUDE','LONGITUDE']].astype(float).values
D=np.hypot((la[:,None,0]-cl[None,:,0])*111,(la[:,None,1]-cl[None,:,1])*111*np.cos(np.radians(la[:,None,0])))
eff=D.copy(); eff[:,0]-=18  # Greater London is wide
near=eff.argmin(1); L['city']=[cn[n] if eff[i,n]<14 else 'near '+cn[n] for i,n in enumerate(near)]
L['reg']=[CC.get(L.LOCCOUNTRY[i],C[n][4]) for i,n in enumerate(near)]
L['reg']=[r if (L.LOCCOUNTRY[i] in CC) or r not in CC.values() else 'North West' for i,r in enumerate(L.reg)]
L['urb']=(np.log(cp)[None,:]-np.maximum(D-np.array([15]+[4]*(len(C)-1)),0)/9).max(1)
cl_=rd('COURSELOCATION').merge(L[['UKPRN','LOCID','city','reg','urb']].drop_duplicates(['UKPRN','LOCID']),on=['UKPRN','LOCID'],how='left').dropna(subset=['city']).drop_duplicates(K)
c=c.merge(cl_[K+['city','reg','urb']],on=K,how='left')
# --- provider
inst=rd('INSTITUTION').drop_duplicates('PUBUKPRN').set_index('PUBUKPRN'); rk=pd.read_csv('data/rankings.csv',dtype={'PUBUKPRN':str}).set_index('PUBUKPRN')
RG=['University of Birmingham','University of Bristol','University of Cambridge','Cardiff University','Durham University','University of Edinburgh','University of Exeter','University of Glasgow','Imperial College London',"King's College London",'University of Leeds','University of Liverpool','London School of Economics','University of Manchester','Newcastle University','University of Nottingham','University of Oxford','Queen Mary University of London',"Queen's University Belfast",'University of Sheffield','University of Southampton','University College London','University of Warwick','University of York']
assert set(RG)<=set(rk.wiki), set(RG)-set(rk.wiki)
def pname(p):
    n=re.sub(r' \((Part of|trading).*','',inst.LEGAL_NAME.get(p,'?')).strip()
    # only the wiki spelling for ranked universities; legal names for everything else
    return rk.wiki[p] if p in rk.index and (rk.uk[p]==rk.uk[p]) else n.rstrip('.')
c['prov']=c.PUBUKPRN.map(pname); c['rg']=c.prov.isin(RG).astype(float)
c['ukr']=c.PUBUKPRN.map(rk.uk)
wr=rk[['QS_W','THE_W']].mean(axis=1).fillna(rk.ARWU_W); c['wr']=c.PUBUKPRN.map(wr)
tef=rd('TEFOutcome').drop_duplicates('PUBUKPRN').set_index('PUBUKPRN').OVERALL_RATING; c['tef']=c.PUBUKPRN.map(tef).fillna('')
# --- impute the gaps (BayesianRidge, chained) using the course's own numbers + provider + subject averages
num=['nss','T1','T3','T4','Q26','Q3','Q5','Q9','WORKSTUDY','STUDY','PROFMAN','GOWORKMEAN','GOWORKSKILLS','GOINSTMED','LEO5INSTMED','UCONT','tariff','jt','jp','ji']
obs=c[num].notna()
sb=c.SBJ.fillna('CAH23-01-01').str[:8]
def feats(X):
    G=X.mean()
    def shr(key):
        g=X.groupby(key); return ((g.transform('sum')+5*G)/(g.transform('count')+5))
    u=shr(c.PUBUKPRN); v=shr(sb)
    return pd.concat([X,u.add_suffix('_u'),v.add_suffix('_s')],axis=1)
def fill(X): 
    F=feats(X); sd=F.std(); mu=F.mean(); z=(F-mu)/sd
    out=IterativeImputer(BayesianRidge(),max_iter=6,random_state=0,n_nearest_features=None).fit_transform(z)
    return pd.DataFrame(out[:,:len(num)],columns=num,index=X.index)*sd[num]+mu[num]
rng=np.random.default_rng(0); print('imputation hold-out (10% of known values hidden):')
X=c[num].copy(); H=obs&(rng.random(obs.shape)<.1); f=fill(X.mask(H)); rep={}
for n in num:
    h=H[n]; y=c.loc[h,n]; base=c.loc[~H[n],n].mean(); r2=1-((y-f.loc[h,n])**2).sum()/((y-base)**2).sum(); rep[n]=round(r2,2)
print(rep)
X=fill(c[num]).where(~obs,c[num])
pct=lambda s:s.rank(pct=True)
z=lambda s:(s-s.mean())/s.std()
sand=c.SANDWICH.map({'0':0,'1':.8,'2':1}).astype(float)
t=c.TITLE.str.lower()
theo=t.str.contains('theor|philosoph|mathemat|history|classic|literature|pure ').astype(float); prac=t.str.contains(r'practi|applied|professional|placement|industr|clinical|nursing|apprentic').astype(float)
ind=t.str.contains(r'industr|placement|professional|business|sandwich|commerc').astype(float); sci=t.str.contains(r'research|msci|science').astype(float)
lg=lambda r,n:(1-np.log(r.clip(lower=1))/np.log(n)).clip(0,1)
d=pd.DataFrame({
 'russell':c.rg*100,
 'uk':lg(c.ukr.clip(lower=1),140).fillna(0)*0.5*100+(1-c.ukr/140).clip(0,1).fillna(0)*50,
 'world':lg(c.wr,2000).fillna(0)*100,
 'selective':pct(X.tariff)*100,
 'practical':pct(.8*z(X.jp)+.5*z(sand)+.4*z(X.Q9-X.Q5)+.4*z(X.GOWORKSKILLS)+.3*z(c.acc)+.4*(prac-theo))*100,
 'team':pct(z(X.jt)+.15*z(c.acc))*100,
 'industry':pct(z(X.ji)+.5*z(sand)-.6*z(X.STUDY)+.5*(ind-sci)-.2*z(X.Q3))*100,
 'parttime':(c.KISMODE=='02')*100.,
 'placement':sand*100,
 'abroad':c.YEARABROAD.map({'0':0,'1':80,'2':100}).astype(float),
 'online':c.DISTANCE.map({'0':0,'1':100,'2':60}).astype(float),
 'city':pct(c.urb.fillna(c.urb.median()))*100,
 'teaching':pct(X.T1)*100,
 'support':pct(X.T4+X['T3'])*100,
 'wellbeing':pct(X.Q26)*100,
 'salary':pct(X.GOINSTMED+.3*X.LEO5INSTMED)*100,
 'jobs':pct(z(X.PROFMAN)+.5*z(X.WORKSTUDY))*100,
 'meaning':pct(X.GOWORKMEAN)*100,
 'finish':pct(X.UCONT)*100,
 'accredited':c.acc*100,
})
src={'selective':'tariff','practical':'jp','team':'jt','industry':'ji','teaching':'T1','support':'T4','wellbeing':'Q26','salary':'GOINSTMED','jobs':'PROFMAN','meaning':'GOWORKMEAN','finish':'UCONT'}
dims=list(d.columns); est=sum(((~obs[src[x]]).astype(int) if x in src else 0)*(1<<n) for n,x in enumerate(dims))
assert d.notna().all().all(), d.isna().sum()
S=sorted({x for g in c.g for x in g}); P=sorted(c.prov.unique()); Rg=sorted(c.reg.dropna().unique()); Ct=sorted(c.city.dropna().unique())
pi={p:n for n,p in enumerate(P)}
A=dict(zip(rd('KISAIM').KISAIMCODE,rd('KISAIM').KISAIMLABEL))
prov=[[p,int(g.rg.iloc[0]),None if pd.isna(g.ukr.iloc[0]) else round(g.ukr.iloc[0]),None if pd.isna(g.wr.iloc[0]) else round(g.wr.iloc[0]),g.tef.iloc[0]] for p,g in c.groupby('prov',sort=True)]
o=lambda v:'' if pd.isna(v) else str(int(round(v)))
cl36=lambda n:('0' if n<36 else '')+np.base_repr(int(n),36)
lines=[]
for i,r in enumerate(c.itertuples(index=False)):
    vec=''.join(cl36(round(x)) for x in d.values[i])
    f=lambda n: r[c.columns.get_loc(n)]
    lines.append('\t'.join([re.sub(r'\s+',' ',f('TITLE')),A.get(f('KISAIMCODE'),''),str(pi[f('prov')]),f('PUBUKPRN'),f('KISCOURSEID'),f('KISMODE')[1],f('KISLEVEL')[1],f('FOUNDATION'),','.join(str(S.index(x)) for x in f('g')),str(Rg.index(f('reg')) if f('reg')==f('reg') else -1),str(Ct.index(f('city')) if f('city')==f('city') else -1),vec,np.base_repr(int(est.iloc[i]),36),o(f('GOINSTMED')),o(f('nss')),o(f('tariff')),o(f('WORKSTUDY')),o(f('UCONT')),o(f('q25')),o(f('q75'))]))
N={'CAH01':'Medicine and dentistry','CAH02':'Nursing, pharmacy and allied health','CAH03':'Biology and sport science','CAH04':'Psychology','CAH05':'Veterinary sciences','CAH06':'Agriculture and food','CAH07':'Physics, chemistry and physical sciences','CAH09':'Mathematics and statistics','CAH10':'Engineering and technology','CAH11':'Computing and AI','CAH13':'Architecture and planning','CAH15':'Economics, politics and social sciences','CAH16':'Law','CAH17':'Business and management','CAH19':'Languages and literature','CAH20':'History, philosophy and religion','CAH22':'Education and teaching','CAH23':'Combined and general studies','CAH24':'Media and journalism','CAH25':'Art, design and performance','CAH26':'Geography and environment'}
meta=dict(dims=dims,subj=[N[x] for x in S],prov=prov,reg=Rg,city=Ct)
os.makedirs('site',exist_ok=True)
open('site/data.js','w',encoding='utf-8',newline='\n').write('window.META='+json.dumps(meta,ensure_ascii=False)+';\nwindow.ROWS='+json.dumps('\n'.join(lines),ensure_ascii=False)+';\n')
json.dump(rep,open('data/imputation_r2.json','w'))
print(len(c),'courses',len(P),'providers',os.path.getsize('site/data.js')/1e6,'MB'); print(c.reg.value_counts(dropna=False).to_dict()); print(d.describe().loc[['mean','25%','50%','75%']].round(0).to_string()); print((est>0).mean())
print(d.corr().round(2).where(lambda x:(x.abs()>.5)&(x<1)).stack().to_string())
for q in ['practical','team','industry']: print(q, d[q].groupby(c.g.str[0].map(N)).median().sort_values().round(0).to_dict())
