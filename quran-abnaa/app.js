'use strict';
// ورد الأبناء: البيانات تُحفظ في هذا الهاتف فقط (localStorage)، ولا تُرسل إلى أي مكان.
const KEY='quran-abnaa-v1',GOAL=70,REST=2; // REST: الثلاثاء إجازة للجميع
const GR={4:'ممتاز',3:'جيد جدًا',2:'جيد',1:'يُعاد'};
const $=i=>document.getElementById(i),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=x=>Number(x).toLocaleString('ar-EG',{useGrouping:false}),R=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},now=()=>iso(new Date()),plus=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)},off=s=>D(s).getDay()===REST;

// ---- المراجعة بالأرباع: عدد يومي ثابت، ومن النبأ إلى الناس في يوم واحد ----
const AMMA=232,cntA=s=>SURAHS[s-1][3],at=([s,a])=>SURAHS[s-1][0]+' '+N(a);
const rubOf=(s,a)=>RUBS.findLastIndex(r=>r[0]<s||r[0]===s&&r[1]<=a),lo=k=>rubOf(k.from,1),hi=k=>rubOf(k.to,cntA(k.to));
const start=(k,i)=>RUBS[i][0]<k.from?[k.from,1]:[RUBS[i][0],RUBS[i][1]];
const endOf=i=>{if(i===239)return[114,6];const[s,a]=RUBS[i+1];return a>1?[s,a-1]:[s-1,cntA(s-1)]};
// المقدار يبدأ من آية محددة at ويمتد k.n أرباع، أو إلى آخر النطاق إذا كان من النبأ فما بعدها
const make=(a,b)=>{const i=rubOf(...a),j=rubOf(...b);return{a,b,p:a[1]===1?SURAHS[a[0]-1][1]:RUBS[i][2],q:b[1]===cntA(b[0])?SURAHS[b[0]-1][2]:RUBS[j][3],c:j-i+1}};
function portion(k,at){if(at[0]<k.from||at[0]>k.to)at=[k.from,1];const i=rubOf(...at),e=i>=AMMA?239:Math.min(i+k.n-1,AMMA-1),z=endOf(e);return make(at,z[0]>k.to?[k.to,cntA(k.to)]:z)}
const after=(k,b)=>{const n=b[1]<cntA(b[0])?[b[0],b[1]+1]:[b[0]+1,1];return n[0]>k.to||n[0]<k.from?[k.from,1]:n};
const due=k=>k.cur||portion(k,k.at),begun=k=>!!k.cur||Object.values(S.rev).some(o=>o[k.id]);
const name=({a,b})=>{const w=a[1]===1&&b[1]===cntA(b[0]),x=SURAHS[a[0]-1][0],y=SURAHS[b[0]-1][0];return a[0]===b[0]?'سورة '+x+(w?'':'، الآيات '+N(a[1])+' إلى '+N(b[1])):w?'من '+x+' إلى '+y:'من '+at(a)+' إلى '+at(b)};
const rubs=n=>n===1?'ربع واحد':n===2?'ربعان':N(n)+(n<11?' أرباع':' ربعًا');
const ends=o=>R(o.a[0],o.b[0]).filter(s=>s<o.b[0]||o.b[1]===cntA(s));

// ---- البيانات ----
// يحوّل نسخ البيانات الأقدم إلى الشكل الحالي دون فقد السجل
function upgrade(x){const all={from:1,to:114,n:4},pos=u=>u===58?AMMA:u*4;
  if(x.v!==2)x={mem:x.mem,kids:x.kids.map(k=>({...k,from:RUBS[(k.from-1)*8][0],to:endOf(k.to*8-1)[0],n:4,pos:pos(k.pos)})),rev:Object.fromEntries(Object.entries(x.rev).map(([d,o])=>[d,Object.fromEntries(Object.entries(o).map(([k,r])=>[k,{...portion(all,start(all,pos(r.u))),g:r.g}]))]))};
  return{v:2,rev:x.rev,more:x.more||[],redo:x.redo||[],mem:x.mem.map(m=>({...m,d:m.d||(m.n?{[m.date]:m.n}:{})})),kids:x.kids.map(({pos,...k})=>({...k,at:k.at||start(k,Math.max(lo(k),Math.min(hi(k),pos||0)))}))}}
let S={v:2,kids:[],rev:{},more:[],redo:[],mem:[]};try{const x=JSON.parse(localStorage.getItem(KEY));if(x?.kids)S=upgrade(x)}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{box('<h2>لم يُحفظ</h2><p>مساحة المتصفح ممتلئة أو التخزين موقوف.</p><button data-a="x">إغلاق</button>')}};
// لكل ابن لونه، ويمكن تغييره من الإعدادات
const COLORS=['أزرق','بنفسجي','وردي','برتقالي','أخضر','بني'],col=k=>k.color??Math.max(0,S.kids.indexOf(k)),cls=k=>'kc c'+col(k);
let view='day',date=now(),who=0;

function unitFor(k,d){const o=S.rev[d]?.[k.id];if(o)return{x:o,g:o.g,done:true};const t=now();if(d<t)return{x:null};if(d===t)return{x:begun(k)?due(k):null};
  if(!begun(k))return{x:null,later:true};let x=due(k);for(let y=t;y<d;y=plus(y,1))if(!off(y)&&!(y===t&&S.rev[t]?.[k.id]))x=portion(k,after(k,x.b));return{x,later:true}}
const what=m=>'سورة '+SURAHS[m.s-1][0]+(m.p?'، صفحة '+N(m.p):m.r?'، الآيات '+N(m.r[0])+' إلى '+N(m.r[1]):'');
const grade=g=>`<span class="g g${g}">${GR[g]}</span>`,rates=(a,v,g)=>`<div class="rate">${[4,3,2,1].map(x=>`<button data-a="${a}" data-v="${v}" data-g="${x}" aria-pressed="${x===g}">${GR[x]}</button>`).join('')}</div>`;
// ---- تقييم كل سورة على حدة ----
const parts=x=>R(x.a[0],x.b[0]).map(s=>make(s===x.a[0]?x.a:[s,1],s===x.b[0]?x.b:[s,cntA(s)]));
const gOf=(r,s)=>r.gs?.[s]??r.g,short=p=>SURAHS[p.a[0]-1][0]+(p.a[1]===1&&p.b[1]===cntA(p.b[0])?'':' '+N(p.a[1])+'–'+N(p.b[1]));
const avg=gs=>{const v=Object.values(gs);return v.every(g=>g===1)?1:Math.max(2,Math.round(v.reduce((a,g)=>a+g,0)/v.length))};
const groups=r=>{const ps=parts(r),l=[4,3,2,1].map(g=>[g,ps.filter(p=>gOf(r,p.a[0])===g)]).filter(x=>x[1].length);return l.length===1?GR[l[0][0]]:l.map(([g,p])=>GR[g]+': '+p.map(short).join('، ')).join('؛ ')};
// السور التي قُيّمت «يُعاد» تظهر في اليوم التالي حتى تُتقن
const redoOff=(kid,x)=>S.redo=S.redo.filter(o=>o.kid!==kid||o.a[0]!==x.a[0]||o.a[1]!==x.a[1]);
const redoSet=(kid,d,x,gs,keep)=>parts(x).forEach(p=>{redoOff(kid,p);if(gs[p.a[0]]===1&&!keep)S.redo.push({...p,id:uid(),kid,date:d})});
let Q=null; // نافذة التقييم المفتوحة: {title,x,gs,done,extra}
function rateBox(q){Q=q;const ps=parts(q.x),chips=(s,g)=>`<div class="ch">${[4,3,2,1].map(x=>`<button data-a="g" data-v="${s}" data-g="${x}" aria-pressed="${x===g}">${GR[x]}</button>`).join('')}</div>`;
  box(`<h2>${esc(q.title)}</h2><p class="mut">${name(q.x)}</p>${ps.length>1?`<div class="pr"><b>كل السور</b>${chips(0)}</div>`:''}${ps.map(p=>`<div class="pr" id="p${p.a[0]}"><b>${short(p)}</b>${chips(p.a[0],q.gs[p.a[0]])}</div>`).join('')}<div class="st"><button class="pri" data-a="gsave" id="gs"></button></div>${q.extra||''}<button data-a="x">${q.later||'إغلاق'}</button>`,q.kid);rateUp()}
function rateUp(){const n=parts(Q.x).filter(p=>!Q.gs[p.a[0]]).length;$('gs').disabled=n>0;$('gs').textContent=n?'بقي تقييم '+(n===1?'سورة':n===2?'سورتين':N(n)+(n<11?' سور':' سورة')):'حفظ التقييم';
  $('d').querySelectorAll('[data-a=g]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v?Q.gs[b.dataset.v]===+b.dataset.g:parts(Q.x).every(p=>Q.gs[p.a[0]]===+b.dataset.g)))}
const known=r=>Object.fromEntries(parts(r).map(p=>[p.a[0],gOf(r,p.a[0])]));
function dayView(){
  if(off(date))return'<div class="rest"><h2>إجازة</h2><p class="mut">يوم الثلاثاء راحة للجميع</p></div>';
  return S.kids.map((k,i)=>{const{x,g,done,later}=unitFor(k,date),past=date<now();
    const all=S.mem.filter(m=>m.kid===k.id),news=all.filter(m=>!m.fx&&m.date===date),open=date===now()?all.filter(m=>m.n<GOAL):[];
    return`<section class="kid ${cls(k)}"><h2>${esc(k.name)}</h2>${x?`<button class="r ${done?'done':''}" data-a="rev" data-v="${i}" aria-pressed="${!!done}" ${later?'disabled':''}><span><b>المراجعة: ${name(x)}</b><span class="mut">${x.c?rubs(x.c)+'، ':''}${pp(x)}</span></span>${g?grade(g):'<i></i>'}</button>${done&&new Set(Object.values(known(x))).size>1?`<p class="mut" style="margin:4px 4px 0">${groups(x)}</p>`:''}`:later?'<p class="mut">تتحدد مراجعته بعد أول مراجعة تختارها.</p>':past?`<p class="mut">لم تُسجَّل مراجعة في هذا اليوم.</p>`:`<button class="r" data-a="add" data-t="rev" data-v="${i}"><span><b>اختر أول مراجعة</b><span class="mut">تختار البداية بنفسك، ثم يتحدد كل يوم بعدها تلقائيًا</span></span><i></i></button>`}
    ${date===now()?S.redo.filter(m=>m.kid===k.id&&m.date<date).map(m=>`<button class="r" data-a="redo" data-v="${m.id}"><span><b>إعادة: ${name(m)}</b><span class="mut">قُيّمت «يُعاد» ${m.date===plus(date,-1)?'أمس':'سابقًا'}</span></span><i></i></button>`).join(''):''}
    ${S.more.filter(m=>m.kid===k.id&&m.date===date).map(m=>`<button class="r done" data-a="more" data-v="${m.id}"><span><b>${m.re?'إعادة':'مراجعة إضافية'}: ${name(m)}</b></span>${grade(m.g)}</button>`).join('')}
    ${news.map(m=>`<button class="r done" data-a="mem" data-v="${m.id}"><span><b>حفظ جديد: ${what(m)}</b></span>${grade(m.g)}</button>`).join('')}
    ${open.map(m=>`<button class="r" data-a="cnt" data-v="${m.id}"><span><b>تثبيت: ${what(m)}</b><span class="mut">بقي ${N(GOAL-m.n)}</span></span><span class="n">${N(m.n)} / ${N(GOAL)}</span></button>`).join('')}
    ${later?'':`<p class="mut" style="margin-top:12px">أضف</p><div class="adds">${[['rev','مراجعة'],['new','جديد'],['fix','تثبيت']].map(([t,l])=>`<button class="add" data-a="add" data-t="${t}" data-v="${i}">${l}</button>`).join('')}</div>`}</section>`}).join('')}
const pp=x=>x.p===x.q?'صفحة '+N(x.p):'صفحة '+N(x.p)+' إلى '+N(x.q);
// ---- خلاصة اليوم ----
function sums(k,d){const did=[],not=[],o=S.rev[d]?.[k.id],mine=S.mem.filter(m=>m.kid===k.id);
  if(o)did.push(`المراجعة: ${name(o)} (${groups(o)})`);else not.push('المراجعة'+(d===now()&&begun(k)?': '+name(due(k)):''));
  S.more.filter(m=>m.kid===k.id&&m.date===d).forEach(m=>did.push(`${m.re?'إعادة':'مراجعة إضافية'}: ${name(m)} (${groups(m)})`));if(d===now())S.redo.filter(m=>m.kid===k.id&&m.date<d).forEach(m=>not.push('إعادة: '+name(m)));
  const nw=mine.filter(m=>!m.fx&&m.date===d);nw.forEach(m=>did.push(`حفظ جديد: ${what(m)} (${GR[m.g]})`));if(!nw.length)not.push('حفظ جديد');
  mine.filter(m=>m.date<=d).forEach(m=>{const t=m.d[d]||0,n=Object.entries(m.d).reduce((a,[y,c])=>a+(y<=d?c:0),0);if(n-t>=GOAL)return;if(n>=GOAL)did.push('اكتمل تثبيت '+what(m));else not.push(`تثبيت ${what(m)}: ${t?'كُرّر '+N(t)+' في هذا اليوم':'لم يُكرَّر في هذا اليوم'}، بقي ${N(GOAL-n)}`)});return{did,not}}
function sumView(){if(off(date))return'<div class="rest"><h2>إجازة</h2><p class="mut">يوم الثلاثاء راحة للجميع</p></div>';if(date>now())return'<div class="rest"><p class="mut">لم يأتِ هذا اليوم بعد.</p></div>';
  return S.kids.map(k=>{const{did,not}=sums(k,date);return`<section class="kid ${cls(k)}"><h2>${esc(k.name)}</h2><p class="mut">تم ${N(did.length)}، ولم يتم ${N(not.length)}</p>${did.length?`<h3 class="g">ما تم</h3><ul class="ok">${did.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${not.length?`<h3 class="g g1">ما لم يتم</h3><ul>${not.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}</section>`}).join('')+'<button class="pri" data-a="share" style="margin-top:20px">إرسال الخلاصة</button>'}
const long=d=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(D(d));
const sumText=()=>'خلاصة '+long(date)+'\n\n'+S.kids.map(k=>{const{did,not}=sums(k,date);return k.name+did.map(x=>'\n✓ '+x).join('')+not.map(x=>'\n✗ '+x).join('')}).join('\n\n');
function suView(){const k=S.kids[who]||S.kids[0],c={},last={};const h=[...Object.entries(S.rev).filter(([,o])=>o[k.id]).map(([date,o])=>({...o[k.id],date})),...S.more.filter(m=>m.kid===k.id)].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);h.forEach(r=>{ends(r).forEach(s=>c[s]=(c[s]||0)+1);R(r.a[0],r.b[0]).forEach(s=>last[s]=gOf(r,s))});
  const l=R(1,114).filter(s=>c[s]).sort((a,b)=>c[b]-c[a]||a-b),mx=Math.max(1,...Object.values(c));
  return`<div class="chips">${S.kids.map((x,i)=>`<button class="${cls(x)}" data-a="who" data-v="${i}" aria-pressed="${x===k}">${esc(x.name)}</button>`).join('')}</div><p class="mut">كم مرة أتمّ مراجعة كل سورة، الأكثر أولًا، وآخر تقييم لها</p><div class="${cls(k)}">${l.map(s=>`<div class="s"><b>${SURAHS[s-1][0]}</b><div><i style="width:${c[s]/mx*100}%"></i></div><span>${c[s]===1?'مرة':c[s]===2?'مرتان':N(c[s])+(c[s]<11?' مرات':' مرة')}<br>${grade(last[s])}</span></div>`).join('')||'<p style="padding-block:24px">ستظهر السور هنا بعد تسجيل أول مراجعة تكتمل بها سورة.</p>'}</div>`}
const opt=(l,v,f)=>l.map(x=>`<option value="${x}" ${x==v?'selected':''}>${f(x)}</option>`).join('');
const so=(v,f=1)=>opt(R(f,114),v,x=>N(x)+'. '+SURAHS[x-1][0]);
function setView(){const first=!S.kids.length,ks=R(0,3).map(i=>S.kids[i]||{name:'',from:1,to:114,n:4});
  return`<form id="f"><h2>${first?'أسماء الأبناء وما يراجعونه':'الإعدادات'}</h2>${ks.map((k,i)=>`<fieldset class="kc c${k.color??i}" id="k${i}"><label>الاسم<input id="n${i}" maxlength="24" autocomplete="off" value="${esc(k.name)}"></label><div class="sw" role="radiogroup" aria-label="اللون">${COLORS.map((c,j)=>`<input type="radio" class="kc c${j}" name="col${i}" value="${j}" aria-label="${c}" title="${c}" ${(k.color??i)===j?'checked':''}>`).join('')}</div><div class="two"><label>يراجع من سورة<select id="a${i}">${so(k.from)}</select></label><label>إلى سورة<select id="b${i}">${so(k.to)}</select></label></div><label>المقدار كل يوم<select id="q${i}">${opt([1,2,3,4,6,8],k.n,rubs)}</select></label></fieldset>`).join('')}<p class="mut">من النبأ إلى الناس تُراجع كاملة في يوم واحد. أول مراجعة لكل ابن تختارها من صفحة اليوم.</p><button class="pri">حفظ</button></form>
  <div style="display:grid;gap:10px;margin-top:28px"><p class="mut">السجل محفوظ في هذا الهاتف وحده. انسخ نسخة احتياطية من وقت لآخر.</p>${first?'':'<button data-a="copy">نسخ نسخة احتياطية</button>'}<button data-a="restore">استعادة نسخة</button></div>`}
function render(){const t=now(),n=S.kids.length;if(!n)view='set';
  document.querySelector('nav').hidden=!n;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const day=view==='day'||view==='sum';document.querySelectorAll('[data-a=day]').forEach(b=>b.style.visibility=day?'':'hidden');
  $('t').textContent=day?long(date):view==='su'?'السور':'ورد الأبناء';
  $('h').textContent=day?new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab',{day:'numeric',month:'long',year:'numeric'}).format(D(date)):'';$('today').hidden=!day||date===t;
  $('tip').hidden=n>0||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  $('m').innerHTML=view==='day'?dayView():view==='sum'?sumView():view==='su'?suView():setView()}
const box=(h,kid)=>{const k=S.kids.find(k=>k.id===kid);$('d').className=k?cls(k):'';$('d').innerHTML=h;if(!$('d').open)$('d').showModal()},shut=()=>$('d').close(),mem=v=>S.mem.find(m=>m.id===v);
// أرباع السورة الواحدة: [أول آية، آخر آية]
const inS=s=>R(rubOf(s,1),rubOf(s,cntA(s))).map(i=>[RUBS[i][0]===s?RUBS[i][1]:1,endOf(i)[0]===s?endOf(i)[1]:cntA(s)]);
const ro=(s,v)=>inS(s).map(([a,b],i)=>`<option value="${i}" ${i===v?'selected':''}>${N(a)} إلى ${N(b)}</option>`).join('');
// نموذج واحد للمراجعة والجديد والتثبيت
let K=null,T='new';const sel=(id,l,o)=>`<label>${l}<select id="${id}">${o}</select></label>`,val=(id,d)=>$(id)?+$(id).value:d;
function form(ch){const rv=T==='rev',d0=rv?due(K).a:[T==='new'&&K.from>1?K.from-1:K.last||K.from,1],s=val('ns',d0[0]),[,p,q]=SURAHS[s-1],w=$('nw')?.value||'all',fresh=ch==='ns'||ch==='nw';
  const has=rv&&S.rev[date]?.[K.id],r0=fresh?0:Math.max(0,rubOf(...d0)-rubOf(s,1)),to=Math.max(s,ch==='ns'?s:val('nt',s)),g=val('ng',4);
  const amt=[['all',rv?'سورة أو سور كاملة':'السورة كاملة'],['rb','أرباع'],...(rv?[]:[['pg','صفحات']])].map(([v,l])=>`<option value="${v}" ${v===w?'selected':''}>${l}</option>`).join('');
  const op=T==='fix'?S.mem.filter(m=>m.kid===K.id&&m.n<GOAL):[];
  box(`<form id="nf" style="padding:0"><h2>${{rev:has?'مراجعة إضافية':'مراجعة',new:'حفظ جديد',fix:'تثبيت'}[T]}: ${esc(K.name)}</h2>${op.length?`<p class="mut">أكمل تثبيتًا مفتوحًا</p>${op.map(m=>`<button type="button" class="r" style="margin:0" data-a="cnt" data-v="${m.id}"><span><b>${what(m)}</b></span><span class="n">${N(m.n)} / ${N(GOAL)}</span></button>`).join('')}<p class="mut">أو ابدأ تثبيتًا آخر</p>`:''}
  ${sel('nw','المقدار',amt)}${rv&&w==='all'?`<div class="two">${sel('ns','من سورة',so(s))}${sel('nt','إلى سورة',so(to,s))}</div>`:sel('ns','السورة',so(s))}
  ${w==='rb'?`<div class="two">${sel('np',rv?'من ربع (الآيات)':'من ربع',ro(s,rv?r0:0))}${rv?sel('nc','عدد الأرباع',opt([1,2,3,4,5,6,7,8],fresh||!$('nc')?K.n:val('nc'),rubs)):sel('nq','إلى ربع',ro(s,0))}</div>`:w==='pg'?`<div class="two">${sel('np','من صفحة',opt(R(p,q),p,N))}${sel('nq','إلى صفحة',opt(R(p,q),p,N))}</div>`:''}
  ${T!=='new'?'':sel('ng','التقييم',opt([4,3,2,1],g,x=>GR[x]))}
  <p class="mut">${rv?has?'تُضاف إلى مراجعة هذا اليوم ولا تغيّر ترتيب الأيام التالية.':'اليوم التالي يكمل من حيث ينتهي هذا المقدار.':`العدّاد ${N(GOAL)} مرة ${w==='pg'?'لكل صفحة':w==='rb'?'لكل ربع':'للسورة'}`}</p><button class="pri">${rv?'التالي':'حفظ'}</button><button type="button" data-a="x" style="margin:0">إلغاء</button></form>`,K.id)}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
// تسجيل المراجعة المقررة وتحديد ما بعدها
function mark(k,gs){const o=S.rev[date]?.[k.id],{a,b,p,q,c}=o||due(k),x={a,b,p,q,c},g=avg(gs);if(!o||k.l===date){k.l=date;k.cur=g===1?x:null;if(g!==1)k.at=after(k,b);redoSet(k.id,date,x,gs,g===1)}(S.rev[date]??={})[k.id]={...x,g,gs:{...gs}}}
const later=()=>date===now()?'لم يُسمَّع بعد':'إلغاء';
function rateDue(v){const k=S.kids[v],o=S.rev[date]?.[k.id];rateBox({kid:k.id,title:'تقييم '+k.name,x:o||due(k),gs:o?known(o):{},done:gs=>mark(k,gs),later:o?'إغلاق':later(),extra:o?`<button data-a="unrev" data-v="${v}" style="color:var(--fix)">إلغاء التسجيل</button>`:`<button data-a="add" data-t="rev" data-v="${v}">اختر مقدارًا آخر</button>`})}
const addMore=(k,x,re)=>rateBox({kid:k.id,title:(re?'إعادة ':'مراجعة إضافية: ')+k.name,x,gs:{},later:re?later():'إلغاء',done:gs=>{redoSet(k.id,date,x,gs);S.more.push({a:x.a,b:x.b,p:x.p,q:x.q,c:x.c,id:uid(),kid:k.id,date,g:avg(gs),gs:{...gs},...(re?{re:true}:{})})}});
function saveForm(){const s=+$('ns').value,w=$('nw').value,g=val('ng',4);
  if(T==='rev'){let x;if(w==='all')x=make([s,1],[+$('nt').value,cntA(+$('nt').value)]);else{const i=rubOf(s,1)+ +$('np').value;x=make([s,inS(s)[+$('np').value][0]],endOf(Math.min(239,i+ +$('nc').value-1)))}
    if(S.rev[date]?.[K.id])return addMore(K,x);K.cur=x;save();render();return rateDue(S.kids.indexOf(K))}
  const b={kid:K.id,s,date,n:0,d:{},p:0,...(T==='fix'?{fx:true}:{g})},add=x=>S.mem.push({...b,d:{},id:uid(),...x});
  if(w==='pg')R(+$('np').value,+$('nq').value).forEach(p=>add({p}));else if(w==='rb')inS(s).slice(+$('np').value,+$('nq').value+1).forEach(r=>add({r}));else add({});
  // الحفظ من الناس صعودًا: إذا اكتملت السورة التي تسبق النطاق دخلت في المراجعة
  if(T==='new'){K.last=s;if(s===K.from-1&&(w==='all'||$('nq').selectedIndex===$('nq').options.length-1))K.from=s}
  save();shut();if(T==='fix'){C=S.mem[S.mem.length-1];cntBox()}}
let C=null;
function cntBox(){box(`<div style="text-align:center"><h2>${what(C)}</h2><button id="tap" data-a="tap" data-v="1" aria-label="أضف مرة"></button><p id="cl"></p></div><div class="two" style="margin-top:14px"><button data-a="tap" data-v="-1">إنقاص واحدة</button><button data-a="tap" data-v="10">زيادة ${N(10)}</button></div><button class="pri" data-a="x">تم</button><button data-a="del" data-v="${C.id}" style="color:var(--fix)">حذف التثبيت${C.fx?'':' والحفظ'}</button>`,C.kid);cntUp()}
function cntUp(){$('tap').textContent=N(C.n);$('tap').style.setProperty('--p',C.n/GOAL*100+'%');$('cl').textContent=C.n>=GOAL?'اكتمل التثبيت، بارك الله فيه':'اضغط الدائرة بعد كل تكرار، بقي '+N(GOAL-C.n)}
const act={
  day:v=>{date=plus(date,+v);render();scrollTo(0,0)},now:()=>{date=now();render()},view:v=>{if(v===view||!['day','sum'].includes(view))date=now();view=v;render();scrollTo(0,0)},who:v=>{who=+v;render()},x:shut,
  rev:v=>{if(date<=now())rateDue(v)},redo:v=>{const m=S.redo.find(x=>x.id===v);addMore(S.kids.find(k=>k.id===m.kid),m,true)},
  g:(v,g)=>{(+v?[+v]:parts(Q.x).map(p=>p.a[0])).forEach(s=>Q.gs[s]=g);rateUp()},gsave:()=>{Q.done(Q.gs);save();shut()},
  unrev:v=>{const k=S.kids[v];if(k.l===date){const{a,b,p,q,c}=S.rev[date][k.id];k.cur={a,b,p,q,c};k.l='';parts(k.cur).forEach(p=>S.redo=S.redo.filter(o=>o.date!==date||o.kid!==k.id||o.a[0]!==p.a[0]))}delete S.rev[date][k.id];save();shut()},
  more:v=>{const m=S.more.find(x=>x.id===v);rateBox({kid:m.kid,title:m.re?'إعادة':'مراجعة إضافية',x:m,gs:known(m),done:gs=>{redoSet(m.kid,m.date,m,gs);m.gs={...gs};m.g=avg(gs)},extra:`<button data-a="unmore" data-v="${v}" style="color:var(--fix)">حذف</button>`})},
  unmore:v=>{const m=S.more.find(x=>x.id===v);parts(m).forEach(p=>{redoOff(m.kid,p);if(m.re)S.redo.push({...p,id:uid(),kid:m.kid,date:plus(m.date,-1)})});S.more=S.more.filter(x=>x.id!==v);save();shut()},
  share:async()=>{const text=sumText();try{if(navigator.share)return await navigator.share({text});await navigator.clipboard.writeText(text);box('<h2>نُسخت الخلاصة</h2><p>الصقها في الرسالة.</p><button data-a="x">إغلاق</button>')}catch(e){if(e.name!=='AbortError')box(`<h2>انسخ الخلاصة</h2><textarea rows="12" readonly>${esc(text)}</textarea><button data-a="x">إغلاق</button>`)}},
  mrate:(v,g)=>{mem(v).g=g;save();shut()},
  add:(v,g,t)=>{K=S.kids[v];T=t;$('d').innerHTML='';form()},cnt:v=>{C=mem(v);cntBox()},tap:v=>{const n=Math.max(0,Math.min(GOAL,C.n+ +v)),t=now();let x=n-C.n;C.n=n;if(x>0)C.d[t]=(C.d[t]||0)+x;else for(const y of Object.keys(C.d).sort().reverse()){const m=Math.min(-x,C.d[y]);C.d[y]-=m;x+=m}try{navigator.vibrate?.(C.n===GOAL?200:12)}catch{}save();cntUp()},
  mem:v=>{const m=mem(v);box(`<h2>${what(m)}</h2><p class="mut">تقييم التسميع</p>${rates('mrate',m.id,m.g)}<button data-a="cnt" data-v="${m.id}">عدّاد التثبيت: ${N(m.n)} من ${N(GOAL)}</button><button data-a="del" data-v="${m.id}" style="color:var(--fix)">حذف</button><button data-a="x">إغلاق</button>`,m.kid)},
  del:v=>{S.mem=S.mem.filter(m=>m.id!==v);save();shut()},
  copy:async()=>{const t=JSON.stringify(S);try{await navigator.clipboard.writeText(t);box('<h2>نُسخت النسخة</h2><p>الصقها في الملاحظات أو أرسلها لنفسك.</p><button data-a="x">إغلاق</button>')}catch{box(`<h2>انسخ هذا النص</h2><textarea rows="8" readonly>${esc(t)}</textarea><button data-a="x">إغلاق</button>`)}},
  restore:()=>box(`<h2>استعادة نسخة</h2><p class="mut">الصق النص هنا. سيحل محل السجل الحالي.</p><textarea id="rt" rows="6" aria-label="نص النسخة"></textarea><p id="re" style="color:var(--fix)" role="alert"></p><button class="pri" data-a="load">استعادة</button><button data-a="x">إلغاء</button>`),
  load:()=>{try{const y=JSON.parse($('rt').value),I=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,ay=z=>I(z?.[0],1,114)&&I(z[1],1,cntA(z[0])),x=upgrade(y),day=d=>/^\d{4}-\d\d-\d\d$/.test(d),po=o=>ay(o.a)&&ay(o.b)&&I(o.p,1,604)&&I(o.q,1,604)&&(!o.c||I(o.c,1,240))&&(!o.gs||Object.values(o.gs).every(g=>GR[g])),
    ok=x.kids.length&&x.kids.every(k=>typeof k.name==='string'&&(k.color===undefined||I(k.color,0,5))&&/^k\d$/.test(k.id)&&I(k.from,1,114)&&I(k.to,k.from,114)&&I(k.n,1,8)&&ay(k.at)&&(!k.cur||po(k.cur)))&&Object.values(x.rev).every(r=>Object.values(r).every(o=>po(o)&&GR[o.g]))&&x.more.every(m=>po(m)&&GR[m.g]&&day(m.date)&&/^[a-z0-9-]+$/.test(m.id))&&x.redo.every(m=>po(m)&&day(m.date)&&/^[a-z0-9-]+$/.test(m.id))&&x.mem.every(m=>(m.fx||GR[m.g])&&day(m.date)&&Object.values(m.d).every(n=>I(n,0,GOAL))&&SURAHS[m.s-1]&&/^[a-z0-9-]+$/.test(m.id)&&I(m.n,0,GOAL)&&(!m.p||I(m.p,1,604))&&(!m.r||m.r.every(z=>I(z,1,286))));
    if(!ok)throw 0;S=x;save();view='day';shut();scrollTo(0,0)}catch{$('re').textContent='النص غير صحيح أو ناقص. انسخه كاملًا ثم أعد المحاولة.'}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a](b.dataset.v,+b.dataset.g,b.dataset.t)});
$('d').addEventListener('close',render);
document.addEventListener('change',e=>{const i=e.target.id;if(i==='ns'||i==='nw'){form(i);$(i).focus()}if(!$('nq')){}else if(i==='np'&&+$('nq').value<+$('np').value)$('nq').value=$('np').value;else if(i==='nq'&&+$('nq').value<+$('np').value)$('np').value=$('nq').value;
  if(e.target.name?.startsWith('col')){ // لا يتكرر اللون: يأخذ الآخر اللون السابق
    const me=e.target.closest('fieldset'),old=+me.className.slice(-1),v=+e.target.value;document.querySelectorAll('#f fieldset').forEach(f=>{if(f!==me&&+f.className.slice(-1)===v){f.className='kc c'+old;f.querySelector(`[value="${old}"][type=radio]`).checked=true}});me.className='kc c'+v;return}
  const m=/^([ab])(\d)$/.exec(i);if(m){const a=$('a'+m[2]),b=$('b'+m[2]);if(+a.value>+b.value)(m[1]==='a'?b:a).value=e.target.value}});
document.addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id==='nf')return saveForm();
  const ks=R(0,3).map(i=>({...S.kids[i],id:S.kids[i]?.id||'',name:$('n'+i).value.trim()||S.kids[i]?.name||'',from:+$('a'+i).value,to:+$('b'+i).value,n:+$('q'+i).value,color:+document.querySelector(`[name=col${i}]:checked`).value,at:S.kids[i]?.at||[+$('a'+i).value,1]})).filter(k=>k.name);
  if(!ks.length)return $('n0').focus();ks.forEach(k=>{if(k.at[0]<k.from||k.at[0]>k.to)k.at=[k.from,1];if(k.cur&&(k.cur.a[0]<k.from||k.cur.b[0]>k.to))k.cur=null;if(!k.id)k.id='k'+R(1,9).find(n=>!ks.some(x=>x.id==='k'+n))});S.kids=ks;save();navigator.storage?.persist?.().catch(()=>{});view='day';date=now();render();scrollTo(0,0)});
let seen=now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&seen!==now()){if(date===seen)date=now();seen=now();if(['day','sum'].includes(view)&&!$('d').open)render()}});
render();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
