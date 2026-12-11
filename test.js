global.window={};require('./site/data.js');const E=require('./site/engine.js'),A=require('assert'),M=window.META,D=M.dims.length,ix=n=>M.dims.indexOf(n);
const R=E.parse(window.ROWS);console.log(R.length,'rows');
// Bradley-Terry: simulated student with a known order is recovered from 12 adaptive cards
let hit=0,top=0,N=300,seed=1,rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const hits={};for(const cards of [0,6,12,18]){let rho=0;for(let k=0;k<N;k++){const n=10,tr=[...Array(n)].map(()=>rnd()*4-2),du=[];let bt=E.bradleyTerry(Array(n).fill(0),du);
 for(let c=0;c<cards;c++){const [i,j]=E.nextPair(bt,du);du.push([i,j,rnd()<1/(1+Math.exp(tr[j]-tr[i]))?1:0]);bt=E.bradleyTerry(Array(n).fill(0),du);}
 const rk=a=>a.map(x=>a.filter(y=>y<x).length+(a.filter(y=>y===x).length-1)/2),a=rk(tr),b=rk(bt.theta);let s=0,sa=0,sb=0;a.forEach((x,i)=>{s+=(x-4.5)*(b[i]-4.5);sa+=(x-4.5)**2;sb+=(b[i]-4.5)**2});rho+=sb?s/Math.sqrt(sa*sb):0;}hits[cards]=+(rho/N).toFixed(2)}
console.log('mean rank correlation with true priorities by cards answered',hits);
const b=E.bradleyTerry([0,0,0],[[0,1,1],[1,2,1]]);A(b.theta[0]>b.theta[1]&&b.theta[1]>b.theta[2]);A(Math.abs(b.weights.reduce((x,y)=>x+y)-1)<1e-9);
A(Math.abs(E.cosine([1,0],0,{0:1,1:0},{0:.5,1:.5})-1)<1e-9);A(E.cosine([.55,.55],0,{0:1,1:1},{0:.5,1:.5})<.8);A.equal(E.cosine([0,0],0,{0:1,1:1},{0:1,1:1}),0);
function show(name,subj,want,wt){const s=M.subj.indexOf(subj),pool=R.filter(r=>r.subj.includes(s)&&r.found<2&&r.level==3),X=E.scale(pool,M.dims),id={},w={};for(const k in want){id[ix(k)]=want[k];w[ix(k)]=(wt||{})[k]||1}
 console.log('\n'+name,pool.length);E.rank(pool,X,D,id,w).slice(0,6).forEach(o=>console.log((o.s*100).toFixed(1),o.r.aim,o.r.title,'|',M.prov[o.r.p][0],M.prov[o.r.p].slice(1).join('/'),o.r.mode,o.r.salary));}
show('CS prestige','Computing and AI',{russell:1,uk:1,world:1,selective:1});
show('CS Russell+placement+industry','Computing and AI',{russell:1,placement:1,industry:1,practical:1});
show('CS Russell>>placement vs placement>>Russell','Computing and AI',{russell:0,placement:1,industry:1},{placement:5});
show('Law part-time city','Law',{parttime:1,city:1,support:1});
show('History theory solo science','History, philosophy and religion',{practical:0,team:0,industry:0,uk:1});
let t=Date.now();const X=E.scale(R,M.dims);E.rank(R,X,D,{0:1,1:1,2:1,4:1,5:0},{0:1,1:1,2:1,4:1,5:1});console.log('\nfull rank ms',Date.now()-t);
// Grades
const G=require('./site/grades.js');
A.equal(G.points({type:'alevel',vals:['A*','A','A']}),152);A.equal(G.points({type:'alevel',vals:['A','A','A','','A']}),168);A.equal(G.points({type:'btec',vals:['DDD']}),144);A.equal(G.points({type:'alevel',vals:[]}),null);A.equal(G.points({type:'points',vals:['abc']}),null);A.equal(G.points({type:'ib',vals:['7','6','6','6','5','5']}),56+48+48+24+16+16);
A.equal(G.chance({q25:120,q75:150},119),'reach');A.equal(G.chance({q25:120,q75:150},120),'match');A.equal(G.chance({q25:120,q75:150},150),'safer');A.equal(G.chance({q25:null,q75:null},150),'none');A.equal(G.chance({q25:1,q75:2},null),'');
A(R.every(r=>(r.q25==null)===(r.q75==null)&&(r.q25==null||r.q25<=r.q75)));
for(const p of [96,120,152,168]){const n={};R.forEach(r=>{const c=G.chance(r,p);n[c]=(n[c]||0)+1});console.log('points',p,n)}
A.equal(G.fit({q25:120,q75:150},135),1);A(Math.abs(G.fit({q25:120,q75:150},120)-.7)<1e-9);A(Math.abs(G.fit({q25:120,q75:150},100)-.35)<1e-9);A.equal(G.fit({q25:120,q75:150},70),0);A.equal(G.fit({q25:null,q75:null},120),.5);A.equal(G.fit({q25:120,q75:120},120),1);
{const s=M.subj.indexOf('Computing and AI'),pool=R.filter(r=>r.subj.includes(s)&&r.found<2&&r.level==3),D2=[...M.dims,'grades'],id={[ix('placement')]:1,[ix('industry')]:1,[ix('russell')]:1},w={[ix('placement')]:.4,[ix('industry')]:.3,[ix('russell')]:.2},old=E.scale(pool,M.dims);
 for(const p of [96,136,168]){const X=E.scale(pool,D2,r=>G.fit(r,p));for(let i=0;i<pool.length;i++)for(let d=0;d<D;d++)A.equal(X[i*D2.length+d],old[i*D+d]);
  const c=L=>L.slice(0,50).filter(o=>G.chance(o.r,p)==='reach').length,a=E.rank(pool,X,D2.length,id,w),b=E.rank(pool,X,D2.length,{...id,[D]:1},{...w,[D]:.3});A(c(b)<=c(a));console.log('reach courses in the top 50 at',p,'points: without grades',c(a),'with grades',c(b));}}
