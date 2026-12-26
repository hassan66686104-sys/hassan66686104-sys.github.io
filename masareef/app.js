'use strict';
// كل البيانات في متصفح هذا الجهاز فقط (localStorage)، ولا تُرسل إلى أي مكان.
const KEY='masareef-v1',$=q=>document.querySelector(q);
const MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const p2=n=>String(n).padStart(2,'0'),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const id=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=()=>{const d=new Date;return`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const cur=()=>today().slice(0,7);
const idx=m=>+m.slice(0,4)*12+ +m.slice(5)-1,fromIdx=i=>`${Math.floor(i/12)}-${p2(i%12+1)}`,step=(m,n)=>fromIdx(idx(m)+n);
const mName=m=>MN[+m.slice(5)-1]+' '+m.slice(0,4),mShort=m=>MN[+m.slice(5)-1],dName=d=>+d.slice(8)+' '+MN[+d.slice(5,7)-1];
const lastDay=m=>new Date(+m.slice(0,4),+m.slice(5),0).getDate();
const r2=n=>Math.round(n*100)/100,fmt=n=>r2(n).toLocaleString('en-US',{maximumFractionDigits:2});
const cash=n=>`<bdi>${fmt(n)}</bdi> ريال`;
const num=s=>{s=String(s).replace(/[٠-٩]/g,c=>c.charCodeAt()-1632).replace(/[۰-۹]/g,c=>c.charCodeAt()-1776).replace(/٫/g,'.').replace(/[,،٬\s]/g,'');return/^\d+(\.\d+)?$|^\.\d+$/.test(s)?r2(+s):NaN};
const sum=(l,f)=>r2(l.reduce((t,x)=>t+f(x),0));
const cnt=(n,one,two,few,many)=>n===1?one:n===2?two:n%100>=3&&n%100<=10?n+' '+few:n+' '+many;
const nMonths=n=>cnt(n,'شهر واحد','شهرين','أشهر','شهرًا');

/* ---------- الحالة ---------- */
const good=s=>{try{return!!s&&typeof s.m==='object'&&s.m!==null&&Object.entries(s.m).every(([k,x])=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&Number.isFinite(x.salary)&&x.bills.every(b=>typeof b.id==='string'&&typeof b.name==='string'&&Number.isFinite(b.a))&&x.dep.every(d=>typeof d.id==='string'&&Number.isFinite(d.a)))&&(!s.goal||(Number.isFinite(s.goal.target)&&Number.isFinite(s.goal.start)&&/^\d{4}-\d\d-\d\d$/.test(s.goal.date)&&/^\d{4}-\d\d$/.test(s.goal.from)&&typeof s.goal.done==='object'))}catch{return false}};
let S={m:{},goal:null};
try{const raw=localStorage.getItem(KEY);if(raw){let o=null;try{o=JSON.parse(raw)}catch{}if(good(o))S=o;else localStorage.setItem(KEY+'-damaged',raw)}}catch{}
let view=cur(),seen=cur();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch{setTimeout(()=>note('لم يُحفظ','المتصفح يمنع التخزين أو مساحته ممتلئة. افتح الموقع خارج وضع التصفح الخاص.'));return false}}
const keys=()=>Object.keys(S.m).sort();
// الشهر الذي لم يُعدَّل بعد يأخذ راتب آخر شهر قبله والتزاماته المتكررة غير مسددة
function get(m){if(S.m[m])return S.m[m];const k=keys().filter(x=>x<m).pop();
  return k?{salary:S.m[k].salary,bills:S.m[k].bills.filter(b=>!b.once).map(b=>({id:b.id,name:b.name,a:b.a,once:false,paid:null})),dep:[]}:{salary:0,bills:[],dep:[]}}
const own=m=>S.m[m]||(S.m[m]=get(m));
const later=m=>keys().filter(k=>k>m).map(k=>S.m[k]);

/* ---------- الهدف ---------- */
// آخر قسط هو آخر شهر ينتهي في موعد الهدف أو قبله
function lastOf(date,from){const m=date.slice(0,7),l=+date.slice(8)>=lastDay(m)?m:step(m,-1);return l<from?from:l}
const depIn=(m,g=S.goal)=>sum((S.m[m]?.dep||[]).filter(d=>!g||d.g===g.id),d=>d.a);
const savedBefore=(m,g=S.goal)=>r2(g.start+sum(keys().filter(k=>k<m),k=>depIn(k,g)));
const total=(g=S.goal)=>r2(g.start+sum(keys(),k=>depIn(k,g)));
const inGoal=(m,g=S.goal)=>!!g&&m>=g.from&&m<=lastOf(g.date,g.from);
function need(m,g=S.goal){if(!inGoal(m,g))return 0;if(g.done[m]!=null)return g.done[m];
  // الشهر القادم يُحسب على أن مطلوب هذا الشهر سيكتمل
  const c=cur(),left=r2(g.target-savedBefore(m,g)-(m>c&&inGoal(c,g)?Math.max(0,need(c,g)-depIn(c,g)):0));return left<=0?0:Math.min(left,Math.ceil(left/(idx(lastOf(g.date,g.from))-idx(m)+1)))}
// يثبّت المطلوب للأشهر المنتهية بالترتيب، ويقف عند أول شهر ناقص لم يُجب عنه
function settle(){const g=S.goal;if(!g)return null;let ch=false,ask=null;
  for(let m=g.from;m<cur()&&inGoal(m);m=step(m,1)){if(g.done[m]!=null)continue;const n=need(m);if(depIn(m)>=n){g.done[m]=n;ch=true}else{ask=m;break}}
  if(ch)save();return ask}

/* ---------- العرض ---------- */
const chev=d=>`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const tick='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7"/></svg>';
const firstM=()=>{const l=[...keys(),cur()];if(S.goal)l.push(S.goal.from);return l.sort()[0]};
function render(){
  if(seen!==cur()){if(view===seen)view=cur();seen=cur()}
  const ask=settle(),M=get(view),past=view<cur(),bills=sum(M.bills,b=>b.a),paid=sum(M.bills.filter(b=>b.paid),b=>b.a),open=r2(bills-paid);
  const dep=sum(M.dep,d=>d.a),gd=depIn(view),nd=need(view),res=past?dep:r2(dep+Math.max(0,nd-gd)),rem=r2(M.salary-bills-res),now=r2(M.salary-paid-dep);
  const base=Math.max(M.salary,bills+res)||1,pc=x=>(x/base*100).toFixed(2)+'%';
  $('#top').innerHTML=`<div class="mo"><button data-a="go" data-v="${step(view,-1)}" aria-label="الشهر السابق" ${view<=firstM()?'disabled':''}>${chev('M9 5l7 7-7 7')}</button><h1>${mName(view)}</h1><button data-a="go" data-v="${step(view,1)}" aria-label="الشهر التالي" ${view>cur()?'disabled':''}>${chev('M15 5l-7 7 7 7')}</button></div>
  ${M.salary?`<div class="rem"><p>${rem<0?'زائد على الراتب':'المتبقي لك'}</p><strong><bdi>${fmt(Math.abs(rem))}</bdi><small>ريال</small></strong></div>
  <div class="bar" aria-hidden="true"><i class="k1" style="width:${pc(paid)}"></i><i class="k2" style="width:${pc(open)}"></i><i class="k3" style="width:${pc(res)}"></i></div>
  <button id="sal" data-a="salary"><span>الراتب</span><u>تعديل</u><b>${fmt(M.salary)}</b></button>
  <dl class="lg"><div><i class="k1"></i><dt>التزامات مسددة</dt><dd>${fmt(paid)}</dd></div><div><i class="k2"></i><dt>التزامات لم تُسدد</dt><dd>${fmt(open)}</dd></div><div><i class="k3"></i><dt>${past||dep>=res?'التحويش':dep?`التحويش (تم منه ${fmt(dep)})`:'التحويش المطلوب'}</dt><dd>${fmt(res)}</dd></div>
  ${!past&&now!==rem?`<div><i></i><dt>معك الآن قبل سداد الباقي</dt><dd dir="ltr">${fmt(now)}</dd></div>`:''}</dl>`:`<div class="rem"><p style="margin-bottom:12px">ابدأ براتبك، ثم أضف التزاماتك.</p><button id="sal" class="empty" data-a="salary">اكتب راتبك الشهري</button></div>`}`;
  $('#main').innerHTML=askBox(ask)+oldBills()+billsBox(M)+saveBox(M,gd,nd,past)+
  `<div class="foot"><p class="mut">بياناتك محفوظة في هذا الجهاز فقط، ولا يراها أحد غيرك.</p><div class="two"><button data-a="export">نسخة احتياطية</button><button data-a="import">استعادة نسخة</button></div></div>`}
function askBox(m){if(!m)return'';const n=need(m),d=depIn(m),x=r2(n-d);
  return`<div class="ask" role="status"><h2>انتهى ${mShort(m)}. هل حوّشت المطلوب؟</h2><p class="mut">${d?`سجّلت ${cash(d)} من ${cash(n)}، والناقص ${cash(x)}.`:`المطلوب كان ${cash(n)}.`}</p><div class="two"><button class="pri" data-a="yes" data-v="${m}">نعم، حوّشته</button><button data-a="no" data-v="${m}">لا، لم أحوّشه</button></div></div>`}
function oldBills(){const p=step(cur(),-1);if(view!==cur()||!S.m[p])return'';const n=S.m[p].bills.filter(b=>!b.paid).length;
  return n?`<div class="line" style="margin-top:12px"><span>في ${mShort(p)} ${cnt(n,'التزام واحد لم يُسدد','التزامان لم يُسددا','التزامات لم تُسدد','التزامًا لم يُسدد')}</span><button class="lnk" data-a="go" data-v="${p}">عرضها</button></div>`:''}
function billsBox(M){const n=M.bills.filter(b=>b.paid).length,t=M.bills.length;
  return`<section><div class="hd"><h2>الالتزامات</h2>${t?`<span class="${n===t?'yes stt':'mut'}">${n===t?'سُددت كلها':`سُدد ${n} من ${t}`}</span>`:''}</div>
  ${t?M.bills.map(b=>`<div class="row ${b.paid?'paid':''}"><button class="tick" role="checkbox" aria-checked="${!!b.paid}" aria-label="تم سداد ${esc(b.name)}" data-a="pay" data-v="${b.id}"><i>${tick}</i></button><button class="nm" data-a="bill" data-v="${b.id}" aria-label="تعديل ${esc(b.name)}"><span>${esc(b.name)}${b.paid||b.once?`<small>${[b.paid?'سُدد يوم '+dName(b.paid):'',b.once?'هذا الشهر فقط':''].filter(Boolean).join('، ')}</small>`:''}</span><b>${fmt(b.a)}</b></button></div>`).join(''):'<p class="mut">أضف ما تدفعه كل شهر مثل الإيجار والأقساط. يظهر تلقائيًا في كل شهر جديد، وتضع عليه علامة عند السداد.</p>'}
  <button class="add" data-a="bill">إضافة التزام أو مصروف</button></section>`}
function saveBox(M,gd,nd,past){const g=S.goal,deps=M.dep.length?`<h3>ما حوّشته في ${mShort(view)}</h3>`+M.dep.map(d=>`<div class="line"><span>${cash(d.a)}<small>سُجل يوم ${dName(d.d)}</small></span><button class="lnk del" data-a="deldep" data-v="${d.id}">حذف</button></div>`).join(''):'';
  if(!g)return`<section><div class="hd"><h2>التحويش</h2></div><p class="mut">حدد المبلغ الذي تريد الوصول إليه وموعده، ويُحسب لك المطلوب كل شهر.</p><button class="pri" style="margin-top:12px" data-a="goal">تحديد هدف</button><button class="add" data-a="dep">تسجيل مبلغ دون هدف</button>${deps}</section>`;
  const tot=total(),left=r2(g.target-tot),lst=lastOf(g.date,g.from),x=r2(nd-gd);let box;
  if(left<=0)box=`<div class="box"><p class="big yes">وصلت للهدف</p><p>حوّشت ${cash(tot)}.</p><button class="pri" data-a="newgoal">هدف جديد</button></div>`;
  else if(view<g.from)box=`<div class="box"><p>يبدأ التحويش من ${mName(g.from)}، والمطلوب ${cash(need(g.from))} شهريًا.</p><button class="add" data-a="dep">تسجيل مبلغ</button></div>`;
  else if(view>lst)box=`<div class="box"><p class="red"><b>انتهت أشهر الخطة وباقي ${cash(left)}.</b></p><p class="mut">غيّر الموعد ليُحسب المطلوب من جديد.</p><div class="two"><button class="pri" data-a="goal">تغيير الموعد</button><button data-a="dep">تسجيل مبلغ</button></div></div>`;
  else if(x<=0)box=`<div class="box"><p class="mut">المطلوب في ${mShort(view)}: ${cash(nd)}</p><p class="big yes">تم تحويش المطلوب</p><button class="add" data-a="dep">تسجيل مبلغ إضافي</button></div>`;
  else{const dl=lastDay(view)-+today().slice(8);box=`<div class="box"><p class="mut">المطلوب في ${mShort(view)}</p><p class="big">${cash(nd)}</p><p class="${past||(view===cur()&&dl<=5)?'red':'mut'}">${past?'لم يكتمل، والناقص '+cash(x):`لم يُسدد بعد${gd?'، والباقي '+cash(x):''}${view===cur()?dl?`، ويبقى على نهاية الشهر ${cnt(dl,'يوم واحد','يومان','أيام','يومًا')}`:'، واليوم آخر الشهر':''}`}</p><div class="two"><button class="pri" data-a="full">حوّشت ${fmt(x)}</button><button data-a="dep">مبلغ آخر</button></div></div>`}
  const hist=[];for(let m=g.from;m<=cur()&&m<=lst;m=step(m,1)){const n=need(m),d=depIn(m);hist.unshift(`<div class="line"><span>${mName(m)}<small>حوّشت ${fmt(d)} من ${fmt(n)}</small></span><span class="stt ${d>=n?'yes':m<cur()?'red':'mut'}">${d>=n?'تم':m<cur()?'لم يكتمل':'لم يُسدد بعد'}</span></div>`)}
  return`<section><div class="hd"><h2>التحويش: ${esc(g.name)}</h2><button class="lnk" data-a="goal">تعديل</button></div>
  <div class="gbar" role="progressbar" aria-label="نسبة الوصول للهدف" aria-valuenow="${Math.min(100,Math.floor(tot/g.target*100))}"><i style="width:${Math.min(100,tot/g.target*100)}%"></i></div>
  <div class="sp"><span>${cash(tot)} من ${fmt(g.target)}</span><b>${Math.min(100,Math.floor(tot/g.target*100))}%</b></div><p class="mut">الموعد ${dName(g.date)} ${g.date.slice(0,4)}${left>0?`، والباقي ${cash(left)}`:''}</p>
  ${box}${deps}${hist.length?`<h3>هل تم المطلوب كل شهر؟</h3>${hist.join('')}`:''}</section>`}

/* ---------- النوافذ ---------- */
const dlg=$('#dlg');
function box(html,onSubmit){dlg.innerHTML=`<form novalidate>${html}</form>`;const f=dlg.querySelector('form');
  f.onsubmit=e=>{e.preventDefault();const er=onSubmit?.(f);if(er){const p=f.querySelector('.er');p.textContent=er;p.hidden=false;p.scrollIntoView({block:'nearest'})}else{dlg.close();render()}};
  if(!dlg.open)dlg.showModal();dlg.scrollTop=0;return f}
const acts=(ok,ex='')=>`<p class="er" role="alert" hidden></p><div class="acts"><button class="pri" type="submit">${ok}</button>${ex}<button type="button" data-a="close">إلغاء</button></div>`;
const money=(n,l,v,ph='')=>`<label>${l}<input name="${n}" inputmode="decimal" autocomplete="off" value="${v}" placeholder="${ph}"></label>`;
function note(t,p){box(`<h2 id="dt">${t}</h2><p>${p}</p><div class="acts"><button class="pri">حسنًا</button></div>`)}
function sure(t,p,b,fn){box(`<h2 id="dt">${t}</h2><p>${p}</p>${acts(b)}`,()=>{fn()})}
const pos=n=>!(n>0)||n>1e9;
function addDep(m,a){own(m).dep.push({id:id(),a,d:today(),g:S.goal?S.goal.id:null});save()}
function salaryBox(){const M=get(view);box(`<h2 id="dt">الراتب الشهري</h2>${money('a','المبلغ بالريال',M.salary||'')}<p class="mut" style="margin-top:8px">يُعتمد من ${mShort(view)} وما بعده حتى تغيّره.</p>${acts('حفظ')}`,f=>{const a=num(f.a.value);if(pos(a))return'اكتب مبلغ الراتب بالأرقام.';own(view).salary=a;later(view).forEach(x=>x.salary=a);save()}).a.focus()}
function billBox(bid){const b=bid&&get(view).bills.find(x=>x.id===bid);
  const f=box(`<h2 id="dt">${b?'تعديل':'إضافة التزام أو مصروف'}</h2><label>الاسم<input name="n" maxlength="60" autocomplete="off" value="${b?esc(b.name):''}"></label>${b?'':`<div class="chips">${['الإيجار','قسط السيارة','الكهرباء والماء','الإنترنت والجوال','المدارس','راتب العاملة'].map(x=>`<button type="button" data-chip="${x}">${x}</button>`).join('')}</div>`}${money('a','المبلغ بالريال',b?b.a:'')}<label class="ck"><input type="checkbox" name="r" ${b?.once?'':'checked'}>يتكرر كل شهر</label>${acts(b?'حفظ':'إضافة',b?`<button type="button" class="del" data-a="delbill" data-v="${b.id}">حذف</button>`:'')}`,f=>{
    const n=f.n.value.trim(),a=num(f.a.value),once=!f.r.checked;if(!n)return'اكتب اسم الالتزام.';if(pos(a))return'اكتب المبلغ بالأرقام.';
    const M=own(view);let x=b&&M.bills.find(y=>y.id===b.id);if(x)Object.assign(x,{name:n,a,once});else M.bills.push(x={id:id(),name:n,a,once,paid:null});
    for(const L of later(view)){const i=L.bills.findIndex(y=>y.id===x.id);if(i<0){if(!once)L.bills.push({...x,paid:null})}else if(!L.bills[i].paid){if(once)L.bills.splice(i,1);else Object.assign(L.bills[i],{name:n,a})}}
    save()});
  f.querySelectorAll('[data-chip]').forEach(c=>c.onclick=()=>{f.n.value=c.dataset.chip;f.a.focus()})}
function depBox(){const m=view;box(`<h2 id="dt">تحويش ${mName(m)}</h2>${money('a','المبلغ بالريال','')}${acts('تسجيل')}`,f=>{const a=num(f.a.value);if(pos(a))return'اكتب المبلغ بالأرقام.';addDep(m,a)}).a.focus()}
function goalBox(fresh){const g=fresh?null:S.goal,started=g&&Object.keys(g.done).length>0,nx=step(cur(),1);
  const adopt=fresh?0:sum(keys(),k=>sum(S.m[k].dep.filter(d=>!d.g),d=>d.a));
  const read=f=>{const target=num(f.t.value),start=f.s.value.trim()?num(f.s.value):0,date=f.d.value,from=started?g.from:f.from.value;
    if(pos(target))return'اكتب المبلغ الهدف بالأرقام.';if(!(start>=0))return'اكتب ما حوّشته من قبل بالأرقام، أو اتركه فارغًا.';if(!/^\d{4}-\d\d-\d\d$/.test(date))return'اختر الموعد.';
    if(date<=today()||date.slice(0,7)<from)return'اختر موعدًا بعد بداية التحويش.';if(idx(date.slice(0,7))-idx(from)>600)return'الموعد بعيد جدًا.';return{target,start,date,from}};
  const f=box(`<h2 id="dt">${g?'تعديل الهدف':'هدف التحويش'}</h2><label>تحوّش لأي شيء؟<input name="n" maxlength="40" autocomplete="off" placeholder="مثل: سيارة، سفر" value="${g?esc(g.name):''}"></label>${money('t','المبلغ الهدف بالريال',g?g.target:'')}<label>الموعد<input type="date" name="d" min="${today()}" value="${g?g.date:''}"></label>${money('s','معك من قبل لهذا الهدف (اختياري)',g&&g.start||'','0')}
  ${started?'':`<fieldset style="border:0;padding:0;margin:14px 0 0"><legend style="font-weight:600;padding:0">أبدأ التحويش من</legend>${[cur(),nx].map(m=>`<label class="ck" style="margin:0;font-weight:400"><input type="radio" name="from" value="${m}" ${(g?g.from>=nx:false)===(m===nx)?'checked':''}>${mName(m)}</label>`).join('')}</fieldset>`}
  <p class="pv" id="pv" aria-live="polite"></p>${acts('حفظ الهدف',g?'<button type="button" class="del" data-a="delgoal">حذف الهدف</button>':'')}`,f=>{
    const v=read(f);if(typeof v==='string')return v;v.name=f.n.value.trim()||'هدفي';
    if(g)Object.assign(g,v);else{S.goal={id:id(),done:{},...v};if(!fresh)for(const k of keys())S.m[k].dep.forEach(d=>{if(!d.g)d.g=S.goal.id})}save()});
  // المعاينة تحسب بنفس دالة المطلوب
  const pv=()=>{const v=read(f),e=f.querySelector('#pv');if(typeof v==='string'){e.textContent='اكتب المبلغ والموعد ليظهر المطلوب شهريًا.';return}
    const t={...v,id:g?g.id:'-',done:g?g.done:{}};if(!g)t.start=r2(t.start+adopt);const l=lastOf(v.date,v.from),m=v.from>cur()?v.from:cur();
    if(m>l){e.innerHTML='لا يبقى شهر كامل قبل هذا الموعد. اختر موعدًا أبعد.';return}
    const n=need(m,t);e.innerHTML=n?`المطلوب <b>${cash(n)}</b> شهريًا لمدة ${nMonths(idx(l)-idx(m)+1)}، من ${mName(m)} إلى ${mName(l)}.`:'المبلغ مكتمل، ولا يبقى شيء للتحويش.'};
  f.addEventListener('input',pv);pv()}

/* ---------- الأوامر ---------- */
const A={go(v){view=v;render();scrollTo(0,0)},close(){dlg.close()},salary:salaryBox,bill:billBox,dep:depBox,goal(){goalBox(false)},newgoal(){goalBox(true)},
  pay(v){const b=own(view).bills.find(x=>x.id===v);b.paid=b.paid?null:today();save();render();$(`[data-a=pay][data-v="${v}"]`)?.focus({preventScroll:true})},
  delbill(v){const b=get(view).bills.find(x=>x.id===v);sure(`حذف «${esc(b.name)}»؟`,b.once?'سيُحذف من هذا الشهر.':`سيُحذف من ${mShort(view)} وما بعده، وتبقى الأشهر السابقة كما هي.`,'حذف',()=>{const M=own(view);M.bills=M.bills.filter(x=>x.id!==v);later(view).forEach(L=>L.bills=L.bills.filter(x=>x.id!==v||x.paid));save()})},
  full(){addDep(view,r2(need(view)-depIn(view)));render()},
  deldep(v){const d=S.m[view].dep.find(x=>x.id===v);sure('حذف هذا المبلغ؟',`سيُحذف ${cash(d.a)} من تحويش ${mShort(view)}.`,'حذف',()=>{S.m[view].dep=S.m[view].dep.filter(x=>x.id!==v);save()})},
  delgoal(){sure('حذف الهدف؟','يُحذف الهدف وسجل أشهره، وتبقى المبالغ التي سجلتها.','حذف',()=>{for(const k of keys())S.m[k].dep.forEach(d=>{if(d.g===S.goal.id)d.g=null});S.goal=null;save()})},
  yes(m){addDep(m,r2(need(m)-depIn(m)));render()},
  no(m){S.goal.done[m]=need(m);save();render();if(S.goal&&inGoal(cur())&&need(cur()))note('سُجّل أنه لم يكتمل',`وُزّع الناقص على الأشهر الباقية، والمطلوب في ${mShort(cur())} ${cash(need(cur()))}.`)},
  async export(){const n=`masareef-${today()}.json`,file=new File([JSON.stringify(S)],n,{type:'application/json'});
    try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)},
  import(){$('#file').click()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.v)});
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let o=null;try{o=JSON.parse(await f.text())}catch{}
  if(!good(o))return note('لم تُستعد النسخة','هذا الملف ليس نسخة احتياطية من مصاريفي.');
  sure('استعادة هذه النسخة؟','ستحل محل كل البيانات الموجودة على هذا الجهاز.','استعادة',()=>{S={m:o.m,goal:o.goal||null};view=cur();save()})};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!dlg.open)render()});
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{const o=JSON.parse(e.newValue);if(good(o)){S=o;if(!dlg.open)render()}}catch{}}});
render();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
