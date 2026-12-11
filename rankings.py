"""Collect UK / world league-table positions from Wikipedia university infoboxes -> data/rankings.csv"""
import pandas as pd,re,json,urllib.parse,urllib.request,time
i=pd.read_csv('data/raw/INSTITUTION.csv',dtype=str).fillna('')
k=pd.read_csv('data/raw/KISCOURSE.csv',dtype=str,usecols=['PUBUKPRN']).PUBUKPRN.value_counts()
O={'10007794':'University of Glasgow','10007768':'Lancaster University','10007858':'University of Wales Trinity Saint David','10007856':'Aberystwyth University','10007807':'Ulster University','10007780':'SOAS University of London','10000961':'Brunel University of London','10007793':'University of South Wales','10007164':'University of the West of England','10007146':'University of Greenwich','10007150':'University of Kent','10007143':'Durham University','10007799':'Newcastle University','10001478':"City St George's, University of London",'10007162':'University of the Arts London','10007833':'Wrexham University','10002718':'Goldsmiths, University of London','10003270':'Imperial College London','10004063':'London School of Economics','10007784':'University College London','10005553':'Royal Holloway, University of London','10007760':'Birkbeck, University of London','10007140':'Birmingham City University','10007776':'University of Roehampton','10006841':'University of Greater Manchester','10005343':"Queen's University Belfast",'10007767':'Keele University','10004180':'Manchester Metropolitan University','10004797':'Nottingham Trent University','10001282':'Northumbria University','10007774':'University of Oxford','10007832':'Birmingham Newman University','10037449':'Plymouth Marjon University','10007843':"St Mary's University, Twickenham",'10007849':'Abertay University','10007789':'University of East Anglia','10007156':'University of Salford','10007138':'University of Northampton','10007144':'University of East London','10006022':'Southampton Solent University'}
names={}
for p in k.index[:190]:
    r=i[i.PUBUKPRN==p]
    if len(r): names[p]=O.get(p, re.sub(r' \(Part.*','',r.iloc[0].LEGAL_NAME).strip())
def api(titles):
    u='https://en.wikipedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',prop='revisions',rvprop='content',rvslots='main',redirects=1,format='json',formatversion=2,titles='|'.join(titles)))
    return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'})))['query']
F=['Complete','The_Guardian','Times/Sunday_Times','ARWU_W','QS_W','THE_W']
txt={}
ts=sorted(set(names.values()))
for a in range(0,len(ts),40):
    q=api(ts[a:a+40]); m={t:t for t in ts[a:a+40]}
    for x in q.get('normalized',[])+q.get('redirects',[]):
        for t in m:
            if m[t]==x['from']: m[t]=x['to']
    pg={p['title']:p['revisions'][0]['slots']['main']['content'] for p in q['pages'] if 'revisions' in p}
    for t in m: txt[t]=pg.get(m[t],'')
    time.sleep(1)
def num(s):
    s=re.sub(r'<ref.*|\{\{.*|<!--.*','',s); n=re.findall(r'\d+',s.replace(',',''))
    return (int(n[0]) if len(n)==1 else (int(n[0])+int(n[1]))/2) if n else None
rows=[]
for p,t in names.items():
    c=txt.get(t,''); d={'PUBUKPRN':p,'wiki':t}
    for f in F:
        m=re.search(r'\|\s*'+re.escape(f)+r'\s*=([^\n]*)',c); d[f]=num(m.group(1)) if m else None
    rows.append(d)
r=pd.DataFrame(rows)
r['uk']=r[F[:3]].mean(axis=1); r['world']=r[F[3:]].mean(axis=1)
r.to_csv('data/rankings.csv',index=False)
print(r[['uk','world']].notna().sum()); print(r.sort_values('uk').head(60).to_string()); print(r[r.uk.isna()].wiki.tolist())
