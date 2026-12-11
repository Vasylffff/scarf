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
