'use strict';
// ورد الأبناء: البيانات تُحفظ في الهاتف (localStorage)، ونسخة مشفّرة على الإنترنت لمن فعّلها (cloud.js).
const KIDS=!!window.KIDS_PAGE,KEY=KIDS?'quran-abnaa-kids-none':'quran-abnaa-v1',GOAL=70,REST=1; // REST: الاثنين إجازة للجميع
const GR={4:'ممتاز',3:'جيد جدًا',2:'جيد',1:'يُعاد'};
const $=i=>document.getElementById(i),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=x=>Number(x).toLocaleString('ar-EG',{useGrouping:false}),R=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},now=()=>iso(new Date()),plus=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)},off=(d,k)=>!!offName(d,k); // يوم إجازة للجميع، أو لابن بعينه

// ---- المراجعة من الناس إلى البقرة: كل يوم بقدر k.n أرباع تقريبًا بسور كاملة، ومن الناس إلى النبأ في يوم واحد ----
const AMMA=232,cntA=s=>SURAHS[s-1][3],at=([s,a])=>SURAHS[s-1][0]+' '+N(a);
const rubOf=(s,a)=>RUBS.findLastIndex(r=>r[0]<s||r[0]===s&&r[1]<=a),lo=k=>rubOf(k.from,1),hi=k=>rubOf(k.to,cntA(k.to));
const start=(k,i)=>RUBS[i][0]<k.from?[k.from,1]:[RUBS[i][0],RUBS[i][1]];
const endOf=i=>{if(i===239)return[114,6];const[s,a]=RUBS[i+1];return a>1?[s,a-1]:[s-1,cntA(s-1)]};
// المقدار يبدأ من آية محددة at ويمتد k.n أرباع، أو إلى آخر النطاق إذا كان من النبأ فما بعدها
const make=(a,b)=>{const i=rubOf(...a),j=rubOf(...b);return{a,b,p:a[1]===1?SURAHS[a[0]-1][1]:RUBS[i][2],q:b[1]===cntA(b[0])?SURAHS[b[0]-1][2]:RUBS[j][3],c:j-i+1}};
// حجم السورة بأسطر المصحف مع عنوانها والبسملة
const size=s=>LINES[s-1][cntA(s)-1]/10+2;
// at = [السورة، الآية]: تُضم إليها السور التي قبلها في المصحف ما دام المقدار يتسع، والسورة الطويلة تُقسم على أيام بالأرباع
function portion(k,at){if(at[0]<k.from||at[0]>k.to)at=[k.to,1];const[s,a]=at,T=k.n*37.5+1,end=[s,cntA(s)];
  if(s>=78&&a===1)return make([Math.max(78,k.from),1],end);
  if(size(s)>T*1.25){const m=inS(s),c=Math.min(m.length,Math.max(2,Math.round(size(s)/T))),i=m.findLastIndex(x=>x[0]<=a),e=R(1,c).map(j=>Math.round(j*m.length/c)).find(x=>x>i);return make(at,[s,m[e-1][1]])}
  if(a>1)return make(at,end);
  let l=s,t=size(s);while(l>k.from&&t+size(l-1)<=T)t+=size(--l);return make([l,1],end)}
// بداية المقدار التالي: بقية السورة، أو السورة التي قبلها في المصحف، ثم العودة إلى أول الدورة
const after=(k,x)=>{const a=x.e||x.a,b=x.b;if(a[0]===b[0]&&b[1]<cntA(b[0]))return b;const l=a[0]-1;return l<k.from||l>k.to?[k.to,1]:[l,1]};
const next=(k,x)=>{const n=after(k,x);return n===x.b?[n[0],n[1]+1]:n},head=x=>x.a[0]===x.b[0]?x.a:[x.b[0],1];
// السور التي سُمعت في الدورة الحالية: {سورة: {g,date}}. إذا اكتمل النطاق بدأت دورة جديدة من اليوم التالي
const history=k=>[...Object.entries(S.rev).filter(([,o])=>o[k.id]).map(([date,o])=>({...o[k.id],date})),...S.more.filter(m=>m.kid===k.id)].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
function heard(k,upto){let H={},day='';const full=()=>R(k.from,k.to).every(s=>H[s]);
  for(const o of history(k)){if(o.date>upto)break;if(o.date!==day&&full())H={};day=o.date;ends(o).forEach(s=>H[s]={g:gOf(o,s),date:o.date})}
  return day<upto&&full()?{}:H}
// المقدار القادم: يتخطى ما سُمع في هذه الدورة
function due(k){if(k.cur)return k.cur;const H=heard(k,now());let at=k.at;if(at[0]<k.from||at[0]>k.to)at=[k.to,1];if(R(k.from,k.to).every(s=>H[s]))return portion(k,at);
  for(let i=k.from;i<=k.to&&H[at[0]];i++)at=next(k,make([at[0],1],[at[0],cntA(at[0])]));let x=portion(k,at);const ps=parts(x),e=x.a;while(ps.length>1&&H[ps[0].a[0]])ps.shift();x=make(ps[0].a,x.b);if(e+''!==x.a+'')x.e=e; // بداية المقدار قبل حذف ما سُمع
  const sk=ps.filter(p=>H[p.a[0]]).map(p=>p.a[0]);return sk.length?{...x,sk}:x}
const begun=k=>!!k.cur||!k.fresh&&Object.values(S.rev).some(o=>o[k.id]);
const name=({a,b,pg})=>{if(pg)return'سورة '+SURAHS[a[0]-1][0]+'، صفحة '+N(pg);const w=a[1]===1&&b[1]===cntA(b[0]),x=SURAHS[a[0]-1][0],y=SURAHS[b[0]-1][0];return a[0]===b[0]?'سورة '+x+(w?'':'، الآيات '+N(a[1])+' إلى '+N(b[1])):w?'من '+y+' إلى '+x:'من '+at(a)+' إلى '+at(b)};
const rubs=n=>n===1?'ربع واحد':n===2?'ربعان':N(n)+(n<11?' أرباع':' ربعًا');
const ends=o=>o.pg?[]:R(o.a[0],o.b[0]).filter(s=>(s<o.b[0]||o.b[1]===cntA(s))&&gOf(o,s));

// ---- البيانات ----
// يحوّل نسخ البيانات الأقدم إلى الشكل الحالي دون فقد السجل
function upgrade(x){const all={from:1,to:114,n:4},pos=u=>u===58?AMMA:u*4;
  if(x.v!==2)x={mem:x.mem,kids:x.kids.map(k=>({...k,from:RUBS[(k.from-1)*8][0],to:endOf(k.to*8-1)[0],n:4,pos:pos(k.pos)})),rev:Object.fromEntries(Object.entries(x.rev).map(([d,o])=>[d,Object.fromEntries(Object.entries(o).map(([k,r])=>[k,{...portion(all,start(all,pos(r.u))),g:r.g}]))]))};
  const z={v:2,sh:x.sh||'',adj:x.adj||[],hol:x.hol||[],hs:x.hs||{},pay:x.pay||[],me:{j:x.me?.j||{},q:x.me?.q||{}},rev:x.rev,more:x.more||[],redo:x.redo||[],add:x.add||[],mem:x.mem.map(m=>({...m,d:m.d||(m.n?{[m.date]:m.n}:{})})),kids:x.kids.map(({pos,...k})=>k.o===1?k:{...k,o:1,at:[k.to,1],...(k.cur?.e?{cur:null}:{})}).map(k=>k.one===undefined?{...k,one:k.id==='k4'?1:0}:k).map(k=>k.pz===undefined?{...k,pz:pzDef(k)}:k).map(k=>k.f10?k:{...k,f10:1,fh:{}})};z.mem.forEach(m=>{if(!m.fx&&m.o===undefined)m.o=m.s>=(z.kids.find(k=>k.id===m.kid)?.from??999)?1:0});return z} // o:1 = الترتيب من الناس إلى البقرة
let memo={};let S={v:2,sh:'',adj:[],hol:[],hs:{},pay:[],me:{j:{},q:{}},kids:[],rev:{},more:[],redo:[],add:[],mem:[]};try{const x=JSON.parse(localStorage.getItem(KEY));if(x?.kids)S=upgrade(x)}catch{}
const save=()=>{memo={};S.kids.forEach(feed);try{localStorage.setItem(KEY,JSON.stringify(S));dirty()}catch{box('<h2>لم يُحفظ</h2><p>مساحة المتصفح ممتلئة أو التخزين موقوف.</p><button data-a="x">إغلاق</button>')}};
// لكل ابن لونه، ويمكن تغييره من الإعدادات
const COLORS=['أزرق','بنفسجي','وردي','برتقالي','أخضر','بني'],col=k=>k.color??Math.max(0,S.kids.indexOf(k)),cls=k=>'kc c'+col(k);
let view='day',date=now(),who=0;

function unitFor(k,d){const o=S.rev[d]?.[k.id];if(o)return{x:o,g:o.g,done:true};const t=now();if(d<t)return{x:null};if(d===t)return{x:begun(k)?due(k):null};
  if(!begun(k))return{x:null,later:true};let x=due(k);for(let y=t;y<d;y=plus(y,1))if(!off(y,k)&&!(y===t&&S.rev[t]?.[k.id]))x=portion(k,next(k,x));return{x,later:true}}
const what=m=>m.us?(m.us.length>2?'':'سورة ')+usT(m.us):'سورة '+SURAHS[m.s-1][0]+(m.p?'، صفحة '+N(m.p):m.r?'، الآيات '+N(m.r[0])+' إلى '+N(m.r[1]):'');
// التقييم بحسب طول المقدار في المصحف: خطآن لكل خمسة أسطر، أي ٦ في الصفحة الكاملة، وما زاد يُعاد
const lim=L=>{const m=Math.max(1,Math.floor(L*.4+1e-6));return[Math.floor(m/2),Math.floor(m*5/6),m]};
const gr=(e,L)=>{const[a,b,c]=lim(L);return e<=a?4:e<=b?3:e<=c?2:1};
const least=(g,L)=>{const[a,b,c]=lim(L);return g===4?0:g===3?a+1:g===2?b+1:c+1}; // أقل عدد أخطاء لتقييم قديم بلا عدد
const lines=({a,b})=>LINES[b[0]-1][b[1]-1]/10-(a[1]>1?LINES[a[0]-1][a[1]-2]/10:0); // داخل سورة واحدة
const pageOf=([s,a])=>PSTART.findLastIndex(f=>f[0]<s||f[0]===s&&f[1]<=a)+1;
// السورة التي تمتد على أكثر من صفحة تُقسم إلى صفحاتها، ولكل صفحة تقييمها
function units(p){const f=pageOf(p.a),t=pageOf(p.b),s=p.a[0];return f===t?[p]:R(f,t).map(g=>{const n=PSTART[g];return{a:g===f?p.a:[s,PSTART[g-1][1]],b:g===t?p.b:[s,n[1]-1],p:g,q:g,c:1,pg:g}})}
const mpart=m=>{if(m.r)return{a:[m.s,m.r[0]],b:[m.s,m.r[1]]};if(!m.p)return{a:[m.s,1],b:[m.s,cntA(m.s)]};const f=PSTART[m.p-1],n=PSTART[m.p];return{a:[m.s,f[0]===m.s?f[1]:1],b:[m.s,n&&n[0]===m.s?n[1]-1:cntA(m.s)]}};
const rule=L=>{const[a,b,c]=lim(L),u=n=>n===1?'خطأ واحد ':'حتى '+N(n)+' ',l=Math.max(1,Math.round(L));return(l===1?'سطر واحد':l===2?'سطران':N(l)+(l<11?' أسطر':' سطرًا'))+': '+(a?u(a)+'ممتاز، ':'بلا أخطاء ممتاز، ')+(b>a?u(b)+'جيد جدًا، ':'')+(c>b?u(c)+'جيد، ':'')+'وأكثر يُعاد'};
const errs=e=>!e?'بلا أخطاء':e===1?'خطأ واحد':e===2?'خطآن':N(e)+(e%100>2&&e%100<11?' أخطاء':' خطأ');
const grade=g=>`<span class="g g${g}">${GR[g]}</span>`;
// ---- تقييم كل سورة على حدة ----
const parts=x=>R(x.a[0],x.b[0]).map(s=>make(s===x.a[0]?x.a:[s,1],s===x.b[0]?x.b:[s,cntA(s)]));
const whole=p=>p.a[1]===1&&p.b[1]===cntA(p.b[0]),live=x=>parts(x).filter(p=>!x.sk?.includes(p.a[0])).reverse(),left=x=>live(x).filter(p=>!gOf(x,p.a[0]));
const gOf=(r,s)=>r.gs?r.gs[s]:r.g,short=p=>SURAHS[p.a[0]-1][0]+(p.pg?' ص '+N(p.pg):p.a[1]===1&&p.b[1]===cntA(p.b[0])?'':' '+N(p.a[1])+'–'+N(p.b[1]));
const avg=gs=>{const v=Object.values(gs);return v.every(g=>g===1)?1:Math.max(2,Math.round(v.reduce((a,g)=>a+g,0)/v.length))};
// الصفحات (أو السورة القصيرة) التي تحتاج إعادة
const bad=(r,p)=>{const e=r.ep?.[p.a[0]];return e?units(p).filter(u=>gr(e[u.pg]||0,lines(u))===1):gOf(r,p.a[0])===1?[p]:[]};
const badTx=l=>{l=l.filter(u=>u.pg);return l.length?(l.length===1?'تُعاد صفحة ':'تُعاد الصفحات ')+l.map(u=>N(u.pg)).join('، '):''};
const groups=r=>{const t=groups0(r),b=badTx(parts(r).flatMap(p=>bad(r,p)));return t+(b?'، '+b:'')};
const groups0=r=>{const ps=parts(r).reverse(),n=p=>r.es?.[p.a[0]],l=[4,3,2,1].map(g=>[g,ps.filter(p=>gOf(r,p.a[0])===g)]).filter(x=>x[1].length);
  if(l.length===1){const t=l[0][1].reduce((a,p)=>a+(n(p)||0),0);return GR[l[0][0]]+(t?'، '+errs(t):'')}
  return l.map(([g,p])=>GR[g]+': '+p.map(x=>short(x)+(n(x)?' ('+errs(n(x))+')':'')).join('، ')).join('؛ ')};
// السور التي قُيّمت «يُعاد» تظهر في اليوم التالي حتى تُتقن
const redoOff=(kid,x)=>S.redo=S.redo.filter(o=>o.kid!==kid||o.a[0]!==x.a[0]||o.a[1]<x.a[1]||o.b[1]>x.b[1]);
const redoSet=(kid,d,x,z,gs)=>(x.pg?[x]:parts(x)).forEach(p=>{if(!gs[p.a[0]])return;redoOff(kid,p);bad(z,p).forEach(u=>S.redo.push({a:u.a,b:u.b,p:u.p,q:u.q,c:u.c,...(u.pg?{pg:u.pg}:{}),id:uid(),kid,date:d}))});
// العدّ الجاري يُحفظ مؤقتًا حتى لا يضيع إذا أُغلقت النافذة أثناء التسميع
const DK=KEY+'-draft';let DR={};try{DR=JSON.parse(localStorage.getItem(DK))||{}}catch{}
const dk=k=>[date,Q.kid,k].join('|'),keep=()=>{try{for(const k in DR)if(k.slice(0,10)<plus(now(),-1))delete DR[k];localStorage.setItem(DK,JSON.stringify(DR))}catch{}};
let Q=null; // نافذة عدّ الأخطاء: {kid,title,x أو sub,e,had,done}
const RULE='<p class="mut">لكل خمسة أسطر خطآن، وللصفحة الكاملة ستة، وما زاد يُعاد</p>';
const uk=u=>u.a[0]+'.'+u.a[1],has=(v,k)=>v[k]!==undefined;
// الأعداد المسجلة سابقًا لسورة، أو العدّ المؤقت
function start0(r,p){const s=p.a[0],us=units(p),v={};if(r&&gOf(r,s)){if(us.length>1)us.forEach(u=>{if(r.ep?.[s])v[uk(u)]=r.ep[s][u.pg]||0});else v[uk(us[0])]=r.es?.[s]??least(gOf(r,s),lines(p))}return v}
const draft=v=>k=>{const d=DR[dk(k)];if(!has(v,k)&&d!==undefined)v[k]=d};
function collect(ps,v){const gs={},es={},ep={};ps.forEach(p=>{const us=units(p),s=p.a[0];if(!us.every(u=>has(v,uk(u))))return;const n=us.map(u=>v[uk(u)]);es[s]=n.reduce((a,b)=>a+b,0);
  if(us.length>1){ep[s]=Object.fromEntries(us.map((u,i)=>[u.pg,n[i]]));gs[s]=avg(us.map((u,i)=>gr(n[i],lines(u))))}else gs[s]=gr(n[0],lines(p))});return[gs,es,ep]}
// عدّاد كبير: وحدة واحدة، أو عدة صفحات يُنتقل بينها. us: [{k,L,l,pg}]
function countBox(q){Q=q;q.v={...q.v};q.us.forEach(u=>draft(q.v)(u.k));q.i=Math.max(0,q.us.findIndex(u=>!has(q.v,u.k)));if(q.us.length>1&&q.i>0&&!q.v[q.us[q.i].k])q.i--;q.v[q.us[q.i].k]??=0;
  box(`<div style="text-align:center"><h2>${esc(q.title)}</h2><p>${q.sub}</p>${q.us.length>1?`<div class="pgs">${q.us.map((u,i)=>`<button data-a="pg" data-v="${i}"></button>`).join('')}</div>`:''}<button id="tap" class="er" data-a="err" data-v="1" aria-label="أضف خطأ"><span id="en"></span><small>اضغط عند كل خطأ</small></button><p id="eg" role="status"></p><p class="mut" id="er"></p>${q.pv===undefined?'':`<p class="nt">${pvT(q.pv)}</p>`}</div><button data-a="err" data-v="-1">إنقاص خطأ</button><div class="st"><button class="pri" id="nx" data-a="nx"></button></div>${q.extra||''}<button data-a="${q.back?'list':'x'}">${q.back?'رجوع إلى السور':q.later||'إغلاق'}</button>`,q.kid);countUp()}
function countUp(){const u=Q.us[Q.i],n=Q.v[u.k],g=gr(n,u.L);$('en').textContent=N(n);$('tap').style.setProperty('--p',Math.min(100,n/(lim(u.L)[2]+1)*100)+'%');$('eg').innerHTML=`${grade(g)} <span class="mut">${errs(n)}</span>`;$('er').textContent=(u.pg?'صفحة '+N(u.pg)+'، ':'')+rule(u.L);
  $('nx').textContent=Q.us.every(x=>has(Q.v,x.k))?'حفظ التقييم':u.pg?'الصفحة التالية':'التالي';
  $('d').querySelectorAll('.pgs button').forEach((b,i)=>{const x=Q.us[i],on=has(Q.v,x.k);b.innerHTML=`${x.l}<small>${on?errs(Q.v[x.k]):'—'}</small>`;b.className=(i===Q.i?'cur ':'')+(on&&gr(Q.v[x.k],x.L)===1?'rd':'');b.setAttribute('aria-pressed',i===Q.i)})}
const asU=(p,pre='')=>units(p).map(u=>({k:pre+uk(u),L:lines(u),pg:u.pg,l:u.pg?'ص '+N(u.pg):short(u)}));
function rateBox(q){const ps=q.x.pg?[q.x]:live(q.x);if(ps.length===1)return countBox({...q,sub:name(ps[0]),us:asU(ps[0]),pv:q.pvs?.(ps[0]),v:start0(q.r,ps[0]),done1:v=>q.done(...collect(ps,v))});
  Q=q;q.ps=ps;q.v=Object.assign({},...ps.map(p=>start0(q.r,p)));q.had={...q.v};q.rows=ps.flatMap(p=>units(p));q.rows.forEach(u=>draft(q.v)(uk(u)));
  box(`<h2>${esc(q.title)}</h2><p class="mut">${name(q.x)}</p>${RULE}${(l=>l.length?`<p class="nt">المرة السابقة: ${l.map(([p,e])=>short(p)+' '+errs(e)).join('، ')}. تُحتسب السورة إذا قلّت أخطاؤها.</p>`:'')(ps.map(p=>[p,q.pvs?.(p)]).filter(x=>x[1]>0))}${q.rows.map((u,i)=>`<div class="pr" id="p${i}"></div>`).join('')}<div class="st"><button class="pri" data-a="esave" id="gs"></button></div><button data-a="rest" id="rs">البقية سُمعت بلا أخطاء</button>${q.extra||''}<button data-a="x">${q.later||'إغلاق'}</button>`,q.kid);q.rows.forEach((u,i)=>rowUp(i))}
function rowUp(i){const u=Q.rows[i],e=Q.v[uk(u)],on=e!==undefined;$('p'+i).innerHTML=`<div class="pt"><b>${short(u)}</b>${on?grade(gr(e,lines(u))):''}</div><div class="ch">${on?`<button data-a="err" data-v="-1" data-s="${i}" aria-label="إنقاص خطأ">−</button><span>${errs(e)}</span>`:`<button data-a="err" data-v="0" data-s="${i}" class="wide">سُمعت بلا أخطاء</button>`}<button data-a="err" data-v="1" data-s="${i}">+ خطأ</button></div>`;
  const n=Object.keys(collect(Q.ps,Q.v)[0]).length,all=Q.rows.every(u=>has(Q.v,uk(u)));$('gs').disabled=!n;$('gs').textContent=n?'حفظ التقييم ('+N(n)+' من '+N(Q.ps.length)+')':'لم تكتمل أي سورة بعد';$('rs').hidden=all}
const known=r=>Object.fromEntries(parts(r).filter(p=>gOf(r,p.a[0])).map(p=>[p.a[0],gOf(r,p.a[0])]));
const redos=(k,x)=>S.redo.filter(m=>m.kid===k.id&&m.date<now()&&!(x&&live(x).some(p=>p.a[0]===m.a[0]&&p.a[1]<=m.a[1]&&p.b[1]>=m.b[1])));
// سور المقرر: كل سورة زر، وعند تقييمها تظهر عليها علامة صح
function revCard(k,i,x,later,past){const l=live(x),n=l.filter(p=>gOf(x,p.a[0])).length;
  return`<div class="rh"><b>${n===l.length?'✓ ':''}${name(x)}</b><span class="mut">${x.c?rubs(x.c)+'، ':''}${pp(x)}${n&&n<l.length?'، سُمع '+N(n)+' من '+N(l.length):''}</span></div><div class="su">${l.map(p=>{const g=gOf(x,p.a[0]);return`<button class="${g?'on g'+g:''}" data-a="one" data-v="${i}" data-s="${p.a[0]}" ${later?'disabled':''}><b>${g?'✓ ':''}${short(p)}</b>${g?`<small>${GR[g]}</small>${x.es?.[p.a[0]]?`<small>${errs(x.es[p.a[0]])}</small>`:''}${g&&!counted(k,date,x,p)?`<small>لم تُحتسب</small>`:''}${badTx(bad(x,p))?`<small><b>${badTx(bad(x,p))}</b></small>`:''}`:''}</button>`}).join('')}${date===now()?`<button class="plus" data-a="add" data-t="plus" data-v="${i}" aria-label="أضف سورة إلى المراجعة">+</button>`:''}</div><div class="ln">${later||past||n?'':`<button class="lnk" data-a="fresh" data-v="${i}">تغيير سور اليوم</button>`}${later||l.length<2?'':`<button class="lnk" data-a="rev" data-v="${i}">تقييم الكل معًا</button>`}</div>`}
let L=null; // قائمة كل السور المطلوبة من الابن
function listBox(top=0){const k=L,H=heard(k,date),o=S.rev[date]?.[k.id],x=o||(date===now()&&begun(k)?due(k):null),td=x?live(x).map(p=>p.a[0]):[],all=R(k.from,k.to).reverse(),n=all.filter(s=>H[s]).length,i=S.kids.indexOf(k);
  box(`<h2>سور ${esc(k.name)}</h2><p class="mut">اختر السورة التي سمعتها. سُمع ${N(n)} من ${N(all.length)} في هذه الدورة</p><button data-a="add" data-t="rev" data-v="${i}">اختيار من سورة إلى سورة، أو بالأرباع</button><div class="li">${all.map(s=>{const h=H[s],b=h&&h.g>1;return`<button class="r ${h?'done':''}" data-a="pick" data-v="${s}"><span><b>${SURAHS[s-1][0]}</b><span class="mut">${[td.includes(s)?'مقرر اليوم':'',h?(h.date===now()?'سُمعت اليوم':'سُمعت '+long(h.date)):''].filter(Boolean).join('، ')}</span></span>${h?grade(h.g):''}<i class="${b?'':'e'}"></i></button>`}).join('')}</div><div class="st"><button class="pri" data-a="x">تم</button></div>`,k.id);$('d').scrollTop=top}
let sec='rev';const SEC=[['rev','مراجعة'],['new','جديد'],['fix','تثبيت']];
// كل ابن بطاقة صغيرة فيها ثلاثة مربعات، ولكل قسم شكله. التفاصيل تُفتح بالضغط على المربع
const icon=t=>`<svg class="ic" viewBox="0 0 28 28" aria-hidden="true">${{new:'<rect x="2" y="2" width="24" height="24" rx="6"/><path d="M14 8.500v11M8.500 14h11"/>',rev:'<circle cx="14" cy="14" r="12"/><path d="M19 11.500a5.500 5.500 0 1 0 .3 4M19.500 8v4h-4"/>',fix:'<path class="b" d="M14 1.500 26.500 14 14 26.500 1.500 14z"/><path d="M9.500 14.300l3 3 6-6.300"/>'}[t]}</svg>`;
const LB={new:'جديد',rev:'مراجعة',fix:'تثبيت'},avS=k=>avT(k.av||5).replace(/ \(.*/,'');
// محتوى المربع: {h: السطر الرئيس، s: السطر الصغير، p: نسبة الإنجاز، ok، no: معطّل، w: يحتاج انتباهًا}
function cell(k,t,past,fut){const f=feats(k,date)[t];if(!allowed(k,date).includes(t))return{h:'—',s:'متوقف الآن',no:1};
  if(t==='new'){const l=S.mem.filter(m=>m.kid===k.id&&!m.fx&&m.date===date);if(l.length)return{h:l.length>2?sm(l[0])+' +'+N(l.length-1):l.map(sm).join('، '),s:GR[Math.min(...l.map(m=>m.g))],p:1,ok:!l.some(m=>m.g===1),w:l.some(m=>m.g===1)};if(past)return{h:'—',s:'لم يُسجَّل'};if(fut){const pp=pnew(k,date);return pp?{h:sm(pp),s:avS(k)}:{h:'—',s:''}}const n=nextNew(k);return n?{h:n,s:avS(k)}:{h:'أتمّ الحفظ',s:''}}
  if(t==='rev'){const{x,later}=unitFor(k,date);if(!x)return past?{h:'—',s:'لم تُسجَّل'}:later?{h:'—',s:'',no:1}:{h:'اختر السور',s:'أول مراجعة'};const l=live(x),n=l.filter(p=>gOf(x,p.a[0])).length,rd=date===now()?redos(k,x).length:0,ad=added(k).length,full=n===l.length;
    return{h:l.length===1?short(l[0]):SURAHS[l[0].a[0]-1][0]+' ← '+SURAHS[l.at(-1).a[0]-1][0],s:full&&!f?'لم تُحتسب':rd?'+ إعادة '+N(rd):ad?'+ إضافية '+N(ad):n?N(n)+' من '+N(l.length):l.length===1?'سورة واحدة':l.length===2?'سورتان':N(l.length)+(l.length<11?' سور':' سورة'),p:n/l.length,ok:f&&!rd&&!ad,w:full&&!f||rd}}
  if(fut){const o=pfix(k,date);if(o)return{h:sm(o),s:'مقرر',p:0};if(!k.fp&&fqOf(k))return{h:'اختر السورة',s:'أول تثبيت'};
    const c=nextF(k);return c?{h:usT(c.us),s:'بعد إتمام حفظه'}:{h:'أضف تثبيتًا',s:''}}const l=fixL(k),g=fday(k,date);if(!l.length){if(past)return{h:'—',s:'لم يُسجَّل'};if(!k.fp&&fqOf(k))return{h:'اختر السورة',s:'أول تثبيت'};const c=nextF(k),o=S.mem.find(m=>m.kid===k.id&&m.q&&openF(m));return o?{h:usT(o.us),s:'يبدأ غدًا'}:c?{h:usT(c.us),s:'بعد إتمام حفظه'}:{h:'أضف تثبيتًا',s:''}}
  const d=reps(k,date),c=l.length===1&&!past?Math.min(g,goal(l[0])-l[0].n+(l[0].d[date]||0)):g;return{h:sm(l[0])+(l.length>1?' +'+N(l.length-1):''),s:past?rpT(d):N(d)+' من '+N(c),p:Math.min(1,d/c),ok:f}}
const tile=(k,i,t,past,fut)=>{const c=cell(k,t,past,fut);return`<button class="tl ${t} ${c.ok?'ok':''} ${c.w?'wr':''}" data-a="open" data-t="${t}" data-v="${i}" ${c.no?'disabled':''}><span class="lb">${icon(t)}${c.ok?'✓ ':''}${LB[t]}</span><b>${c.h}</b><small>${c.s||'&nbsp;'}</small><i style="--w:${(c.p||0)*100}%"></i></button>`};
function kidDay(k,i,past,fut){if(k.ty&&!off(date,k))return lDay(k,i,past,fut);return off(date,k)?`<p class="nt">${offName(date,k)}</p>`:dayNote(k,date)+`<div class="tls">${['new','rev','fix'].map(t=>tile(k,i,t,past,fut)).join('')}</div>`}
// نافذة القسم: تعود بعد كل تقييم حتى يُغلقها، أو يكتمل القسم
let SH=null,shIn=false;
function sheet(){const{i,t}=SH,k=S.kids[i],past=date<now(),fut=date>now();box(`<h2 class="lb">${icon(t)}${k.ty?'تسميع':LB[t]}: ${esc(k.name)}</h2>${{new:newSec,rev:k.ty?lSec:revSec,fix:fixSec}[t](k,i,past,fut)}${k.ty?'':t==='new'?twiceT(k,date):t==='rev'?twiceRT(k,date):''}<button data-a="x">إغلاق</button>`,k.id);shIn=true}
function openSec(i,t){const k=S.kids[i],td=date===now();SH=null;if(k.ty){if(td&&!lToday(k).length&&!lPend(k).length&&!redos(k,null).length&&!lGot(k).length&&!lPart(k))return lpBox(i)}else if(td){if(t==='new'&&!S.mem.some(m=>m.kid===k.id&&!m.fx&&m.date===date))return act.add(i,0,'new');if(t==='rev'&&!unitFor(k,date).x&&!redos(k,null).length&&!added(k).length){SH=null;return act.list(i)}
    if(t==='fix'){const l=fixL(k);if(l.length===1)return act.cnt(l[0].id);if(!l.length)return!k.fp&&fqOf(k)?act.fst(i):fixBox(i)}}SH={i,t};sheet()}
function closed(){if(KIDS)return show();if(SH&&!shIn){const{i,t}=SH,k=S.kids[i];if(k&&view==='day'&&!(t==='rev'&&feats(k,date).rev&&!redos(k,S.rev[date]?.[k.id]).length&&!added(k).length)){render();return sheet()}}SH=null;render()}
function dayView(){
  if(off(date))return`<div class="rest"><h2>${offName(date)}</h2><p class="mut">راحة للجميع</p></div>`;
  const past=date<now(),fut=date>now();
  return cloudTip()+goalTip()+`<div class="${S.kids.length>4?'five':''}">`+S.kids.map((k,i)=>`<section class="kid ${cls(k)}">${head2(k,i,goalS(k))}${kidDay(k,i,past,fut)}</section>`).join('')+'</div>'}
// سور أضافها ولي الأمر يدويًا: تبقى ظاهرة حتى تُسمع أو تُزال
const inside=(m,x)=>!!x&&live(x).some(p=>p.a[0]===m.a[0]&&p.a[1]<=m.a[1]&&p.b[1]>=m.b[1]);
const added=k=>{if(date!==now())return[];const x=S.rev[date]?.[k.id]||(begun(k)?due(k):null);return S.add.filter(m=>m.kid===k.id&&!inside(m,x))};
const addRow=k=>{const l=added(k);return l.length?`<div class="rh"><b>سور مضافة</b></div><div class="su">${l.map(m=>`<button data-a="hear" data-v="${m.id}"><b>${short(m)}</b></button>`).join('')}</div>`:''};
function revSec(k,i,past){const{x,later}=unitFor(k,date);return`${x?revCard(k,i,x,later,past):later?'<p class="mut">تتحدد مراجعته بعد أول مراجعة تختارها.</p>':past?`<p class="mut">لم تُسجَّل مراجعة في هذا اليوم.</p>`:`<button class="r" data-a="list" data-v="${i}"><span><b>اختر سور مراجعة اليوم</b><span class="mut">تختارها من كل السور المطلوبة، ثم يتحدد كل يوم بعدها تلقائيًا</span></span><i></i></button>${k.fresh?`<button class="lnk" data-a="unfresh" data-v="${i}">العودة إلى المقرر: ${name(due(k))}</button>`:''}`}
    ${date===now()?redos(k,x).map(m=>`<button class="r" data-a="redo" data-v="${m.id}"><span><b>إعادة: ${name(m)}</b><span class="mut">قُيّمت «يُعاد» ${m.date===plus(date,-1)?'أمس':'سابقًا'}</span></span><i></i></button>`).join(''):''}
    ${S.more.filter(m=>m.kid===k.id&&m.date===date).map(m=>`<button class="r done" data-a="more" data-v="${m.id}"><span><b>${m.re?'إعادة':'مراجعة إضافية'}: ${name(m)}</b></span>${grade(m.g)}</button>`).join('')}
    ${!later&&(S.rev[date]?.[k.id]||S.more.some(m=>m.kid===k.id&&m.date===date))?`<button class="lnk" data-a="again" data-v="${i}">إعادة إدخال مراجعة ${date===now()?'اليوم':'هذا اليوم'}</button>`:''}
    ${addRow(k)}
    ${later||(!x&&!past)?'':`${past?`<button class="add" data-a="list" data-v="${i}">تسجيل سورة سُمعت في هذا اليوم</button>`:''}`}`}
const mbad=m=>m.ep?badTx(units(mpart(m)).filter(u=>gr(m.ep[u.pg]||0,lines(u))===1)):'';
const sm=m=>m.us?usT(m.us):SURAHS[m.s-1][0]+(m.p?' ص '+N(m.p):m.r?' '+N(m.r[0])+(m.r[1]>m.r[0]?'–'+N(m.r[1]):''):''),plusB=(i,t,l)=>`<button class="plus" data-a="add" data-t="${t}" data-v="${i}" aria-label="${l}">+</button>`;
// المطلوب من الجديد: يكمل من آخر آية حفظها بقدر متوسطه اليومي
// ---- مقرر الأيام القادمة: يُحسب من سجلات آخر تسميع ----
const qBlocks=k=>S.mem.filter(m=>m.kid===k.id&&(m.q||m.us)).sort((x,y)=>x.date<y.date?-1:1);
function pfix(k,d){const q=qBlocks(k),o=q.filter(m=>openF(m));if(o.length)return o[o.length-1];
  const nx=q.filter(m=>m.date>now()).sort((x,y)=>x.date<y.date?-1:1);return nx[0]||null}
function pnew(k,d){if(k.from<2)return null;const s=k.from-1,cs=cntA(s);let a=lastAy(k,s);if(a>=cs)return null;
  const t=now(),rec=S.mem.some(m=>m.kid===k.id&&!m.fx&&m.date===t);
  for(let y=t;y<d;y=plus(y,1))if(!off(y,k)&&!(y===t&&rec)){a=ayTo(k,s,a+1);if(a>=cs)return null}
  return{s,r:[a+1,ayTo(k,s,a+1)]}}
function nextNew(k){if(k.from<2)return'';const s=k.from-1,a=lastAy(k,s),b=a<cntA(s)?a+1:1;return sm(a||size(s)-2>1.3*(k.av||5)?{s,r:[b,ayTo(k,s,b)]}:{s})}
function newSec(k,i,past,fut){const l=S.mem.filter(m=>m.kid===k.id&&!m.fx&&m.date===date),nx=nextNew(k);if(fut){const pp=pnew(k,date);return pp?`<p class="nt">المقرر المتوقع حسب آخر تسميع: <b>${sm(pp)}</b></p><p class="mut">يتأكد ويتحدد في يومه.</p>`:'<p class="mut">يتحدد في يومه.</p>'}
  return`<div class="su">${l.map(m=>`<button class="on g${m.g}" data-a="mem" data-v="${m.id}"><b>✓ ${sm(m)}</b><small>${GR[m.g]}</small>${m.e?`<small>${errs(m.e)}</small>`:''}${mbad(m)?`<small><b>${mbad(m)}</b></small>`:''}</button>`).join('')}${!l.length&&!past&&nx?`<button data-a="add" data-t="new" data-v="${i}"><b>${nx}</b></button>`:''}${plusB(i,'new','أضف حفظًا جديدًا')}</div>`}
const fixL=k=>S.mem.filter(m=>m.kid===k.id&&(date===now()?openF(m)&&m.date<=date||m.d[date]:m.d[date]));
function fixSec(k,i,past,fut){if(fut){const o=pfix(k,date),c=o?null:nextF(k),h=o?sm(o):c?usT(c.us):'';
  return h?`<p class="nt">المقرر المتوقع: <b>${h}</b></p><p class="mut">${o?'يتأكد ويتحدد في يومه.':'يبدأ بعد إتمام حفظه.'}</p>`:'<p class="mut">يتحدد في يومه.</p>'}const t=now(),l=fixL(k);if(!l.length&&past)return'<p class="mut">لم يُسجَّل تثبيت في هذا اليوم.</p>';
  return`<div class="su">${l.map(m=>`<button class="fx ${m.n>=goal(m)||m.d[date]>=fday(k,date)?'on':''}" style="--f:${m.n/goal(m)*100}%" data-a="cnt" data-v="${m.id}"><b>${m.n>=goal(m)||m.d[date]>=fday(k,date)?'✓ ':''}${sm(m)}</b><small>${past?'كُرّر '+N(m.d[date]):m.n>=goal(m)?'اكتمل':`اليوم ${N(m.d[t]||0)} من ${N(Math.min(fday(k,t),goal(m)-m.n+(m.d[t]||0)))}</small><small>المجموع ${N(m.n)} من ${N(goal(m))}`}</small></button>`).join('')}${past?'':plusB(i,'fix','أضف تثبيتًا')}</div>${past?'':`${waitT(k)}${!k.fp&&fqOf(k)?`<button class="add" data-a="fst" data-v="${i}">اختر أول سورة للتثبيت</button>`:''}<div class="ln"><button class="lnk" data-a="fixc" data-v="${i}">التحكم في التثبيت</button></div>`}`}
const pp=x=>x.p===x.q?'صفحة '+N(x.p):'صفحة '+N(x.p)+' إلى '+N(x.q);
// ---- خلاصة اليوم ----
function sums(k,d){if(k.ty)return lSums(k,d);const did=[],not=[],o=S.rev[d]?.[k.id],mine=S.mem.filter(m=>m.kid===k.id);
  if(o){did.push(`المراجعة: ${left(o).length?live(o).filter(p=>gOf(o,p.a[0])).map(short).join('، '):name(o)} (${groups(o)})`);const nc=live(o).filter(p=>gOf(o,p.a[0])&&!counted(k,d,o,p));if(nc.length)not.push('لم تُحتسب لأن الأخطاء لم تقل: '+nc.map(short).join('، '));if(left(o).length)not.push('بقي من المراجعة: '+left(o).map(short).join('، '))}else not.push('المراجعة'+(d===now()&&begun(k)?': '+name(due(k)):''));
  S.more.filter(m=>m.kid===k.id&&m.date===d).forEach(m=>did.push(`${m.re?'إعادة':'مراجعة إضافية'}: ${name(m)} (${groups(m)})`));if(d===now())redos(k,o||(begun(k)?due(k):null)).forEach(m=>not.push('إعادة: '+name(m)));
  if(d===now())S.add.filter(m=>m.kid===k.id&&!inside(m,o||(begun(k)?due(k):null))).forEach(m=>not.push('مراجعة مضافة: '+name(m)));
  const nw=mine.filter(m=>!m.fx&&m.date===d);nw.forEach(m=>did.push(`حفظ جديد: ${what(m)} (${GR[m.g]}${m.e?'، '+errs(m.e):''}${mbad(m)?'، '+mbad(m):''})`));if(!nw.length&&allowed(k,d).includes('new'))not.push('حفظ جديد');
  mine.filter(m=>m.date<=d).forEach(m=>{const t=m.d[d]||0,n=Object.entries(m.d).reduce((a,[y,c])=>a+(y<=d?c:0),0);if(n-t>=goal(m))return;if(n>=goal(m))did.push('اكتمل تثبيت '+what(m));else if(t>=fday(k,d))did.push(`تثبيت ${what(m)}: ${rpT(t)}، بقي ${N(goal(m)-n)}`);else if(allowed(k,d).includes('fix')&&(t||!m.h))not.push(`تثبيت ${what(m)}: ${t?'كُرّر '+N(t)+' في هذا اليوم':'لم يُكرَّر في هذا اليوم'}، بقي ${N(goal(m)-n)}`)});return{did,not}}
function sumView(){if(off(date))return`<div class="rest"><h2>${offName(date)}</h2><p class="mut">راحة للجميع</p></div>`;if(date>now())return'<div class="rest"><p class="mut">لم يأتِ هذا اليوم بعد.</p></div>';
  return S.kids.map((k,i)=>{const{did,not}=sums(k,date);return`<section class="kid ${cls(k)}">${head2(k,i)}${off(date,k)?`<p class="nt">${offName(date,k)}</p></section>`:`${progress(k,date)}${dayNote(k,date)}<p class="mut">تم ${N(did.length)}، ولم يتم ${N(not.length)}</p>${did.length?`<h3 class="g">ما تم</h3><ul class="ok">${did.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${not.length?`<h3 class="g g1">ما لم يتم</h3><ul>${not.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</section>`}`}).join('')+'<button class="pri" data-a="share" style="margin-top:20px">إرسال الخلاصة</button>'}
const long=d=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(D(d));
const sumText=()=>'خلاصة '+long(date)+'\n\n'+S.kids.map(k=>{if(off(date,k))return k.name+'\n'+offName(date,k);const{did,not}=sums(k,date);return k.name+did.map(x=>'\n✓ '+x).join('')+not.map(x=>'\n✗ '+x).join('')+(date>=PAY0?'\nريالات اليوم: '+riyal(k.ty?prizes(k).got.filter(p=>p.d===date).length*PRIZE:wage(k,date))+'، الرصيد: '+riyal(balance(k)):'')}).join('\n\n');
function suView(){const k=S.kids[who]||S.kids[0],c={},last={};const h=history(k);h.forEach(r=>{ends(r).forEach(s=>{if(counted(k,r.date,r,parts(r).find(p=>p.a[0]===s)))c[s]=(c[s]||0)+1});if(!r.pg)R(r.a[0],r.b[0]).forEach(s=>last[s]=gOf(r,s)||last[s])});
  const l=R(1,114).filter(s=>c[s]).sort((a,b)=>c[b]-c[a]||a-b),mx=Math.max(1,...Object.values(c));
  return`<div class="chips">${S.kids.map((x,i)=>`<button class="${cls(x)}" data-a="who" data-v="${i}" aria-pressed="${x===k}">${esc(x.name)}</button>`).join('')}</div><p class="mut">كم مرة أتمّ مراجعة كل سورة، الأكثر أولًا، وآخر تقييم لها</p><div class="${cls(k)}">${l.map(s=>`<div class="s"><b>${SURAHS[s-1][0]}</b><div><i style="width:${c[s]/mx*100}%"></i></div><span>${c[s]===1?'مرة':c[s]===2?'مرتان':N(c[s])+(c[s]<11?' مرات':' مرة')}<br>${grade(last[s])}</span></div>`).join('')||'<p style="padding-block:24px">ستظهر السور هنا بعد تسجيل أول مراجعة تكتمل بها سورة.</p>'}</div>`}
const opt=(l,v,f)=>l.map(x=>`<option value="${x}" ${x==v?'selected':''}>${f(x)}</option>`).join('');
const so=(v,to=114)=>opt(R(1,to).reverse(),v,x=>N(x)+'. '+SURAHS[x-1][0]);
function setView(){const first=!S.kids.length,ks=R(0,Math.max(4,S.kids.length)-1).map(i=>S.kids[i]||{name:'',from:1,to:114,n:4});
  return`<form id="f">${first&&!acc?'<h2>لك سجل من قبل؟</h2><button type="button" class="pri" data-a="cform" data-v="in" style="margin:0">الدخول بحسابي</button><button type="button" data-a="cform" data-v="rec" style="margin:0">الدخول برمز الاسترجاع</button>':''}${first?'<button type="button" data-a="crecover" style="margin:0 0 12px">كان لي سجل سابق: استرجاع برموز الأبناء</button>':''}<h2>${first?'أو سجّل من جديد: أسماء الأبناء':'الإعدادات'}</h2>${ks.map((k,i)=>`<details class="kc c${k.color??i} fold" id="k${i}" ${first?'open':''}><summary>${esc(k.name)||'ابن آخر'}</summary><fieldset><label>الاسم<input id="n${i}" maxlength="24" autocomplete="off" value="${esc(k.name)}"></label><div class="sw" role="radiogroup" aria-label="اللون">${COLORS.map((c,j)=>`<input type="radio" class="kc c${j}" name="col${i}" value="${j}" aria-label="${c}" title="${c}" ${(k.color??i)===j?'checked':''}>`).join('')}</div>${k.ty?`<p class="mut">تسميع فقط، ولكل جزء ${riyal(PRIZE)}</p><button type="button" data-a="ldel" data-v="${i}" style="color:var(--fix)">حذف</button></fieldset></details>`:`<div class="two"><label>يراجع من سورة<select id="b${i}">${so(k.to)}</select></label><label>إلى سورة<select id="a${i}">${so(k.from)}</select></label></div><label>مقدار المراجعة كل يوم<select id="q${i}">${opt([1,2,3,4,6,8],k.n,rubs)}</select></label><label>الصف الدراسي (لمواعيد الاختبارات)<select id="g${i}">${GRADES.map(([v,l])=>`<option value="${v}" ${v===gradeOf(k)?'selected':''}>${l}</option>`).join('')}</select></label><label>أقل إنجاز له ريالات<select id="o${i}"><option value="0">قسمان في اليوم</option><option value="1" ${k.one?'selected':''}>قسم واحد يكفي (ريال)</option></select></label><label>جائزة الحفظ: ${riyal(PRIZE)} عند إتمام<select id="z${i}">${opt(['j','h3','q','0'],pzOf(k),v=>PZ[v])}</select></label><label>متوسط الحفظ الجديد في اليوم<select id="v${i}">${opt(AV,k.av||5,avT)}</select></label></fieldset></details>`}`).join('')}<button class="pri">حفظ</button></form>${first?'':'<button data-a="gl" style="margin-top:10px">الأهداف</button><button data-a="lnew" style="margin-top:10px">+ إضافة اسم للتسميع فقط</button>'}
  <details class="fold" open><summary>الحفظ على الإنترنت وصفحة الأبناء</summary><div id="cloud" class="cal">${cloudView()}</div></details>${first?'':`<details class="fold"><summary>الإجازات والاختبارات</summary><div id="cal" class="cal">${calView()}</div></details>`}<details class="fold"${first?' open':''}><summary>نسخة احتياطية</summary><div style="display:grid;gap:10px;margin-top:10px"><p class="mut">يمكنك أيضًا نسخ السجل نصًا وحفظه بنفسك.</p>${first?'':'<button data-a="copy">نسخ نسخة احتياطية</button>'}<button data-a="restore">استعادة نسخة</button>${localStorage.getItem(PREVK)?'<button data-a="cprev">السجل السابق في هذا الهاتف</button>':''}</div></details>`}
function render(){autoAssign();memo={};const t=now(),n=S.kids.length;if(!n)view='set';
  document.querySelector('nav').hidden=!n;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const day=['day','sum','me'].includes(view);document.querySelectorAll('[data-a=day]').forEach(b=>b.style.visibility=day?'':'hidden');
  $('t').textContent=day?long(date):view==='rep'?'التقارير':'ورد الأبناء';
  $('h').textContent=day?new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab',{day:'numeric',month:'long',year:'numeric'}).format(D(date)):'';$('today').hidden=!day||date===t;
  $('tip').hidden=n>0||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  $('m').innerHTML=view==='day'?dayView():view==='sum'?sumView():view==='rep'?repView():view==='me'?meView():setView()}
const box=(h,kid)=>{shIn=false;const k=S.kids.find(k=>k.id===kid);$('d').className=k?cls(k):'';$('d').innerHTML=h;if(!$('d').open)$('d').showModal()},shut=()=>$('d').close(),mem=v=>S.mem.find(m=>m.id===v);
// أرباع السورة الواحدة: [أول آية، آخر آية]
const inS=s=>R(rubOf(s,1),rubOf(s,cntA(s))).map(i=>[RUBS[i][0]===s?RUBS[i][1]:1,endOf(i)[0]===s?endOf(i)[1]:cntA(s)]);
const ro=(s,v)=>inS(s).map(([a,b],i)=>`<option value="${i}" ${i===v?'selected':''}>${N(a)} إلى ${N(b)}</option>`).join('');
// نموذج واحد للمراجعة والجديد والتثبيت
let K=null,T='new',PLUS=false;const sel=(id,l,o)=>`<label>${l}<select id="${id}">${o}</select></label>`,val=(id,d)=>$(id)?+$(id).value:d;
// الحفظ بالآيات: يبدأ بعد آخر آية سُجّلت في السورة، ويقترح نهاية بقدر المتوسط اليومي
const lastAy=(k,s)=>Math.max(0,...S.mem.filter(m=>m.kid===k.id&&!m.fx&&m.s===s).map(m=>mpart(m).b[1]));
const ayTo=(k,s,a)=>{for(let b=a;b<cntA(s);b++)if(lines({a:[s,a],b:[s,b]})>=(k.av||5)-.4)return b;return cntA(s)};
const ayHint=()=>{if($('al'))$('al').textContent='المقدار: '+avN(lines({a:[+$('ns').value,+$('np').value],b:[+$('ns').value,+$('nq').value]}))};
const avN=L=>{const n=Math.max(1,Math.round(L));return(n===1?'سطر واحد تقريبًا':n===2?'سطران تقريبًا':N(n)+(n<11?' أسطر':' سطرًا')+' تقريبًا')+(n>5?' ('+pgT(L/15)+')':'')};
function form(ch,ps){const rv=T==='rev',d0=PLUS?S.rev[date]?.[K.id]&&!left(S.rev[date][K.id]).length?head(due(K)):next(K,due(K)):rv?head(due(K)):[T==='new'&&K.from>1?K.from-1:K.last||K.from,1],s=ps||val('ns',d0[0]),[,p,q]=SURAHS[s-1],w=ps?'rb':$('nw')?.value||(T==='new'&&(lastAy(K,s)||size(s)-2>1.3*(K.av||5))?'ay':'all'),la=lastAy(K,s),a0=la<cntA(s)?la+1:1,fresh=ps||ch==='ns'||ch==='nw';
  const has=rv&&S.rev[date]?.[K.id],r0=fresh?0:Math.max(0,rubOf(...d0)-rubOf(s,1)),nat=s>=K.from&&s<=K.to?portion(K,[s,1]).a[0]:s,to=Math.min(s,ch==='ns'?nat:val('nt',nat));
  const amt=[['all',rv?'سورة أو سور كاملة':'السورة كاملة'],...(rv?[]:[['ay','آيات']]),['rb','أرباع'],...(rv?[]:[['pg','صفحات']])].map(([v,l])=>`<option value="${v}" ${v===w?'selected':''}>${l}</option>`).join('');
  const op=T==='fix'?S.mem.filter(m=>m.kid===K.id&&openF(m)):[];
  box(`<form id="nf" style="padding:0"><h2>${{rev:PLUS?'إضافة سور للمراجعة':has?'مراجعة إضافية':'مراجعة',new:'حفظ جديد',fix:'تثبيت'}[T]}: ${esc(K.name)}</h2>${op.length?`<p class="mut">أكمل تثبيتًا مفتوحًا</p>${op.map(m=>`<button type="button" class="r" style="margin:0" data-a="cnt" data-v="${m.id}"><span><b>${what(m)}</b></span><span class="n">${N(m.n)} / ${N(goal(m))}</span></button>`).join('')}<p class="mut">أو ابدأ تثبيتًا آخر</p>`:''}
  ${sel('nw','المقدار',amt)}${rv&&w==='all'?`<div class="two">${sel('ns','من سورة',so(s))}${sel('nt','إلى سورة',so(to,s))}</div>`:sel('ns','السورة',so(s))}
  ${w==='rb'?`<div class="two">${sel('np',rv?'من ربع (الآيات)':'من ربع',ro(s,rv?r0:0))}${rv?sel('nc','عدد الأرباع',opt([1,2,3,4,5,6,7,8],fresh||!$('nc')?K.n:val('nc'),rubs)):sel('nq','إلى ربع',ro(s,0))}</div>`:w==='ay'?`<div class="two">${sel('np','من آية',opt(R(1,cntA(s)),a0,N))}${sel('nq','إلى آية',opt(R(1,cntA(s)),ayTo(K,s,a0),N))}</div><p class="nt" id="al" style="margin:0"></p>`:w==='pg'?`<div class="two">${sel('np','من صفحة',opt(R(p,q),p,N))}${sel('nq','إلى صفحة',opt(R(p,q),p,N))}</div>`:''}
  <p class="mut">${rv?PLUS?'تظهر السور مع مراجعة اليوم، وتبقى حتى تُسمع أو تزيلها. ترتيب الأيام لا يتغير.':has?'تُضاف إلى مراجعة هذا اليوم ولا تغيّر ترتيب الأيام التالية.':'اليوم التالي يكمل من حيث ينتهي هذا المقدار.':`العدّاد ${N(K.fg||GOAL)} مرة ${w==='pg'?'لكل صفحة':w==='rb'?'لكل ربع':w==='ay'?'لهذه الآيات':'للسورة'}`}</p><button class="pri">${PLUS?'إضافة':T==='fix'?'حفظ':'التالي'}</button>${PLUS?`<button type="button" data-a="list" data-v="${S.kids.indexOf(K)}" style="margin:0">عرض كل سوره وما سُمع منها</button>`:''}<button type="button" data-a="x" style="margin:0">إلغاء</button></form>`,K.id);ayHint()}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// تسجيل المراجعة المقررة وتحديد ما بعدها
const pure=({a,b,p,q,c,sk,e,u,bs})=>({a,b,p,q,c,...(u?{u}:{}),...(bs?{bs}:{}),...(sk?{sk}:{}),...(e?{e}:{})});
function mark(k,gs,es={},ep={}){const o=S.rev[date]?.[k.id],x=pure(o||due(k)),z={...x,gs:{...(o?known(o):{}),...gs},es:{...o?.es,...es},ep:{...o?.ep,...ep}};z.g=avg(z.gs);z.bs??=need2(k,x);S.add=S.add.filter(m=>m.kid!==k.id||!gs[m.a[0]]||!inside(m,x));redoSet(k.id,date,x,z,gs);
  (S.rev[date]??={})[k.id]=z;if(!o||k.l===date){const f=left(z);k.l=date;k.cur=null;delete k.fresh;k.at=f.length?f[0].a:next(k,x)}}
// إلغاء تقييم سورة واحدة، أو المراجعة كلها إذا لم تُحدَّد سورة
function unmark(k,s){const o=S.rev[date][k.id],x=pure(o),gs=known(o);parts(x).forEach(p=>{if(!s||p.a[0]===s)S.redo=S.redo.filter(m=>m.kid!==k.id||m.date!==date||m.a[0]!==p.a[0])});const es={...o.es},ep={...o.ep};if(s){delete gs[s];delete es[s];delete ep[s]}
  if(s&&Object.keys(gs).length){const z={...x,gs,es,ep,g:avg(gs)};S.rev[date][k.id]=z;if(k.l===date){k.cur=null;k.at=left(z)[0].a}}else{delete S.rev[date][k.id];if(k.l===date){k.cur=x;k.l=''}}}
// حذف كل مراجعات اليوم لابن واحد لإدخالها من جديد، دون المساس بالحفظ والتثبيت
function again(k,other){const mine=!!S.rev[date]?.[k.id],now_=k.l===date;if(mine)unmark(k);
  S.more.filter(m=>m.kid===k.id&&m.date===date).forEach(m=>parts(m).forEach(p=>{redoOff(k.id,p);if(m.re)S.redo.push({...p,...(m.pg?{pg:m.pg,p:m.pg,q:m.pg}:{}),id:uid(),kid:k.id,date:plus(date,-1)})}));S.more=S.more.filter(m=>m.kid!==k.id||m.date!==date);
  if(other&&date===now()&&(now_||!mine)){if(k.cur)k.at=head(k.cur);k.cur=null;k.fresh=true}}
let LT=0;
function rateOne(k,s,back){const o=S.rev[date]?.[k.id],x=o||due(k),p=parts(x).find(p=>p.a[0]===s),g=o&&gOf(o,s);rateBox({pvs:p=>prevE(k,date,p),back,kid:k.id,title:'تقييم '+k.name,x:p,r:o,later:'إغلاق',done:(...a)=>mark(k,...a),extra:g?`<button data-a="un1" data-v="${s}" style="color:var(--fix)">إلغاء التقييم</button>`:''})}
// العودة إلى المقرر التلقائي لمن لم يُسجَّل له شيء بعد
const k0=k=>{if(!begun(k))k.cur=due(k)};
// ---- الإسناد التلقائي أول اليوم: مراجعة وتثبيت بلا اختيار من الأب ----
// أعلى سورة محفوظة للابن: منها يبدأ التثبيت ويتابع وحده بعدها
const memTop=k=>{const l=S.mem.filter(m=>m.kid===k.id&&!m.fx);return l.length?Math.max(...l.map(m=>m.us?m.us[0][0]:m.s)):0};
function autoAssign(){if(KIDS)return;let ch=0;
  S.kids.forEach(k=>{if(k.ty)return;
    if(!k.fresh&&!begun(k)&&k.from>1){k0(k);ch=1}
    if(!k.fp&&fqOf(k)){const t=memTop(k);if(t>1){k.fp=[t,1];ch=1}}});
  if(ch)save();}
const later=()=>date===now()?'لم يُسمَّع بعد':'إلغاء';
function rateDue(v){const k=S.kids[v],o=S.rev[date]?.[k.id];rateBox({pvs:p=>prevE(k,date,p),kid:k.id,title:'تقييم '+k.name,x:o||due(k),r:o,done:(...a)=>mark(k,...a),later:o?'إغلاق':later(),extra:o?`<button data-a="unrev" data-v="${v}" style="color:var(--fix)">إلغاء التسجيل</button>`:`<button data-a="add" data-t="rev" data-v="${v}">اختر مقدارًا آخر</button>`})}
const addMore=(k,x,re,back,rm)=>rateBox({pvs:p=>re||k.ty?undefined:prevE(k,date,p),back,extra:rm?`<button data-a="unadd" data-v="${x.id}" style="color:var(--fix)">إزالة من المراجعة</button>`:'',kid:k.id,title:(re?'إعادة ':k.ty?'تسميع: ':'مراجعة إضافية: ')+k.name,x,later:re?later():'إلغاء',done:k.ty?lDone(k,x,re):(gs,es,ep)=>{const z={a:x.a,b:x.b,p:x.p,q:x.q,c:x.c,id:uid(),kid:k.id,date,g:avg(gs),gs,es,ep,...(x.pg?{pg:x.pg}:{}),...(re?{re:true}:{})};S.more.push(z);S.add=S.add.filter(m=>m.kid!==k.id||m.a[0]!==x.a[0]||m.a[1]<x.a[1]||m.b[1]>x.b[1]);redoSet(k.id,date,x,z,gs)}});
// تقييم حفظ جديد من أعداد صفحاته
const memG=(us,v)=>({e:us.reduce((t,u)=>t+v[u.k],0),g:avg(us.map(u=>gr(v[u.k],u.L))),...(us.length>1?{ep:Object.fromEntries(us.map(u=>[u.pg,v[u.k]]))}:{})});
function saveForm(){const s=+$('ns').value,w=$('nw').value;
  if(T==='rev'){let x;if(w==='all')x=make([+$('nt').value,1],[s,cntA(s)]);else{const i=rubOf(s,1)+ +$('np').value;const e=endOf(Math.min(239,i+ +$('nc').value-1));x=make([s,inS(s)[+$('np').value][0]],e[0]>s?[s,cntA(s)]:e)}
    if(PLUS){const o=S.rev[date]?.[K.id]||(begun(K)?due(K):null),dup=p=>[...(o?live(o):[]),...added(K)].some(y=>y.a[0]===p.a[0]&&y.a[1]<=p.a[1]&&y.b[1]>=p.b[1]);parts(x).reverse().filter(p=>!dup(p)).forEach(({a,b,p,q,c})=>S.add.push({a,b,p,q,c,id:uid(),kid:K.id,date}));save();return shut()}
    if(S.rev[date]?.[K.id])return addMore(K,x);K.cur=x;save();render();return rateDue(S.kids.indexOf(K))}
  const k=K,np=$('np')?+$('np').value:0,nq=$('nq')?+$('nq').value:0,end=w==='all'||$('nq').selectedIndex===$('nq').options.length-1,items=w==='pg'?R(np,nq).map(p=>({p})):w==='rb'?inS(s).slice(np,nq+1).map(r=>({r})):w==='ay'?[{r:[np,nq]}]:[{}];
  const put=o=>items.forEach((x,i)=>S.mem.push({kid:k.id,s,date,n:0,d:{},p:0,id:uid(),t:k.fg||GOAL,...(T==='new'?{h:1}:{}),...(T==='new'?{av:k.av||5,o:s>=k.from?1:0}:{}),...(typeof o==='function'?o(i):o),...x}));
  if(T==='fix'){put({fx:true});save();shut();C=S.mem[S.mem.length-1];return cntBox()}
  const many=items.length>1,us=many?items.map(x=>{const m={s,...x},p=mpart(m);return{k:'new'+uk(p),L:lines(p),pg:x.p,l:x.p?'ص '+N(x.p):N(x.r[0])+'–'+N(x.r[1])}}):asU(mpart({s,...items[0]}),'new'),lab=(many?'سورة '+SURAHS[s-1][0]:what({s,...items[0]}))+(items.length>1?'، والمقدار '+(w==='pg'?N(items.length)+' صفحات':rubs(items.length)):'');
  // الحفظ من الناس صعودًا: إذا اكتملت السورة التي تسبق النطاق دخلت في المراجعة
  countBox({kid:k.id,title:'حفظ جديد: '+k.name,sub:lab,us,later:'إلغاء',done1:v=>{put(many?i=>({e:v[us[i].k],g:gr(v[us[i].k],us[i].L)}):memG(us,v));k.last=s;if(s===k.from-1&&end)k.from=s}})}
let C=null;
function cntBox(){box(`<div style="text-align:center"><h2>${what(C)}</h2><button id="tap" data-a="tap" data-v="1" aria-label="أضف مرة"></button><p id="cl"></p></div><div class="two" style="margin-top:14px"><button data-a="tap" data-v="-1">إنقاص واحدة</button><button data-a="tap" data-v="999">أتمّ تكرار اليوم</button></div><button class="pri" data-a="x">تم</button>${C.fx?`<button data-a="rng" data-v="${C.id}">تغيير السورة والآيات</button>`:''}<button data-a="fixc" data-v="${S.kids.findIndex(k=>k.id===C.kid)}">التحكم في التثبيت</button><form id="gf"><div class="two"><label>كُرّر حتى الآن<input id="c1" type="number" inputmode="numeric" min="0" max="1000" required></label><label>العدد المطلوب<input id="c2" type="number" inputmode="numeric" min="1" max="1000" required></label></div><button style="margin:0">حفظ العددين</button></form>${C.n>=goal(C)&&!C.h?'':`<button data-a="hold" data-v="${C.id}">${C.h?'إعادة إلى التثبيت':'إيقاف مؤقت'}</button>`}${C.fx?`<button data-a="del" data-v="${C.id}" style="color:var(--fix)">حذف التثبيت</button>`:''}`,C.kid);cntUp()}
const capF=()=>Math.min(fday(S.kids.find(k=>k.id===C.kid),now()),goal(C)-C.n+(C.d[now()]||0));
const setN=n=>{const t=now();let x=n-C.n;C.n=n;if(x>0)C.d[t]=(C.d[t]||0)+x;else for(const y of Object.keys(C.d).sort().reverse()){const m=Math.min(-x,C.d[y]);C.d[y]-=m;x+=m}};
function saveCnt(){const f=(i,a)=>Math.min(1000,Math.max(a,Math.round(+$(i).value||0))),t=f('c2',1);C.t=t;setN(Math.min(t,f('c1',0)));save();cntBox()}
// التحكم في التثبيت لابن واحد
const FN=[5,10,15,20,25,30,35,40,50,60,70,80,100,150,200],fo=v=>opt([...new Set([...FN,v])].sort((a,b)=>a-b),v,rpT);
function fixBox(i){const k=S.kids[i],all=S.mem.filter(m=>m.kid===k.id&&(m.fx||m.n||!m.h)),row=m=>`<button class="r ${m.n>=goal(m)?'done':''}" data-a="cnt" data-v="${m.id}"><span><b>${what(m)}</b></span><span class="n">${N(m.n)} / ${N(goal(m))}</span></button>`,part=(l,t,h='')=>l.length?`<h3>${t}</h3>${h}${l.map(row).join('')}`:'',don=all.filter(m=>m.n>=goal(m)).slice(-15).reverse();
  box(`<h2>تثبيت ${esc(k.name)}</h2><form id="xf" data-v="${i}" style="padding-top:12px"><label>عدد التكرار لكل مقطع<select id="x1">${fo(k.fg||GOAL)}</select></label><label>التكرار في كل يوم<select id="x2">${fo(fday(k,now()))}</select></label><label>بعد حفظ الجديد يُثبَّت<select id="x3">${opt([1,2,3,0],fqOf(k),v=>v?'كل '+pg2(v):'لا شيء، أضيفه بنفسي')}</select></label><p class="mut">من أتمّ تكرار اليوم حُسب له قسم التثبيت. والتغيير يبدأ من اليوم.</p><button class="pri">حفظ</button></form>${fqOf(k)?`<button data-a="fst" data-v="${i}">${k.fp?'ابدأ التثبيت من سورة أخرى':'اختر أول سورة للتثبيت'}</button>${waitT(k)}`:''}${part(all.filter(openF),'المفتوح الآن','<p class="mut">اضغط على المقطع لتغيير سوره وآياته وعدده، أو إيقافه أو حذفه</p>')}${part(all.filter(m=>m.h&&m.n<goal(m)),'الموقوف')}${part(don,'المكتمل')}<button data-a="add" data-t="fix" data-v="${i}">+ أضف تثبيتًا</button><button data-a="x">إغلاق</button>`,k.id)}
// اختيار سور التثبيت وآياته: لبداية جديدة، أو لتغيير مقطع مفتوح. الترتيب من الناس إلى البقرة
let G=null;
function rngBox(k,m){if(m){const u=m.us||[[m.s,...(z=>[z.a[1],z.b[1]])(mpart(m))]],l=u.at(-1);G={k,m,v:[u[0][0],u[0][1],l[0],l[2]]}}else{const kn=known1(k),s=kn(k.from,1)?k.from:114;G={k,v:[s,1,s,1]};rngEnd()}rngDraw()}
const rngEnd=()=>{const c=chunk({...G.k,fq:fqOf(G.k)||2},[G.v[0],G.v[1]],1).us.at(-1);G.v[2]=c[0];G.v[3]=c[2]};
const rngUs=([s,a,z,b])=>s===z?[[s,a,b]]:[[s,a,cntA(s)],...R(z+1,s-1).reverse().map(x=>[x,1,cntA(x)]),[z,1,b]];
function rngUp(i){const v=G.v;v[i[1]-1]=+$(i).value;if(i==='s1')v[1]=1;if(i==='s1'||i==='s2')rngEnd();if(i==='s3')v[3]=cntA(v[2]);if(v[2]===v[0]&&v[3]<v[1])v[3]=v[1];rngDraw()}
function rngDraw(){const{k,m,v}=G,kn=known1(k),l=R(1,114).filter(s=>kn(s,1)||v.includes(s)&&(s===v[0]||s===v[2])).reverse(),nm=x=>N(x)+'. '+SURAHS[x-1][0],L=rngUs(v).reduce((t,[s,a,b])=>t+lines({a:[s,a],b:[s,b]}),0);
  box(`<form id="sf" style="padding:0"><h2>${m?'تغيير التثبيت: ':'بداية تثبيت '}${esc(k.name)}</h2><div class="two"><label>من سورة<select id="s1">${opt(l,v[0],nm)}</select></label><label>من آية<select id="s2">${opt(R(1,cntA(v[0])),v[1],N)}</select></label></div><div class="two"><label>إلى سورة<select id="s3">${opt(l.filter(s=>s<=v[0]),v[2],nm)}</select></label><label>إلى آية<select id="s4">${opt(R(v[2]===v[0]?v[1]:1,cntA(v[2])),v[3],N)}</select></label></div><p class="nt" style="margin:0">المقدار: ${avN(L)}</p><p class="mut">${m&&!m.q?'يتغير هذا المقطع وحده.':fqOf(k)?`بعده يتابع التطبيق وحده من حيث ينتهي: كل ${pg2(fqOf(k))} متى اكتمل حفظها.`:'المتابعة التلقائية موقوفة، فتختار ما بعده بنفسك.'}</p><button class="pri">${m?'حفظ':'ابدأ'}</button><button type="button" data-a="x" style="margin:0">إلغاء</button></form>`,k.id)}
function saveRng(){const{k,m,v}=G,us=rngUs(v),x={s:us[0][0],r:[us[0][1],us[0][2]],us},to=v[3]===cntA(v[2])?[v[2]-1,1]:[v[2],v[3]+1];
  if(m){Object.assign(m,x,{p:0});if(m.q)k.fp=to}else{S.mem=S.mem.filter(m=>!(m.kid===k.id&&m.q&&!m.n));S.mem.forEach(m=>{if(m.kid===k.id&&openF(m)&&(m.q||!m.fx&&!m.n))m.h=1});k.fp=to;S.mem.push({kid:k.id,...x,q:1,fx:true,date:now(),n:0,d:{},p:0,id:uid(),t:k.fg||GOAL})}
  delete k.f1;save();shut()}
function saveFix(f){const k=S.kids[+f.dataset.v],g=+$('x1').value,n=+$('x2').value,a=+$('x3').value;if(g!==(k.fg||GOAL))S.mem.forEach(m=>{if(m.kid===k.id&&m.n<goal(m)){const was=goal(m);if(was===(k.fg||GOAL))m.t=Math.max(g,m.n)}});k.fg=g;k.fq=a;delete k.fa;if(n!==fday(k,now()))(k.fh??={})[now()]=n;save();shut()}
function cntUp(){const y=C.d[now()]||0,c=capF(),l=goal(C)-C.n;$('tap').textContent=N(y);$('tap').style.setProperty('--p',(c?y/c:1)*100+'%');$('c1').value=C.n;$('c2').value=goal(C);$('cl').textContent=C.h?'موقوف الآن، ولا يظهر في واجبات اليوم':C.n>=goal(C)?'اكتمل التثبيت، بارك الله فيه':(y>=c?'✓ أتمّ تكرار اليوم':'اضغط الدائرة بعد كل تكرار، بقي اليوم '+N(c-y))+'. المجموع '+N(C.n)+' من '+N(goal(C))}
// يتحقق من سلامة أي سجل قبل اعتماده
function valid(y){const I=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,ay=z=>I(z?.[0],1,114)&&I(z[1],1,cntA(z[0])),x=upgrade(y),day=d=>/^\d{4}-\d\d-\d\d$/.test(d),epk=x=>Object.entries(x).every(([g,n])=>I(+g,1,604)&&I(n,0,9999)),po=o=>ay(o.a)&&ay(o.b)&&I(o.p,1,604)&&I(o.q,1,604)&&(!o.c||I(o.c,1,240))&&(o.u===undefined||o.u===1)&&(o.bs===undefined||o.bs>0&&o.bs<2e4)&&(!o.e||ay(o.e))&&(!o.sk||o.sk.every(z=>I(z,1,114)))&&(!o.gs||Object.values(o.gs).every(g=>GR[g]))&&(!o.es||Object.values(o.es).every(n=>I(n,0,9999)))&&(!o.ep||Object.values(o.ep).every(epk))&&(!o.pg||I(o.pg,1,604)),
    ok=x.kids.length&&x.kids.every(k=>(k.sh===undefined||/^[A-Z0-9]{6,8}$/.test(k.sh))&&typeof k.name==='string'&&(k.color===undefined||I(k.color,0,5))&&/^k\d$/.test(k.id)&&I(k.from,1,114)&&I(k.to,k.from,114)&&I(k.n,1,8)&&k.o===1&&ay(k.at)&&(!k.cur||po(k.cur)))&&Object.values(x.rev).every(r=>Object.values(r).every(o=>po(o)&&GR[o.g]))&&x.more.every(m=>po(m)&&GR[m.g]&&day(m.date)&&/^[a-z0-9-]+$/.test(m.id))&&x.add.every(m=>po(m)&&day(m.date)&&/^[a-z0-9-]+$/.test(m.id))&&x.redo.every(m=>po(m)&&day(m.date)&&/^[a-z0-9-]+$/.test(m.id))&&x.mem.every(m=>(m.fx||GR[m.g])&&(m.e===undefined||I(m.e,0,9999))&&(!m.ep||epk(m.ep))&&(m.li===undefined||m.li>0&&m.li<9999)&&day(m.date)&&Object.values(m.d).every(n=>I(n,0,1000))&&SURAHS[m.s-1]&&/^[a-z0-9-]+$/.test(m.id)&&I(m.n,0,1000)&&(!m.p||I(m.p,1,604))&&(!m.r||m.r.every(z=>I(z,1,286))));
    if(!ok||!/^([A-Z0-9]{10})?$/.test(x.sh)||!extraOk(x,day)||!goalOk(x,day)||!calOk(x,day))throw Error('bad');return x}
const act={...lActs,...picActs,...goalActs,open:(v,g,t)=>openSec(+v,t),...extraActs,...cloudActs,hol:()=>holBox(),unhol:v=>{S.hol=S.hol.filter(x=>x.id!==v);save();$('cal').innerHTML=calView()},
  day:v=>{date=plus(date,+v);render();scrollTo(0,0)},now:()=>{date=now();render()},view:v=>{if(v===view||!['day','sum','me'].includes(view))date=now();view=v;render();scrollTo(0,0)},who:v=>{who=+v;render()},x:shut,
  rev:v=>{if(date<=now())rateDue(v)},list:v=>{if(v!==undefined)L=S.kids[v];listBox(v===undefined?LT:0)},
  one:(v,g,t,b)=>rateOne(S.kids[v],+b.dataset.s),
  pick:v=>{LT=$('d').scrollTop;const s=+v,k=L,o=S.rev[date]?.[k.id],x=o||(date===now()&&begun(k)?due(k):null);if(x&&live(x).some(p=>p.a[0]===s))return rateOne(k,s,true);
    const m=S.more.find(m=>m.kid===k.id&&m.date===date&&m.a[0]===s&&m.b[0]===s&&whole(m));if(m)return act.more(m.id,0,0,0,true);
    if(inS(s).length>Math.max(4,k.n)){K=k;T='rev';$('d').innerHTML='';return form('',s)}
    const y=make([s,1],[s,cntA(s)]);if(!begun(k)){return rateBox({back:true,kid:k.id,title:'تقييم '+k.name,x:y,done:(...a)=>{k.cur={...y,u:1};mark(k,...a)}})}addMore(k,y,S.redo.some(r=>r.kid===k.id&&r.a[0]===s),true)},
  err:(v,g,t,b)=>{const i=b.dataset.s;if(i!==undefined){const k=uk(Q.rows[i]),e=Q.v[k];if(+v<0&&!e&&!has(Q.had,k)){delete Q.v[k];delete DR[dk(k)]}else DR[dk(k)]=Q.v[k]=Math.max(0,(e||0)+ +v);rowUp(+i)}
    else{const k=Q.us[Q.i].k;Q.v[k]=DR[dk(k)]=Math.max(0,Q.v[k]+ +v);countUp()}keep();try{navigator.vibrate?.(12)}catch{}},
  rest:()=>Q.rows.forEach((u,i)=>{Q.v[uk(u)]??=0;rowUp(i)}),
  pg:v=>{const o=Q.us[Q.i].k;DR[dk(o)]=Q.v[o];Q.i=+v;Q.v[Q.us[Q.i].k]??=0;keep();countUp()},
  nx:()=>{const n=Q.us.length;for(let j=1;j<n;j++){const i=(Q.i+j)%n;if(!has(Q.v,Q.us[i].k))return act.pg(i)}act.esave()},
  esave:()=>{const q=Q;if(q.done1){q.us.forEach(u=>delete DR[dk(u.k)]);q.done1(q.v)}else{const c=collect(q.ps,q.v);q.ps.forEach(p=>{if(c[0][p.a[0]])units(p).forEach(u=>delete DR[dk(uk(u))])});q.done(...c)}keep();save();if(q.back)listBox(LT);else shut()},
  sec:(v,g,t)=>{sec=t;render();scrollTo(0,0)},
  un1:v=>{unmark(S.kids.find(k=>k.id===Q.kid),+v);save();if(Q.back)listBox(LT);else shut()},redo:v=>{const m=S.redo.find(x=>x.id===v);addMore(S.kids.find(k=>k.id===m.kid),m,true)},

  fresh:v=>{const k=S.kids[v];if(k.cur)k.at=head(k.cur);k.cur=null;k.fresh=true;save();render();L=k;listBox()},unfresh:v=>{delete S.kids[v].fresh;k0(S.kids[v]);save();render()},
  again:v=>{const k=S.kids[v],t=date===now();box(`<h2>إعادة إدخال مراجعة ${esc(k.name)}</h2><p>تُحذف تقييمات المراجعة في ${long(date)} فقط. الحفظ الجديد والتثبيت لا يتغيران.</p><button class="pri" data-a="again2" data-v="${v}" data-g="0">${t?'تقييم السور نفسها من جديد':'حذفها'}</button>${t?`<button data-a="again2" data-v="${v}" data-g="1">اختيار سور أخرى</button>`:''}<button data-a="x">إلغاء</button>`,k.id)},
  again2:(v,g)=>{const k=S.kids[v];again(k,!!g);save();if(g||date!==now()){L=k;listBox()}else shut()},
  unrev:v=>{unmark(S.kids[v]);save();shut()},
  more:(v,g,t,b,back)=>{const m=S.more.find(x=>x.id===v);rateBox({back,kid:m.kid,title:m.re?'إعادة':'مراجعة إضافية',x:m,r:m,done:(gs,es,ep)=>{m.gs={...m.gs,...gs};m.es={...m.es,...es};m.ep={...m.ep,...ep};m.g=avg(m.gs);redoSet(m.kid,m.date,m,m,gs)},extra:`<button data-a="unmore" data-v="${v}" style="color:var(--fix)">حذف</button>`})},
  hear:v=>{const m=S.add.find(x=>x.id===v);addMore(S.kids.find(k=>k.id===m.kid),m,false,false,true)},unadd:v=>{S.add=S.add.filter(m=>m.id!==v);save();shut()},
  unmore:v=>{const m=S.more.find(x=>x.id===v);parts(m).forEach(p=>{redoOff(m.kid,p);if(m.re)S.redo.push({...p,...(m.pg?{pg:m.pg,p:m.pg,q:m.pg}:{}),id:uid(),kid:m.kid,date:plus(m.date,-1)})});S.more=S.more.filter(x=>x.id!==v);save();shut()},
  share:async()=>{const text=sumText();try{if(navigator.share)return await navigator.share({text});await navigator.clipboard.writeText(text);box('<h2>نُسخت الخلاصة</h2><p>الصقها في الرسالة.</p><button data-a="x">إغلاق</button>')}catch(e){if(e.name!=='AbortError')box(`<h2>انسخ الخلاصة</h2><textarea rows="12" readonly>${esc(text)}</textarea><button data-a="x">إغلاق</button>`)}},
  mrate:v=>{const m=mem(v),us=asU(mpart(m),'m'+v);if(us.length===1&&m.li)us[0].L=m.li;countBox({kid:m.kid,title:'تقييم الحفظ الجديد',sub:what(m),us,v:us.length===1?{[us[0].k]:m.e??least(m.g,us[0].L)}:m.ep?Object.fromEntries(us.map(u=>[u.k,m.ep[u.pg]||0])):{},done1:x=>{delete m.ep;Object.assign(m,memG(us,x))}})},
  add:(v,g,t)=>{K=S.kids[v];PLUS=t==='plus';T=PLUS?'rev':t;$('d').innerHTML='';form()},cnt:v=>{C=mem(v);cntBox()},fixc:v=>fixBox(+v),fst:v=>rngBox(S.kids[v]),rng:v=>rngBox(S.kids.find(k=>k.id===mem(v).kid),mem(v)),hold:v=>{const m=mem(v);m.h=m.h?0:1;save();shut()},tap:v=>{const c=capF(),y=C.d[now()]||0;setN(C.n+Math.max(-y,Math.min(+v,Math.max(0,c-y))));try{navigator.vibrate?.((C.d[now()]||0)>=capF()?200:12)}catch{}save();cntUp()},
  mem:v=>{const m=mem(v);box(`<h2>${what(m)}</h2><p>${grade(m.g)}${m.e===undefined?'':' <span class="mut">'+errs(m.e)+'</span>'}</p><button data-a="mrate" data-v="${m.id}">تعديل عدد الأخطاء</button><button data-a="cnt" data-v="${m.id}">عدّاد التثبيت: ${N(m.n)} من ${N(goal(m))}</button><button data-a="del" data-v="${m.id}" style="color:var(--fix)">حذف</button><button data-a="x">إغلاق</button>`,m.kid)},
  del:v=>{S.mem=S.mem.filter(m=>m.id!==v);save();shut()},
  copy:async()=>{const t=JSON.stringify(S);try{await navigator.clipboard.writeText(t);box('<h2>نُسخت النسخة</h2><p>الصقها في الملاحظات أو أرسلها لنفسك.</p><button data-a="x">إغلاق</button>')}catch{box(`<h2>انسخ هذا النص</h2><textarea rows="8" readonly>${esc(t)}</textarea><button data-a="x">إغلاق</button>`)}},
  restore:()=>box(`<h2>استعادة نسخة</h2><p class="mut">الصق النص هنا. سيحل محل السجل الحالي.</p><textarea id="rt" rows="6" aria-label="نص النسخة"></textarea><p id="re" style="color:var(--fix)" role="alert"></p><button class="pri" data-a="load">استعادة</button><button data-a="x">إلغاء</button>`),
  load:()=>{try{S=valid(JSON.parse($('rt').value));save();view='day';shut();scrollTo(0,0)}catch{$('re').textContent='النص غير صحيح أو ناقص. انسخه كاملًا ثم أعد المحاولة.'}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a](b.dataset.v,+b.dataset.g,b.dataset.t,b)});
$('d').addEventListener('close',closed);
document.addEventListener('change',e=>{const i=e.target.id;if(/^s[1-4]$/.test(i)){rngUp(i);$(i).focus()}if(i==='ns'||i==='nw'){form(i);$(i).focus()}if(!$('nq')){}else if(i==='np'&&+$('nq').value<+$('np').value)$('nq').value=$('np').value;else if(i==='nq'&&+$('nq').value<+$('np').value)$('np').value=$('nq').value;if(i==='np'&&$('nw')?.value==='ay')$('nq').value=ayTo(K,+$('ns').value,+$('np').value);if((i==='np'||i==='nq')&&$('al'))ayHint();
  if(e.target.name?.startsWith('col')){ // لا يتكرر اللون: يأخذ الآخر اللون السابق
    const me=e.target.closest('fieldset'),old=+me.className.slice(-1),v=+e.target.value;document.querySelectorAll('#f fieldset').forEach(f=>{if(f!==me&&+f.className.slice(-1)===v){f.className='kc c'+old;f.querySelector(`[value="${old}"][type=radio]`).checked=true}});me.className='kc c'+v;return}
  const m=/^([ab])(\d)$/.exec(i);if(m){const a=$('a'+m[2]),b=$('b'+m[2]);if(+a.value>+b.value)(m[1]==='a'?b:a).value=e.target.value}});
document.addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id==='cf')return cloudSubmit(e.target);if(e.target.id==='nf')return saveForm();if(e.target.id==='gg')return saveGoal();if(e.target.id==='ln')return saveNew();if(e.target.id==='lf')return addMore(LP.k,lpX());if(e.target.id==='gf')return saveCnt();if(e.target.id==='sf')return saveRng();if(e.target.id==='xf')return saveFix(e.target);if(e.target.id==='hf')return saveHol();if(e.target.id==='af')return saveAdj(e.target);
  const ks=R(0,Math.max(4,S.kids.length)-1).map(i=>S.kids[i]?.ty?{...S.kids[i],name:$('n'+i).value.trim()||S.kids[i].name,color:+document.querySelector(`[name=col${i}]:checked`).value}:({...S.kids[i],id:S.kids[i]?.id||'',name:$('n'+i).value.trim()||S.kids[i]?.name||'',from:+$('a'+i).value,to:+$('b'+i).value,n:+$('q'+i).value,av:+$('v'+i).value,gr:$('g'+i).value,one:+$('o'+i).value,pz:$('z'+i).value,color:+document.querySelector(`[name=col${i}]:checked`).value,o:1,at:S.kids[i]?.at||[+$('b'+i).value,1]})).filter(k=>k.name);
  if(!ks.length)return $('n0').focus();ks.forEach(k=>{if(k.at[0]<k.from||k.at[0]>k.to)k.at=[k.to,1];if(k.cur&&(k.cur.a[0]<k.from||k.cur.b[0]>k.to))k.cur=null;if(!k.id)k.id='k'+R(1,9).find(n=>!ks.some(x=>x.id==='k'+n))});S.kids=ks;S.mem.forEach(m=>{const k=ks.find(k=>k.id===m.kid);if(k&&!m.fx&&m.date===now())m.av=k.av});save();navigator.storage?.persist?.().catch(()=>{});view='day';date=now();render();scrollTo(0,0)});
let seen=now();document.addEventListener('visibilitychange',()=>{if(!KIDS&&!document.hidden&&seen!==now()){if(date===seen)date=now();seen=now();if(['day','sum','me','rep'].includes(view)&&!$('d').open){autoAssign();render()}}});
if(!KIDS){render();if(acc)sync()}
if(!KIDS&&'serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').then(r=>r.update()).catch(()=>{});
