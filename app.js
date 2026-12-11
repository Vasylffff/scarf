{
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* key, group, left pole, left hint, right pole, right hint, short label left, short label right, estimated */
const Q=[
['practical','le','Theory first','Ideas, concepts and proofs','Practical first','Labs, studios, projects and placements','Theoretical','Practical',1],
['team','le','Working on my own','Essays, independent study, solo projects','Working in a team','Group projects and careers built on teamwork','Individual work','Teamwork',1],
['industry','le','Science and research','Going deeper, perhaps a master’s or PhD','Industry','Leading straight into companies','Scientific focus','Industry focus',1],
['russell','st','Outside the Russell Group','Often more teaching-led','A Russell Group university','One of 24 research-heavy universities','Not Russell Group','Russell Group'],
['uk','st','A lower-profile university','League tables are not the point','High in UK rankings','Complete, Guardian and Times guides','Lower UK rating','High UK rating'],
['world','st','Known mainly in the UK','World rankings are not the point','High in world rankings','QS and Times Higher Education','Lower world rating','High world rating'],
['selective','st','Easier to get into','Lower typical entry points','Prestigious and selective','Students arrive with top grades','Accessible entry','Prestige'],
['parttime','fo','Full-time','The usual three or four years','Part-time','Spread out, alongside work or family','Full-time','Part-time'],
['placement','fo','No placement year','Finish sooner','A placement year','A year working in the middle of the degree','No placement year','Placement year'],
['abroad','fo','Stay in the UK','No year abroad','A year abroad','Study or work overseas','No year abroad','Year abroad'],
['online','fo','On campus','In the room with other people','Online','Distance learning from anywhere','On campus','Online'],
['city','fo','A smaller, quieter place','Towns, countryside, small cities','A big city','London, Manchester, Glasgow and so on','Quiet location','Big city'],
['teaching','le','Teaching scores don’t sway me','I would trade them for something else','Highly rated teaching','Students say staff explain things well','Lower teaching scores','Great teaching'],
['support','le','Independence','Left to get on with it','Close support','Good feedback and staff who are easy to reach','Independence','Close support'],
['wellbeing','le','I’ll look after myself','Wellbeing services matter less','Strong wellbeing support','Students rate mental health communication highly','Less wellbeing focus','Wellbeing support'],
['salary','ou','Pay comes second','I would accept lower earnings','High graduate pay','Measured 15 months and 5 years after the course','Lower pay is fine','High pay'],
['jobs','ou','Keep my options open','No rush into a career','A professional job soon','Most graduates in skilled work or study','Open-ended career','Professional job'],
['meaning','ou','A job is a job','Meaning can come from elsewhere','Meaningful work','Graduates say their work feels meaningful','Less about meaning','Meaningful work'],
['finish','ou','A gamble is fine','More students switch or leave','Most students finish','Few people drop out','Higher drop-out','Low drop-out'],
['accredited','ou','No accreditation needed','Freer course content','Professionally accredited','Recognised by a professional body','Not accredited','Accredited']];
let M,ROWS,dims,pool=[],X,view='start',open=new Set(),more=12,simOf=null,ranked=[];
const blank=()=>({subj:[],kw:'',reg:-1,lev:3,fnd:'n',ans:{},q:0,duels:[],man:null,save:[]});
let S=blank();try{Object.assign(S,JSON.parse(localStorage.getItem('scarf1')||'{}'))}catch(e){}
const keep=()=>{try{localStorage.setItem('scarf1',JSON.stringify(S))}catch(e){}};
const act=()=>Q.filter(q=>S.ans[q[0]]).map(q=>q[0]),qi=k=>Q.find(q=>q[0]===k),side=k=>S.ans[k]>0?1:0;
const lab=k=>qi(k)[6+side(k)],col=k=>`var(--${qi(k)[1]})`;
const model=()=>{const a=act();return Engine.bradleyTerry(a.map(k=>Math.abs(S.ans[k])===2?.6:-.6),S.duels.map(([i,j,y])=>[a.indexOf(i),a.indexOf(j),y]).filter(d=>d[0]>=0&&d[1]>=0))};
function weights(){
 const a=act(),w={};
 if(S.man){let s=0;a.forEach(k=>s+=w[k]=S.man[k]??0);if(s){a.forEach(k=>w[k]/=s);return w}}
 model().weights.forEach((x,i)=>w[a[i]]=x);return w;
}
function scarf(){
 const w=weights(),a=act();
 if(!$('#scarf').children.length)$('#scarf').innerHTML=Q.map(q=>`<i style="background:var(--${q[1]})"></i>`).join('');
 [...$('#scarf').children].forEach((e,n)=>{const k=ORDER[n];e.style.background=`var(--${qi(k)[1]})`;e.style.flexGrow=a.length?(k in S.ans?(S.ans[k]?Math.max(w[k]*20,.12):0):.35):1;e.style.opacity=a.length&&!(k in S.ans)?.35:1});
}
/* stripes are interleaved so neighbours differ in colour */
const ORDER=['practical','russell','parttime','salary','team','uk','placement','jobs','industry','world','abroad','meaning','teaching','selective','online','finish','support','city','accredited','wellbeing'];
function repool(){
 const kw=S.kw.trim().toLowerCase();
 pool=ROWS.filter(r=>(!S.subj.length||r.subj.some(s=>S.subj.includes(s)))&&(!kw||r.title.toLowerCase().includes(kw))&&(S.reg<0||r.reg===S.reg)&&(!S.lev||r.level===S.lev)&&(S.fnd==='a'||(S.fnd==='n'?r.found!==2:r.found>0)));
 X=Engine.scale(pool,dims);
 $('#cnt').textContent=pool.length?pool.length.toLocaleString('en-GB')+' courses to match':'No courses fit. Try fewer limits.';$('#begin').disabled=!pool.length;
}
function show(v,top){
 view=v;['start','ask','duel','res'].forEach(s=>$('#'+s).hidden=s!==v);
 $$('nav button').forEach(b=>{b.toggleAttribute('aria-current',b.dataset.go===v);b.disabled=!ROWS||(b.dataset.go!=='start'&&!pool.length)||(b.dataset.go==='duel'&&act().length<2)||(b.dataset.go==='res'&&!act().length)});
 if(v==='ask')ask();if(v==='duel')duel();if(v==='res'){more=12;simOf=null;res()}
 scarf();keep();if(top)scrollTo({top:0});
}
function ask(){
 S.q=Math.max(0,Math.min(S.q,Q.length-1));const q=Q[S.q],v=S.ans[q[0]],n=act().length;
 $('#ask').innerHTML=`<div class="prog"><span>Question ${S.q+1} of ${Q.length}</span><span>${n} ${n===1?'priority':'priorities'} so far</span></div><h2>Which would you prefer?</h2>
 <div class="poles"><button class="pole ${v<0?'on':''}" data-a="-2"><b>${q[2]}</b>${q[3]}</button><button class="pole ${v>0?'on':''}" data-a="2"><b>${q[4]}</b>${q[5]}</button></div>
 <div class="five" role="group" aria-label="Strength of preference">${[[-2,'Strongly left'],[-1,'Slightly left'],[0,'Don’t mind'],[1,'Slightly right'],[2,'Strongly right']].map(([x,t])=>`<button data-a="${x}" aria-pressed="${v===x}">${t}</button>`).join('')}</div>
 <div class="bar"><button class="ghost" data-b ${S.q?'':'disabled'}>Back</button>${v!==undefined?'<button class="ghost" data-n>Next</button>':''}${n>=3?'<button class="ghost" data-f>That’s enough, choose what matters</button>':''}<span class="soft sm">Keys 1 to 5 work too.${q[8]?' Courses are estimated on this one.':''}</span></div>`;
}
function next(){if(S.q<Q.length-1){S.q++;show('ask')}else show(act().length>1?'duel':act().length?'res':'ask')}
function answer(x){
 const k=Q[S.q][0];
 if(S.ans[k]!==x){if(Math.sign(S.ans[k]||0)!==Math.sign(x))S.duels=S.duels.filter(d=>d[0]!==k&&d[1]!==k);S.man=null}
 S.ans[k]=x;next();
}
let pair=null;
const total=()=>{const n=act().length;return Math.min(15,n*(n-1)/2,Math.max(3,Math.round(n*1.5)))};
function duel(){
 const a=act(),t=total(),bt=model(),d=S.duels.map(([i,j])=>[a.indexOf(i),a.indexOf(j)]),p=S.duels.length<t?Engine.nextPair(bt,d):null;pair=p&&p.map(i=>a[i]);
 if(!pair){
  const w=weights(),top=[...a].sort((x,y)=>w[y]-w[x]).slice(0,3);
  $('#duel').innerHTML=`<h2>Your scarf is knitted</h2><p class="lead">What matters most to you: ${top.map(k=>'<b>'+lab(k)+'</b>').join(', ')}.</p><div class="bar"><button class="go" data-f>See my courses</button><button class="ghost" data-u>Undo last card</button><button class="ghost" data-r>Choose again</button></div>`;return;
 }
 if(S.duels.length%2)pair.reverse();
 const card=k=>{const q=qi(k);return `<button class="card ${q[1]}" data-w="${k}"><b>${lab(k)}</b><em>${q[side(k)?5:3]}</em></button>`};
 $('#duel').innerHTML=`<div class="prog"><span>Card ${S.duels.length+1} of ${t}</span><span>If you could only have one</span></div><h2>Which matters more to you?</h2><div class="duel">${card(pair[0])}<span>or</span>${card(pair[1])}</div><div class="bar"><button class="ghost" data-t>Equally important</button>${S.duels.length?'<button class="ghost" data-u>Undo</button>':''}<button class="ghost" data-f>Skip to courses</button></div>`;
}
function pick(y){S.duels.push([pair[0],pair[1],y]);S.man=null;show('duel')}
const pcs=s=>Math.min(99.9,Math.floor(s*1000+1e-6)/10).toFixed(1)+'%',modeName=r=>r.mode===2?'Part-time':'Full-time',key=r=>r.ukprn+'/'+r.id+'/'+modeName(r);
function facts(r){const p=M.prov[r.p];return [p[1]?'Russell Group':'',p[2]?'UK rank about '+p[2]:'',p[3]?'World rank about '+p[3]:'',r.salary?'£'+r.salary.toLocaleString('en-GB')+' after 15 months':'',r.nss?r.nss+'% student survey':'',r.tariff?r.tariff+' UCAS points':'',p[4]?'TEF '+p[4]:''].filter(Boolean)}
function item(o,w,ks){
 const r=o.r,D=dims.length,m=k=>{const a=X[o.i*D+dims.indexOf(k)];return side(k)?a:1-a},id=key(r),isE=k=>qi(k)[8]||(r.est>>dims.indexOf(k))&1;
 const good=ks.filter(k=>m(k)>=.7).slice(0,3).map(lab),bad=ks.filter(k=>m(k)<.35&&w[k]>.6/ks.length).slice(0,2).map(lab),op=open.has(id);
 return `<li class="c" data-id="${esc(id)}"><div class="pc">${pcs(o.s)}<small>match</small></div><div><h3>${esc(r.title)}</h3><p>${esc(M.prov[r.p][0])}, ${r.city<0?'location not given':esc(M.city[r.city])}. ${esc(r.aim)}, ${modeName(r).toLowerCase()}.</p>
 <div class="mini" role="img" aria-label="Fit for each priority">${ks.map(k=>`<i style="flex:${w[k].toFixed(3)} 1 0;--k:${col(k)}" title="${lab(k)}: ${Math.round(m(k)*100)}%"><u style="height:${Math.round(m(k)*100)}%"></u></i>`).join('')}</div>
 <p class="why">${good.length?'Fits: '+good.join(', ')+'. ':''}${bad.length?'Misses: '+bad.join(', ')+'.':''}</p><div class="facts soft">${facts(r).map(x=>`<span>${esc(x)}</span>`).join('')}</div>
 ${op?`<div class="det">${ks.map(k=>`<div style="--k:${col(k)}"><span>${lab(k)}${isE(k)?' <span class="soft sm">estimated</span>':''}</span><s><u style="width:${Math.round(m(k)*100)}%"></u></s><span class="num">${Math.round(m(k)*100)}%</span></div>`).join('')}</div>`:''}
 <div class="bar" style="margin-top:12px"><button class="ghost" data-o aria-expanded="${op}">${op?'Hide detail':'Why this match'}</button><button class="ghost" data-s aria-pressed="${S.save.includes(id)}">${S.save.includes(id)?'Saved':'Save'}</button><button class="ghost" data-m>Similar elsewhere</button><a href="https://discoveruni.gov.uk/course-details/${encodeURIComponent(r.ukprn)}/${encodeURIComponent(r.id)}/${modeName(r)}/" target="_blank" rel="noopener">Discover Uni page</a></div></div></li>`;
}
function dedupe(L){
 const n={},t=new Set();
 return L.filter(o=>{const k=o.r.p+o.r.title.toLowerCase().replace(/\(.*?\)|with .*|including .*/g,'').replace(/[^a-z]/g,'');if(t.has(k)||(n[o.r.p]||0)>=3)return false;t.add(k);n[o.r.p]=(n[o.r.p]||0)+1;return true});
}
function compute(){
 const w=weights(),id={},wd={};act().forEach(k=>{const d=dims.indexOf(k);id[d]=side(k);wd[d]=w[k]});
 ranked=Engine.rank(pool,X,dims.length,id,wd);return w;
}
function res(listOnly){
 if(!act().length||!pool.length)return;
 const w=compute(),ks=act().sort((a,b)=>w[b]-w[a]);let L=dedupe(ranked),ttl='Your best matches',src=null;
 if(simOf){src=ranked.find(o=>key(o.r)===simOf);if(src){const by=new Map(ranked.map(o=>[o.i,o]));L=dedupe(Engine.similar(pool,X,dims.length,src.i)).map(o=>by.get(o.i));ttl='Similar to '+esc(src.r.title)}}
 const sv=S.save.map(id=>ranked.find(o=>key(o.r)===id)).filter(Boolean);
 const list=`<ol>${L.slice(0,more).map(o=>item(o,w,ks)).join('')}</ol>${L.length>more?'<button class="ghost" data-more>Show more courses</button>':''}`;
 const saved=sv.length?`<h3 style="margin-bottom:8px">Saved courses</h3><div class="scroll" style="margin-bottom:28px"><table><thead><tr><th>Course</th><th>Match</th><th>UK</th><th>World</th><th>Pay</th><th>Survey</th></tr></thead><tbody>${sv.map(o=>{const p=M.prov[o.r.p];return `<tr><td>${esc(o.r.title)}, ${esc(p[0])}</td><td>${pcs(o.s)}</td><td>${p[2]??'–'}</td><td>${p[3]??'–'}</td><td>${o.r.salary?'£'+o.r.salary.toLocaleString('en-GB'):'–'}</td><td>${o.r.nss?o.r.nss+'%':'–'}</td></tr>`}).join('')}</tbody></table></div>`:'';
 if(listOnly){$('#list').innerHTML=saved+list;ks.forEach(k=>{const e=$('#o-'+k);if(e)e.textContent=Math.round(w[k]*100)+'%'});return}
 const mx=Math.max(...Object.values(w));
 $('#res').innerHTML=`<h2>${ttl}</h2><p class="lead" style="margin-bottom:0">${src?'Closest courses at other universities, compared on all twenty characteristics.':`Ranked from ${pool.length.toLocaleString('en-GB')} courses, at most three per university. Fuller stripes are better fits.`}</p>${src?'<button class="ghost" data-back style="margin-top:14px">Back to my matches</button>':''}<div class="res"><div id="list">${saved+list}</div><aside><h3>Your priorities</h3><p class="sm soft">Learned from your cards. Drag to change them.</p>${ks.map(k=>`<label><i style="background:${col(k)}"></i><span>${lab(k)}</span><span id="o-${k}" class="num">${Math.round(w[k]*100)}%</span><input type="range" min="0" max="100" value="${Math.round(w[k]*100/mx)}" data-k="${k}" id="w-${k}" aria-label="Weight of ${lab(k)}"></label>`).join('')}<div class="bar" style="margin-top:14px"><button class="ghost" data-learn>Use learned weights</button><button class="ghost" data-reset>Start again</button></div></aside></div>`;
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled||!ROWS)return;const d=b.dataset;
 if(d.go)return show(d.go);
 if(view==='start'){
  if(d.sub!==undefined){const s=+d.sub;S.subj=S.subj.includes(s)?S.subj.filter(x=>x!==s):[...S.subj,s];b.setAttribute('aria-pressed',S.subj.includes(s));repool();show('start')}
  else if(b.id==='begin')show('ask',1);
 }else if(view==='ask'){
  if('a' in d)answer(+d.a);else if('b' in d){S.q--;show('ask')}else if('n' in d)next();else if('f' in d)show('duel');
 }else if(view==='duel'){
  if(d.w)pick(d.w===pair[0]?1:0);else if('t' in d)pick(.5);else if('u' in d){S.duels.pop();S.man=null;show('duel')}else if('r' in d){S.duels=[];S.man=null;show('duel')}else if('f' in d)show('res',1);
 }else{
  const li=b.closest('.c'),id=li&&li.dataset.id;
  if('o' in d){open.has(id)?open.delete(id):open.add(id);res(1);$(`.c[data-id="${CSS.escape(id)}"] [data-o]`)?.focus({preventScroll:true})}
  else if('s' in d){S.save=S.save.includes(id)?S.save.filter(x=>x!==id):[...S.save,id];keep();res(1)}
  else if('m' in d){simOf=id;more=12;res();scrollTo({top:0})}
  else if('back' in d){simOf=null;more=12;res()}
  else if('more' in d){more+=12;res(1)}
  else if('learn' in d){S.man=null;keep();res();scarf()}
  else if('reset' in d){S={...blank(),save:S.save};open.clear();start();show('start',1)}
 }
});
document.addEventListener('input',e=>{
 const t=e.target;
 if(t.dataset.k){
  if(!S.man){const w=weights(),mx=Math.max(...Object.values(w));S.man={};act().forEach(k=>S.man[k]=w[k]/mx*100)}
  S.man[t.dataset.k]=+t.value;keep();scarf();res(1);
 }else if(['kw','reg','lev','fnd'].includes(t.id)&&ROWS){
  S.kw=$('#kw').value;S.reg=+$('#reg').value;S.lev=+$('#lev').value;S.fnd=$('#fnd').value;repool();show('start');
 }
});
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,select')||e.ctrlKey||e.metaKey||e.altKey)return;
 if(view==='ask'&&e.key>='1'&&e.key<='5')answer(+e.key-3);
 if(view==='duel'&&pair){if(e.key==='ArrowLeft')pick(1);if(e.key==='ArrowRight')pick(0)}
});
function start(){
 $('#subj').innerHTML=M.subj.map((s,i)=>[s,i]).sort((a,b)=>a[0]<b[0]?-1:1).map(([s,i])=>`<button data-sub="${i}" aria-pressed="${S.subj.includes(i)}">${s}</button>`).join('');
 $('#reg').innerHTML='<option value="-1">Anywhere in the UK</option>'+M.reg.map((r,i)=>`<option value="${i}">${esc(r)}</option>`).join('');
 $('#kw').value=S.kw;$('#reg').value=S.reg;$('#lev').value=S.lev;$('#fnd').value=S.fnd;repool();
}
scarf();
setTimeout(()=>{
 if(!window.ROWS){$('#load').textContent='The course data did not load. Refresh the page to try again.';return}
 M=window.META;dims=M.dims;ROWS=Engine.parse(window.ROWS);start();
 $('.lead').insertAdjacentText('beforeend',' It covers '+ROWS.length.toLocaleString('en-GB')+' courses at '+M.prov.length+' universities and colleges.');show('start');
},20);
}
