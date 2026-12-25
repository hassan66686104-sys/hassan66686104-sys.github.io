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
const fixPos=(k,p)=>p>=AMMA?Math.max(AMMA,lo(k)):p;
function portion(k,pos){pos=fixPos(k,pos);const h=hi(k),e=pos>=AMMA?h:Math.min(pos+k.n-1,h,AMMA-1),a=start(k,pos),z=endOf(e),over=z[0]>k.to,b=over?[k.to,cntA(k.to)]:z;
  return{a,b,p:a[1]===1?SURAHS[a[0]-1][1]:RUBS[pos][2],q:over?SURAHS[k.to-1][2]:RUBS[e][3],c:e-pos+1,i:pos,next:e>=h?fixPos(k,lo(k)):e+1}}
const starts=k=>{const l=lo(k),h=hi(k);return[...(l<AMMA?R(l,Math.min(h,AMMA-1)):[]),...(h>=AMMA?[Math.max(AMMA,l)]:[])]};
const name=({a,b})=>{const w=a[1]===1&&b[1]===cntA(b[0]),x=SURAHS[a[0]-1][0],y=SURAHS[b[0]-1][0];return a[0]===b[0]?'سورة '+x+(w?'':'، الآيات '+N(a[1])+' إلى '+N(b[1])):w?'من '+x+' إلى '+y:'من '+at(a)+' إلى '+at(b)};
const rubs=n=>n===1?'ربع واحد':n===2?'ربعان':N(n)+(n<11?' أرباع':' ربعًا');
const ends=o=>R(o.a[0],o.b[0]).filter(s=>s<o.b[0]||o.b[1]===cntA(s));

// ---- البيانات ----
// النسخة الأولى كانت بالأجزاء: تُحوَّل إلى سور وأرباع دون فقد السجل
function upgrade(x){if(x.v===2)return x;const pos=u=>u===58?AMMA:u*4,all={from:1,to:114,n:4};
  return{v:2,mem:x.mem,kids:x.kids.map(k=>({...k,from:RUBS[(k.from-1)*8][0],to:endOf(k.to*8-1)[0],n:4,pos:pos(k.pos)})),rev:Object.fromEntries(Object.entries(x.rev).map(([d,o])=>[d,Object.fromEntries(Object.entries(o).map(([k,r])=>{const{next,...p}=portion(all,pos(r.u));return[k,{...p,g:r.g}]}))]))}}
let S={v:2,kids:[],rev:{},mem:[]};try{const x=JSON.parse(localStorage.getItem(KEY));if(x?.kids)S=upgrade(x)}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{box('<h2>لم يُحفظ</h2><p>مساحة المتصفح ممتلئة أو التخزين موقوف.</p><button data-a="x">إغلاق</button>')}};
let view='day',date=now(),who=0;

function unitFor(k,d){const o=S.rev[d]?.[k.id];if(o)return{x:o,g:o.g,done:true};const t=now();if(d<t)return{x:null};if(d===t)return{x:portion(k,k.pos)};
  let pos=k.pos;for(let y=t;y<d;y=plus(y,1))if(!off(y)&&!(y===t&&S.rev[t]?.[k.id]))pos=portion(k,pos).next;return{x:portion(k,pos),later:true}}
const what=m=>'سورة '+SURAHS[m.s-1][0]+(m.p?'، صفحة '+N(m.p):m.r?'، الآيات '+N(m.r[0])+' إلى '+N(m.r[1]):'');
const grade=g=>`<span class="g g${g}">${GR[g]}</span>`,rates=(a,v,g)=>`<div class="rate">${[4,3,2,1].map(x=>`<button data-a="${a}" data-v="${v}" data-g="${x}" aria-pressed="${x===g}">${GR[x]}</button>`).join('')}</div>`;
function dayView(){
  if(off(date))return'<div class="rest"><h2>إجازة</h2><p class="mut">يوم الثلاثاء راحة للجميع</p></div>';
  return S.kids.map((k,i)=>{const{x,g,done,later}=unitFor(k,date);
    const news=S.mem.filter(m=>m.kid===k.id&&m.date===date),open=date===now()?S.mem.filter(m=>m.kid===k.id&&m.n<GOAL):[];
    return`<section class="kid"><h2>${esc(k.name)}</h2>${x?`<button class="r ${done?'done':''}" data-a="rev" data-v="${i}" aria-pressed="${!!done}" ${later?'disabled':''}><span><b>المراجعة: ${name(x)}</b><span class="mut">${x.c?rubs(x.c)+'، ':''}صفحة ${N(x.p)} إلى ${N(x.q)}</span></span>${g?grade(g):'<i></i>'}</button>`:`<button class="r" data-a="rev" data-v="${i}"><span><b>لم تُسجَّل مراجعة</b><span class="mut">اضغط إن كان قد راجع ${name(portion(k,k.pos))}</span></span><i></i></button>`}
    ${news.map(m=>`<button class="r done" data-a="mem" data-v="${m.id}"><span><b>حفظ جديد: ${what(m)}</b></span>${grade(m.g)}</button>`).join('')}
    ${open.map(m=>`<button class="r" data-a="cnt" data-v="${m.id}"><span><b>تثبيت: ${what(m)}</b><span class="mut">بقي ${N(GOAL-m.n)}</span></span><span class="n">${N(m.n)} / ${N(GOAL)}</span></button>`).join('')}
    ${later?'':`<button class="add" data-a="new" data-v="${i}">أضف حفظًا جديدًا</button>`}</section>`}).join('')}
function suView(){const k=S.kids[who]||S.kids[0],c={},last={};for(const d of Object.keys(S.rev).sort()){const r=S.rev[d][k.id];if(r)ends(r).forEach(s=>{c[s]=(c[s]||0)+1;last[s]=r.g})}
  const l=R(1,114).filter(s=>c[s]).sort((a,b)=>c[b]-c[a]||a-b),mx=Math.max(1,...Object.values(c));
  return`<div class="chips">${S.kids.map((x,i)=>`<button data-a="who" data-v="${i}" aria-pressed="${x===k}">${esc(x.name)}</button>`).join('')}</div><p class="mut">كم مرة أتمّ مراجعة كل سورة، الأكثر أولًا، وآخر تقييم لها</p>${l.map(s=>`<div class="s"><b>${SURAHS[s-1][0]}</b><div><i style="width:${c[s]/mx*100}%"></i></div><span>${c[s]===1?'مرة':c[s]===2?'مرتان':N(c[s])+(c[s]<11?' مرات':' مرة')}<br>${grade(last[s])}</span></div>`).join('')||'<p style="padding-block:24px">ستظهر السور هنا بعد تسجيل أول مراجعة تكتمل بها سورة.</p>'}`}
const opt=(l,v,f)=>l.map(x=>`<option value="${x}" ${x==v?'selected':''}>${f(x)}</option>`).join('');
const so=(v,f=1)=>opt(R(f,114),v,x=>N(x)+'. '+SURAHS[x-1][0]);
function setView(){const first=!S.kids.length,ks=R(0,3).map(i=>S.kids[i]||{name:'',from:1,to:114,n:4,pos:0});
  return`<form id="f"><h2>${first?'أسماء الأبناء وما يراجعونه':'الإعدادات'}</h2>${ks.map((k,i)=>`<fieldset><label>الاسم<input id="n${i}" maxlength="24" autocomplete="off" value="${esc(k.name)}"></label><div class="two"><label>يراجع من سورة<select id="a${i}">${so(k.from)}</select></label><label>إلى سورة<select id="b${i}">${so(k.to)}</select></label></div><label>المقدار كل يوم<select id="q${i}">${opt([1,2,3,4,6,8],k.n,rubs)}</select></label><label>${first?'يبدأ من ربع':'مراجعته القادمة من ربع'}<select id="c${i}">${opt(starts(k),fixPos(k,k.pos),u=>at(start(k,u)))}</select></label></fieldset>`).join('')}<p class="mut">من النبأ إلى الناس تُراجع كاملة في يوم واحد.</p><button class="pri">حفظ</button></form>
  <div style="display:grid;gap:10px;margin-top:28px"><p class="mut">السجل محفوظ في هذا الهاتف وحده. انسخ نسخة احتياطية من وقت لآخر.</p>${first?'':'<button data-a="copy">نسخ نسخة احتياطية</button>'}<button data-a="restore">استعادة نسخة</button></div>`}
function render(){const t=now(),n=S.kids.length;if(!n)view='set';
  document.querySelector('nav').hidden=!n;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const day=view==='day';document.querySelectorAll('[data-a=day]').forEach(b=>b.style.visibility=day?'':'hidden');
  $('t').textContent=day?new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(D(date)):view==='su'?'السور':'ورد الأبناء';
  $('h').textContent=day?new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab',{day:'numeric',month:'long',year:'numeric'}).format(D(date)):'';$('today').hidden=!day||date===t;
  $('tip').hidden=n>0||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  $('m').innerHTML=day?dayView():view==='su'?suView():setView()}
const box=h=>{$('d').innerHTML=h;if(!$('d').open)$('d').showModal()},shut=()=>$('d').close(),mem=v=>S.mem.find(m=>m.id===v);
// أرباع السورة الواحدة: [أول آية، آخر آية]
const inS=s=>R(rubOf(s,1),rubOf(s,cntA(s))).map(i=>[RUBS[i][0]===s?RUBS[i][1]:1,endOf(i)[0]===s?endOf(i)[1]:cntA(s)]);
const ro=(s,v)=>inS(s).map(([a,b],i)=>`<option value="${i}" ${i===v?'selected':''}>${N(a)} إلى ${N(b)}</option>`).join('');
// تسميع مقدار غير المقرر: لا يغيّر ترتيب المراجعة
function otherBox(v){const k=S.kids[v],s=+($('os')?.value||k.from),w=$('ow')?.value||'all';box(`<form id="of" data-v="${v}" style="padding:0"><h2>مراجعة أخرى: ${esc(k.name)}</h2><label>السورة<select id="os">${so(s)}</select></label><label>المقدار<select id="ow"><option value="all">السورة كاملة</option><option value="rb" ${w==='rb'?'selected':''}>أرباع</option></select></label>${w==='rb'?`<div class="two"><label>من ربع<select id="np">${ro(s,0)}</select></label><label>إلى ربع<select id="nq">${ro(s,0)}</select></label></div>`:''}<label>التقييم<select id="ng">${opt([4,3,2,1],$('ng')?.value||4,g=>GR[g])}</select></label><p class="mut">تُسجَّل لهذا اليوم، ويبقى المقدار المقرر لليوم التالي.</p><button class="pri">حفظ</button><button type="button" data-a="x" style="margin:0">إلغاء</button></form>`)}
let K=null; // الابن في نموذج الحفظ الجديد
function newBox(){const s=+($('ns')?.value||(K.from>1?K.from-1:K.last||1)),[,p,q]=SURAHS[s-1],w=$('nw')?.value||'all';
  box(`<form id="nf" style="padding:0"><h2>حفظ جديد: ${esc(K.name)}</h2><label>السورة<select id="ns">${opt(R(1,114),s,x=>N(x)+'. '+SURAHS[x-1][0])}</select></label><label>المقدار<select id="nw"><option value="all">السورة كاملة</option><option value="rb" ${w==='rb'?'selected':''}>أرباع</option><option value="pg" ${w==='pg'?'selected':''}>صفحات</option></select></label>${w==='rb'?`<div class="two"><label>من ربع<select id="np">${ro(s,0)}</select></label><label>إلى ربع<select id="nq">${ro(s,0)}</select></label></div>`:''}${w==='pg'?`<div class="two"><label>من صفحة<select id="np">${opt(R(p,q),p,N)}</select></label><label>إلى صفحة<select id="nq">${opt(R(p,q),p,N)}</select></label></div>`:''}<label>تقييم التسميع<select id="ng">${opt([4,3,2,1],$('ng')?.value||4,g=>GR[g])}</select></label><p class="mut">بعد الحفظ يظهر عدّاد التثبيت: ${N(GOAL)} مرة ${w==='pg'?'لكل صفحة':w==='rb'?'لكل ربع':'للسورة'}</p><button class="pri">حفظ</button><button type="button" data-a="x" style="margin:0">إلغاء</button></form>`)}
let C=null;
function cntBox(){box(`<div style="text-align:center"><h2>${what(C)}</h2><button id="tap" data-a="tap" data-v="1" aria-label="أضف مرة"></button><p id="cl"></p></div><div class="two" style="margin-top:14px"><button data-a="tap" data-v="-1">إنقاص واحدة</button><button data-a="tap" data-v="10">زيادة ${N(10)}</button></div><button class="pri" data-a="x">تم</button>`);cntUp()}
function cntUp(){$('tap').textContent=N(C.n);$('tap').style.setProperty('--p',C.n/GOAL*100+'%');$('cl').textContent=C.n>=GOAL?'اكتمل التثبيت، بارك الله فيه':'اضغط الدائرة بعد كل تكرار، بقي '+N(GOAL-C.n)}
const act={
  day:v=>{date=plus(date,+v);render();scrollTo(0,0)},now:()=>{date=now();render()},view:v=>{view=v;if(v==='day')date=now();render();scrollTo(0,0)},who:v=>{who=+v;render()},x:shut,
  rev:v=>{const k=S.kids[v];if(date>now())return;const r=S.rev[date]?.[k.id],x=r||portion(k,k.pos);box(`<h2>كيف كانت مراجعة ${esc(k.name)}؟</h2><p class="mut">${name(x)}</p>${rates('rate',v,r?.g)}<p class="mut" style="margin-top:12px">عند اختيار «يُعاد» يبقى المقدار نفسه لليوم التالي.</p>${r?'':`<button data-a="other" data-v="${v}">راجع سورة أو أرباعًا أخرى</button>`}${r?`<button data-a="unrev" data-v="${v}" style="color:var(--fix)">إلغاء التسجيل</button>`:''}<button data-a="x">إغلاق</button>`)},
  rate:(v,g)=>{const k=S.kids[v],o=S.rev[date]?.[k.id];if(o){o.g=g;if(!o.x&&k.l===date)k.pos=g===1?o.i:portion(k,o.i).next}else{const{next,...p}=portion(k,k.pos);k.pos=g===1?p.i:next;k.l=date;(S.rev[date]??={})[k.id]={...p,g}}save();shut()},
  other:v=>{$('d').innerHTML='';otherBox(v)},
  unrev:v=>{const k=S.kids[v],o=S.rev[date][k.id];if(!o.x&&k.l===date){k.pos=o.i;k.l=''}delete S.rev[date][k.id];save();shut()},
  mrate:(v,g)=>{mem(v).g=g;save();shut()},
  new:v=>{K=S.kids[v];$('d').innerHTML='';newBox()},cnt:v=>{C=mem(v);cntBox()},tap:v=>{C.n=Math.max(0,Math.min(GOAL,C.n+ +v));try{navigator.vibrate?.(C.n===GOAL?200:12)}catch{}save();cntUp()},
  mem:v=>{const m=mem(v);box(`<h2>${what(m)}</h2><p class="mut">تقييم التسميع</p>${rates('mrate',m.id,m.g)}<button data-a="cnt" data-v="${m.id}">عدّاد التثبيت: ${N(m.n)} من ${N(GOAL)}</button><button data-a="del" data-v="${m.id}" style="color:var(--fix)">حذف هذا الحفظ</button><button data-a="x">إغلاق</button>`)},
  del:v=>{S.mem=S.mem.filter(m=>m.id!==v);save();shut()},
  copy:async()=>{const t=JSON.stringify(S);try{await navigator.clipboard.writeText(t);box('<h2>نُسخت النسخة</h2><p>الصقها في الملاحظات أو أرسلها لنفسك.</p><button data-a="x">إغلاق</button>')}catch{box(`<h2>انسخ هذا النص</h2><textarea rows="8" readonly>${esc(t)}</textarea><button data-a="x">إغلاق</button>`)}},
  restore:()=>box(`<h2>استعادة نسخة</h2><p class="mut">الصق النص هنا. سيحل محل السجل الحالي.</p><textarea id="rt" rows="6" aria-label="نص النسخة"></textarea><p id="re" style="color:var(--fix)" role="alert"></p><button class="pri" data-a="load">استعادة</button><button data-a="x">إلغاء</button>`),
  load:()=>{try{const y=JSON.parse($('rt').value),I=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b,ay=z=>I(z?.[0],1,114)&&I(z[1],1,cntA(z[0])),x=upgrade(y),
    ok=x.kids.length&&x.kids.every(k=>typeof k.name==='string'&&/^k\d$/.test(k.id)&&I(k.from,1,114)&&I(k.to,k.from,114)&&I(k.n,1,8)&&I(k.pos,lo(k),hi(k)))&&Object.values(x.rev).every(r=>Object.values(r).every(o=>ay(o.a)&&ay(o.b)&&GR[o.g]&&I(o.p,1,604)&&I(o.q,1,604)))&&x.mem.every(m=>GR[m.g]&&SURAHS[m.s-1]&&/^[a-z0-9-]+$/.test(m.id)&&I(m.n,0,GOAL)&&(!m.p||I(m.p,1,604))&&(!m.r||m.r.every(z=>I(z,1,286))));
    if(!ok)throw 0;S={v:2,kids:x.kids,rev:x.rev,mem:x.mem};save();view='day';shut()}catch{$('re').textContent='النص غير صحيح أو ناقص. انسخه كاملًا ثم أعد المحاولة.'}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a](b.dataset.v,+b.dataset.g)});
$('d').addEventListener('close',render);
document.addEventListener('change',e=>{const i=e.target.id;if(i==='ns'||i==='nw'){newBox();$(i).focus()}if(i==='os'||i==='ow'){otherBox(+$('of').dataset.v);$(i).focus()}
  if(i==='np'&&+$('nq').value<+$('np').value)$('nq').value=$('np').value;if(i==='nq'&&+$('nq').value<+$('np').value)$('np').value=$('nq').value;
  const m=/^([ab])(\d)$/.exec(i);if(m){const a=$('a'+m[2]),b=$('b'+m[2]),c=$('c'+m[2]);if(+a.value>+b.value)(m[1]==='a'?b:a).value=e.target.value;const k={from:+a.value,to:+b.value,n:4},l=starts(k),v=+c.value;c.innerHTML=opt(l,l.includes(v)?v:l[0],u=>at(start(k,u)))}});
document.addEventListener('submit',e=>{e.preventDefault();
  if(e.target.id==='of'){const k=S.kids[e.target.dataset.v],s=+$('os').value,l=inS(s),[i,j]=$('ow').value==='rb'?[+$('np').value,+$('nq').value]:[0,l.length-1],a=[s,l[i][0]],b=[s,l[j][1]],f=rubOf(s,1);
    (S.rev[date]??={})[k.id]={a,b,p:a[1]===1?SURAHS[s-1][1]:RUBS[f+i][2],q:b[1]===cntA(s)?SURAHS[s-1][2]:RUBS[f+j][3],c:$('ow').value==='rb'?j-i+1:0,x:true,g:+$('ng').value};save();shut();return}
  if(e.target.id==='nf'){const s=+$('ns').value,b={kid:K.id,s,date,n:0,g:+$('ng').value},id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    if($('nw').value==='pg')R(+$('np').value,+$('nq').value).forEach(p=>S.mem.push({...b,id:id(),p}));else if($('nw').value==='rb')inS(s).slice(+$('np').value,+$('nq').value+1).forEach(r=>S.mem.push({...b,id:id(),p:0,r}));else S.mem.push({...b,id:id(),p:0});K.last=s;
    // الحفظ من الناس صعودًا: إذا اكتملت السورة التي تسبق النطاق دخلت في المراجعة
    if(s===K.from-1&&($('nw').value==='all'||+$('nq').selectedIndex===$('nq').options.length-1))K.from=s;save();shut();return}
  const ks=R(0,3).map(i=>({...S.kids[i],id:S.kids[i]?.id||'',name:$('n'+i).value.trim()||S.kids[i]?.name||'',from:+$('a'+i).value,to:+$('b'+i).value,n:+$('q'+i).value,pos:+$('c'+i).value})).filter(k=>k.name);
  if(!ks.length)return $('n0').focus();ks.forEach(k=>{const o=S.kids.find(x=>x.id===k.id);if(o&&o.pos!==k.pos)k.l='';if(!k.id)k.id='k'+R(1,9).find(n=>!ks.some(x=>x.id==='k'+n))});S.kids=ks;save();navigator.storage?.persist?.().catch(()=>{});view='day';date=now();render();scrollTo(0,0)});
let seen=now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&seen!==now()){if(date===seen)date=now();seen=now();if(view==='day'&&!$('d').open)render()}});
render();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
