'use strict';
// ورد الأبناء: البيانات تُحفظ في هذا الهاتف فقط (localStorage)، ولا تُرسل إلى أي مكان.
const KEY='quran-abnaa-v1',GOAL=70,REST=2; // REST: الثلاثاء إجازة للجميع
const GR={4:'ممتاز',3:'جيد جدًا',2:'جيد',1:'يُعاد'};
const $=i=>document.getElementById(i),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const N=x=>Number(x).toLocaleString('ar-EG',{useGrouping:false}),R=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)},now=()=>iso(new Date()),plus=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)},off=s=>D(s).getDay()===REST;

// ---- وحدات المراجعة: ٥٨ نصف جزء (الأجزاء ١–٢٩) ثم جزء عمّ كاملًا ----
const before=([s,a])=>a>1?[s,a-1]:[s-1,SURAHS[s-2][3]];
const UNITS=R(0,58).map(i=>i===58?{name:'جزء عمّ كاملًا',a:HIZB[58],b:[114,6],p:582,q:604}:{name:(i%2?'النصف الثاني':'النصف الأول')+' من الجزء '+N((i>>1)+1),a:HIZB[i],b:before(HIZB[i+1]),p:HPAGE[i],q:HEND[i]});
const lo=k=>(k.from-1)*2,hi=k=>k.to===30?58:k.to*2-1,step=(k,u,n)=>{const l=lo(k),c=hi(k)-l+1;return l+(((u-l+n)%c)+c)%c};
const at=([s,a])=>SURAHS[s-1][0]+' '+N(a);
const ends=u=>R(UNITS[u].a[0],UNITS[u].b[0]).filter(s=>s<UNITS[u].b[0]||UNITS[u].b[1]===SURAHS[s-1][3]);

// ---- البيانات ----
let S={kids:[],rev:{},mem:[]};try{const x=JSON.parse(localStorage.getItem(KEY));if(x?.kids)S=x}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{box('<h2>لم يُحفظ</h2><p>مساحة المتصفح ممتلئة أو التخزين موقوف.</p><button data-a="x">إغلاق</button>')}};
let view='day',date=now(),who=0;

const range=k=>(k.from===k.to?'الجزء '+N(k.from):'من جزء '+N(k.from)+' إلى '+N(k.to));
function unitFor(k,d){const r=S.rev[d]?.[k.id];if(r)return{u:r.u,g:r.g,done:true};const t=now();if(d<=t)return{u:d<t?null:k.pos,done:false};
  let n=0;for(let x=t;x<d;x=plus(x,1))if(!off(x)&&!(x===t&&S.rev[t]?.[k.id]))n++;return{u:step(k,k.pos,n),done:false,later:true}}
const what=m=>'سورة '+SURAHS[m.s-1][0]+(m.p?'، صفحة '+N(m.p):'');
const grade=g=>`<span class="g g${g}">${GR[g]}</span>`,rates=(a,v,g)=>`<div class="rate">${[4,3,2,1].map(x=>`<button data-a="${a}" data-v="${v}" data-g="${x}" aria-pressed="${x===g}">${GR[x]}</button>`).join('')}</div>`;
function dayView(){
  if(off(date))return'<div class="rest"><h2>إجازة</h2><p class="mut">يوم الثلاثاء راحة للجميع</p></div>';
  return S.kids.map((k,i)=>{const{u,g,done,later}=unitFor(k,date),x=u===null?null:UNITS[u];
    const news=S.mem.filter(m=>m.kid===k.id&&m.date===date),open=date===now()?S.mem.filter(m=>m.kid===k.id&&m.n<GOAL):[];
    return`<section class="kid"><h2>${esc(k.name)}</h2>${x?`<button class="r ${done?'done':''}" data-a="rev" data-v="${i}" aria-pressed="${done}" ${later?'disabled':''}><span><b>المراجعة: ${x.name}</b><span class="mut">من ${at(x.a)} إلى ${at(x.b)}<br>صفحة ${N(x.p)} إلى ${N(x.q)}</span></span>${g?grade(g):'<i></i>'}</button>`:`<button class="r" data-a="rev" data-v="${i}"><span><b>لم تُسجَّل مراجعة</b><span class="mut">اضغط إن كان قد راجع ${UNITS[k.pos].name}</span></span><i></i></button>`}
    ${news.map(m=>`<button class="r done" data-a="mem" data-v="${m.id}"><span><b>حفظ جديد: ${what(m)}</b></span>${grade(m.g)}</button>`).join('')}
    ${open.map(m=>`<button class="r" data-a="cnt" data-v="${m.id}"><span><b>تثبيت: ${what(m)}</b><span class="mut">بقي ${N(GOAL-m.n)}</span></span><span class="n">${N(m.n)} / ${N(GOAL)}</span></button>`).join('')}
    ${later?'':`<button class="add" data-a="new" data-v="${i}">أضف حفظًا جديدًا</button>`}</section>`}).join('')}
function suView(){const k=S.kids[who]||S.kids[0],c={},last={};for(const d of Object.keys(S.rev).sort()){const r=S.rev[d][k.id];if(r)ends(r.u).forEach(s=>{c[s]=(c[s]||0)+1;last[s]=r.g})}
  const l=R(1,114).filter(s=>c[s]).sort((a,b)=>c[b]-c[a]||a-b),mx=Math.max(1,...Object.values(c));
  return`<div class="chips">${S.kids.map((x,i)=>`<button data-a="who" data-v="${i}" aria-pressed="${x===k}">${esc(x.name)}</button>`).join('')}</div><p class="mut">كم مرة أتمّ مراجعة كل سورة، الأكثر أولًا، وآخر تقييم لها</p>${l.map(s=>`<div class="s"><b>${SURAHS[s-1][0]}</b><div><i style="width:${c[s]/mx*100}%"></i></div><span>${c[s]===1?'مرة':c[s]===2?'مرتان':N(c[s])+(c[s]<11?' مرات':' مرة')}<br>${grade(last[s])}</span></div>`).join('')||'<p style="padding-block:24px">ستظهر السور هنا بعد تسجيل أول مراجعة تكتمل بها سورة.</p>'}`}
const opt=(l,v,f)=>l.map(x=>`<option value="${x}" ${x==v?'selected':''}>${f(x)}</option>`).join('');
function setView(){const first=!S.kids.length,ks=R(0,3).map(i=>S.kids[i]||{name:'',from:1,to:30,pos:0});
  return`<form id="f"><h2>${first?'أسماء الأبناء وما يراجعونه':'الإعدادات'}</h2>${ks.map((k,i)=>`<fieldset><label>الاسم<input id="n${i}" maxlength="24" autocomplete="off" value="${esc(k.name)}"></label><div class="two"><label>يراجع من جزء<select id="a${i}">${opt(R(1,30),k.from,N)}</select></label><label>إلى جزء<select id="b${i}">${opt(R(1,30),k.to,N)}</select></label></div><label>${first?'يبدأ من':'مراجعته القادمة'}<select id="c${i}">${opt(R(lo(k),hi(k)),k.pos,u=>UNITS[u].name)}</select></label></fieldset>`).join('')}<button class="pri">حفظ</button></form>
  <div style="display:grid;gap:10px;margin-top:28px"><p class="mut">السجل محفوظ في هذا الهاتف وحده. انسخ نسخة احتياطية من وقت لآخر.</p>${first?'':'<button data-a="copy">نسخ نسخة احتياطية</button>'}<button data-a="restore">استعادة نسخة</button></div>`}
function render(){const t=now(),n=S.kids.length;if(!n)view='set';
  document.querySelector('nav').hidden=!n;document.querySelectorAll('nav button').forEach(b=>b.dataset.v===view?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const day=view==='day';document.querySelectorAll('[data-a=day]').forEach(b=>b.style.visibility=day?'':'hidden');
  $('t').textContent=day?new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(D(date)):view==='su'?'السور':'ورد الأبناء';
  $('h').textContent=day?new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-arab',{day:'numeric',month:'long',year:'numeric'}).format(D(date)):'';$('today').hidden=!day||date===t;
  $('tip').hidden=n>0||matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  $('m').innerHTML=day?dayView():view==='su'?suView():setView()}
const box=h=>{$('d').innerHTML=h;if(!$('d').open)$('d').showModal()},shut=()=>$('d').close(),mem=v=>S.mem.find(m=>m.id===v);
let K=null; // الابن في نموذج الحفظ الجديد
function newBox(){const s=+($('ns')?.value||K.last||78),[,p,q]=SURAHS[s-1],w=$('nw')?.value||'all';
  box(`<form id="nf" style="padding:0"><h2>حفظ جديد: ${esc(K.name)}</h2><label>السورة<select id="ns">${opt(R(1,114),s,x=>N(x)+'. '+SURAHS[x-1][0])}</select></label><label>المقدار<select id="nw"><option value="all">السورة كاملة</option><option value="pg" ${w==='pg'?'selected':''}>صفحات محددة</option></select></label>${w==='pg'?`<div class="two"><label>من صفحة<select id="np">${opt(R(p,q),p,N)}</select></label><label>إلى صفحة<select id="nq">${opt(R(p,q),p,N)}</select></label></div>`:''}<label>تقييم التسميع<select id="ng">${opt([4,3,2,1],$('ng')?.value||4,g=>GR[g])}</select></label><p class="mut">بعد الحفظ يظهر عدّاد التثبيت: ${N(GOAL)} مرة ${w==='pg'?'لكل صفحة':'للسورة'}</p><button class="pri">حفظ</button><button type="button" data-a="x" style="margin:0">إلغاء</button></form>`)}
let C=null;
function cntBox(){box(`<div style="text-align:center"><h2>${what(C)}</h2><button id="tap" data-a="tap" data-v="1" aria-label="أضف مرة"></button><p id="cl"></p></div><div class="two" style="margin-top:14px"><button data-a="tap" data-v="-1">إنقاص واحدة</button><button data-a="tap" data-v="10">زيادة ${N(10)}</button></div><button class="pri" data-a="x">تم</button>`);cntUp()}
function cntUp(){$('tap').textContent=N(C.n);$('tap').style.setProperty('--p',C.n/GOAL*100+'%');$('cl').textContent=C.n>=GOAL?'اكتمل التثبيت، بارك الله فيه':'اضغط الدائرة بعد كل تكرار، بقي '+N(GOAL-C.n)}
const act={
  day:v=>{date=plus(date,+v);render();scrollTo(0,0)},now:()=>{date=now();render()},view:v=>{view=v;if(v==='day')date=now();render();scrollTo(0,0)},who:v=>{who=+v;render()},x:shut,
  rev:v=>{const k=S.kids[v];if(date>now())return;const r=S.rev[date]?.[k.id],x=UNITS[r?r.u:k.pos];box(`<h2>كيف كانت مراجعة ${esc(k.name)}؟</h2><p class="mut">${x.name}</p>${rates('rate',v,r?.g)}<p class="mut" style="margin-top:12px">عند اختيار «يُعاد» يبقى المقدار نفسه لليوم التالي.</p>${r?`<button data-a="unrev" data-v="${v}" style="color:var(--fix)">إلغاء التسجيل</button>`:''}<button data-a="x">إغلاق</button>`)},
  rate:(v,g)=>{const k=S.kids[v],o=S.rev[date]?.[k.id],u=o?o.u:k.pos;if(!o||k.l===date)k.pos=g===1?u:step(k,u,1);if(!o)k.l=date;(S.rev[date]??={})[k.id]={u,g};save();shut()},
  unrev:v=>{const k=S.kids[v],o=S.rev[date][k.id];if(k.l===date){k.pos=o.u;k.l=''}delete S.rev[date][k.id];save();shut()},
  mrate:(v,g)=>{mem(v).g=g;save();shut()},
  new:v=>{K=S.kids[v];$('d').innerHTML='';newBox()},cnt:v=>{C=mem(v);cntBox()},tap:v=>{C.n=Math.max(0,Math.min(GOAL,C.n+ +v));try{navigator.vibrate?.(C.n===GOAL?200:12)}catch{}save();cntUp()},
  mem:v=>{const m=mem(v);box(`<h2>${what(m)}</h2><p class="mut">تقييم التسميع</p>${rates('mrate',m.id,m.g)}<button data-a="cnt" data-v="${m.id}">عدّاد التثبيت: ${N(m.n)} من ${N(GOAL)}</button><button data-a="del" data-v="${m.id}" style="color:var(--fix)">حذف هذا الحفظ</button><button data-a="x">إغلاق</button>`)},
  del:v=>{S.mem=S.mem.filter(m=>m.id!==v);save();shut()},
  copy:async()=>{const t=JSON.stringify(S);try{await navigator.clipboard.writeText(t);box('<h2>نُسخت النسخة</h2><p>الصقها في الملاحظات أو أرسلها لنفسك.</p><button data-a="x">إغلاق</button>')}catch{box(`<h2>انسخ هذا النص</h2><textarea rows="8" readonly>${esc(t)}</textarea><button data-a="x">إغلاق</button>`)}},
  restore:()=>box(`<h2>استعادة نسخة</h2><p class="mut">الصق النص هنا. سيحل محل السجل الحالي.</p><textarea id="rt" rows="6" aria-label="نص النسخة"></textarea><p id="re" style="color:var(--fix)" role="alert"></p><button class="pri" data-a="load">استعادة</button><button data-a="x">إلغاء</button>`),
  load:()=>{try{const x=JSON.parse($('rt').value),j=n=>Number.isInteger(n)&&n>=1&&n<=30,ok=x.kids.length&&x.kids.every(k=>typeof k.name==='string'&&/^k\d$/.test(k.id)&&j(k.from)&&j(k.to)&&k.from<=k.to&&k.pos>=lo(k)&&k.pos<=hi(k)&&Number.isInteger(k.pos))&&Object.values(x.rev).every(r=>Object.values(r).every(u=>UNITS[u.u]&&GR[u.g]))&&x.mem.every(m=>GR[m.g]&&SURAHS[m.s-1]&&/^[a-z0-9-]+$/.test(m.id)&&Number.isInteger(m.n)&&(!m.p||Number.isInteger(m.p)));if(!ok)throw 0;S={kids:x.kids,rev:x.rev,mem:x.mem};save();view='day';shut()}catch{$('re').textContent='النص غير صحيح أو ناقص. انسخه كاملًا ثم أعد المحاولة.'}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)act[b.dataset.a](b.dataset.v,+b.dataset.g)});
$('d').addEventListener('close',render);
document.addEventListener('change',e=>{const i=e.target.id;if(i==='ns'||i==='nw'){newBox();$(i).focus()}
  if(i==='np'&&+$('nq').value<+$('np').value)$('nq').value=$('np').value;if(i==='nq'&&+$('nq').value<+$('np').value)$('np').value=$('nq').value;
  const m=/^([ab])(\d)$/.exec(i);if(m){const a=$('a'+m[2]),b=$('b'+m[2]),c=$('c'+m[2]);if(+a.value>+b.value)(m[1]==='a'?b:a).value=e.target.value;const k={from:+a.value,to:+b.value},v=+c.value;c.innerHTML=opt(R(lo(k),hi(k)),v>=lo(k)&&v<=hi(k)?v:lo(k),u=>UNITS[u].name)}});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='nf'){const s=+$('ns').value,b={kid:K.id,s,date,n:0,g:+$('ng').value},id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    if($('nw').value==='pg')R(+$('np').value,+$('nq').value).forEach(p=>S.mem.push({...b,id:id(),p}));else S.mem.push({...b,id:id(),p:0});K.last=s;save();shut();return}
  const ks=R(0,3).map(i=>({...S.kids[i],id:S.kids[i]?.id||'',name:$('n'+i).value.trim()||S.kids[i]?.name||'',from:+$('a'+i).value,to:+$('b'+i).value,pos:+$('c'+i).value})).filter(k=>k.name);
  if(!ks.length)return $('n0').focus();ks.forEach(k=>{const o=S.kids.find(x=>x.id===k.id);if(o&&o.pos!==k.pos)k.l='';if(!k.id)k.id='k'+R(1,9).find(n=>!ks.some(x=>x.id==='k'+n))});S.kids=ks;save();navigator.storage?.persist?.().catch(()=>{});view='day';date=now();render();scrollTo(0,0)});
let seen=now();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&seen!==now()){if(date===seen)date=now();seen=now();if(view==='day'&&!$('d').open)render()}});
render();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
