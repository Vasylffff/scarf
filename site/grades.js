/* UCAS Tariff points for common qualifications, and how they compare with a course's past entrants. */
(function(root){
const A={'A*':56,A:48,B:40,C:32,D:24,E:16};
const TYPES={
 alevel:{name:'A levels',slots:[['First',A],['Second',A],['Third',A],['Fourth',A],['EPQ',{'A*':28,A:24,B:20,C:16,D:12,E:8}]]},
 btec:{name:'BTEC Extended Diploma',slots:[['Grade',{'D*D*D*':168,'D*D*D':160,'D*DD':152,DDD:144,DDM:128,DMM:112,MMM:96,MMP:80,MPP:64,PPP:48}]]},
 tlevel:{name:'T Level',slots:[['Grade',{'Distinction*':168,Distinction:144,Merit:120,'Pass (C or above)':96,'Pass (D or E)':72}]]},
 scot:{name:'Scottish Highers',slots:[1,2,3,4,5].map(n=>['Higher '+n,{A:33,B:27,C:21,D:15}]).concat([1,2,3].map(n=>['Advanced Higher '+n,{A:56,B:48,C:40,D:32}]))},
 ib:{name:'International Baccalaureate',slots:[1,2,3].map(n=>['Higher level '+n,{7:56,6:48,5:32,4:24,3:12}]).concat([1,2,3].map(n=>['Standard level '+n,{7:28,6:24,5:16,4:12,3:6}]))},
 points:{name:'I know my UCAS points',slots:[]}};
function points(g){
 if(!g||!TYPES[g.type])return null;
 if(g.type==='points'){const n=Math.round(+g.vals[0]);return n>0&&n<=400?n:null}
 let s=0;TYPES[g.type].slots.forEach(([,m],i)=>{s+=m[g.vals[i]]||0});return s||null;
}
/* reach: below the lower quarter of past entrants. match: the middle half. safer: at or above the upper quarter. */
function chance(r,p){if(p==null)return '';if(r.q25==null)return 'none';return p<r.q25?'reach':p>=r.q75?'safer':'match'}
/* 0 to 1, used as a priority. From the middle of past entrants up it is 1, at the lower quarter .7, 40 points below that 0. Unknown is .5. */
function fit(r,p){
 if(p==null||r.q25==null)return .5;
 const mid=(r.q25+r.q75)/2;if(p>=mid)return 1;
 return p>=r.q25?.7+.3*(p-r.q25)/(mid-r.q25):Math.max(0,.7*(1-(r.q25-p)/40));
}
const api={TYPES,points,chance,fit};
if(typeof module!=='undefined')module.exports=api;else root.Grades=api;
})(this);
