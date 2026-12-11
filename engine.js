/* Matching engine: no DOM, so it can be tested in Node.
   1) Bradley-Terry model learns a weight per priority from the "which matters more" cards.
   2) Weighted cosine similarity ranks every course against the student's ideal course. */
(function(root){
const POOLED=new Set(['selective','practical','team','industry','teaching','support','wellbeing','salary','jobs','meaning','finish']);

function parse(rowsText){
  const rows=[];
  for(const line of rowsText.split('\n')){
    const f=line.split('\t'),v=f[11],a=new Uint8Array(v.length/2);
    for(let i=0;i<a.length;i++)a[i]=parseInt(v.substr(i*2,2),36);
    const n=x=>x===''?null:+x;
    rows.push({title:f[0],aim:f[1],p:+f[2],ukprn:f[3],id:f[4],mode:+f[5],level:+f[6],found:+f[7],subj:f[8].split(',').map(Number),reg:+f[9],city:+f[10],v:a,est:parseInt(f[12],36),salary:n(f[13]),nss:n(f[14]),tariff:n(f[15]),work:n(f[16]),cont:n(f[17]),q25:n(f[18]),q75:n(f[19])});
  }
  return rows;
}

/* Re-rank survey/outcome scores inside the chosen pool, so "high salary" means high for this subject. */
/* extra(row) fills any dimension that is not stored with the course, such as the fit with the student's grades. */
function scale(pool,dims,extra){
  const n=pool.length,D=dims.length,X=new Float32Array(n*D);
  for(let d=0;d<D;d++){
    if(POOLED.has(dims[d])&&n>=40){
      const c=new Float64Array(102);for(const r of pool)c[r.v[d]+1]++;
      for(let i=1;i<102;i++)c[i]+=c[i-1];
      for(let i=0;i<n;i++){const q=pool[i].v[d];X[i*D+d]=(c[q]+c[q+1])/2/n;}
    }else for(let i=0;i<n;i++)X[i*D+d]=d<pool[i].v.length?pool[i].v[d]/100:extra(pool[i]);
  }
  return X;
}

function inverse(M){
  const n=M.length,A=M.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);
  for(let i=0;i<n;i++){
    let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;
    [A[i],A[p]]=[A[p],A[i]];const k=A[i][i];for(let j=0;j<2*n;j++)A[i][j]/=k;
    for(let r=0;r<n;r++)if(r!==i){const f=A[r][i];if(f)for(let j=0;j<2*n;j++)A[r][j]-=f*A[i][j];}
  }
  return A.map(r=>r.slice(n));
}
const sig=x=>1/(1+Math.exp(-x));

/* prior: array of prior means. duels: [i,j,y], y=1 if i won, 0 if j won, .5 for a tie.
   MAP estimate with a Gaussian prior (variance 1), Newton steps. */
function bradleyTerry(prior,duels){
  const n=prior.length;let t=prior.slice(),H;
  for(let it=0;it<25;it++){
    const g=t.map((x,i)=>prior[i]-x);
    H=t.map((_,i)=>t.map((_,j)=>+(i===j)));
    for(const [i,j,y] of duels){const p=sig(t[i]-t[j]),w=p*(1-p);g[i]+=y-p;g[j]-=y-p;H[i][i]+=w;H[j][j]+=w;H[i][j]-=w;H[j][i]-=w;}
    const C=inverse(H);let m=0;
    t=t.map((x,i)=>{const s=C[i].reduce((a,c,j)=>a+c*g[j],0);m=Math.max(m,Math.abs(s));return x+s;});
    if(m<1e-8)break;
  }
  const e=t.map(Math.exp),s=e.reduce((a,b)=>a+b,0);
  return {theta:t,cov:n?inverse(H):[],weights:e.map(x=>x/s)};
}

/* The most informative unseen pair: a close call between two priorities we are still unsure about. */
function nextPair(bt,duels){
  const seen=new Set(duels.map(([i,j])=>Math.min(i,j)+'-'+Math.max(i,j))),times=bt.theta.map(()=>0);
  duels.forEach(([i,j])=>{times[i]++;times[j]++;});
  let best=null,bs=-1;
  for(let i=0;i<bt.theta.length;i++)for(let j=i+1;j<bt.theta.length;j++){
    if(seen.has(i+'-'+j))continue;
    const p=sig(bt.theta[i]-bt.theta[j]),v=bt.cov[i][i]+bt.cov[j][j]-2*bt.cov[i][j];
    const s=p*(1-p)*v/(1+.35*(times[i]+times[j]));
    if(s>bs+1e-9){bs=s;best=[i,j];}
  }
  return best;
}

/* ideal: {dimIndex: 0|1} the pole the student wants. w: {dimIndex: weight}.
   Each dimension becomes two coordinates (a, 1-a). Plain one-sided coordinates would score a
   lukewarm course 100%, because cosine ignores length. */
function cosine(X,off,ideal,w){
  let dot=0,nx=0,nu=0;
  for(const d in ideal){const a=X[off+ +d],m=ideal[d]?a:1-a,k=w[d];dot+=k*m;nx+=k*(m*m+(1-m)*(1-m));nu+=k;}
  return nu?dot/Math.sqrt(nx*nu):0;
}
function rank(pool,X,D,ideal,w){
  return pool.map((r,i)=>({r,i,s:cosine(X,i*D,ideal,w)})).sort((a,b)=>b.s-a.s||(b.r.nss||0)-(a.r.nss||0));
}
/* course-to-course similarity on the first N dimensions, centred */
function similar(pool,X,D,i,N=D){
  const sc=j=>{let a=0,b=0,c=0;for(let d=0;d<N;d++){const x=X[i*D+d]-.5,y=X[j*D+d]-.5;a+=x*y;b+=x*x;c+=y*y;}return a/Math.sqrt(b*c||1);};
  return pool.map((r,j)=>({r,i:j,s:sc(j)})).filter(o=>o.r.p!==pool[i].p).sort((a,b)=>b.s-a.s);
}
const api={parse,scale,bradleyTerry,nextPair,cosine,rank,similar,POOLED};
if(typeof module!=='undefined')module.exports=api;else root.Engine=api;
})(this);
