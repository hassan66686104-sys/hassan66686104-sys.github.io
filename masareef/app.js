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
const goodGoal=g=>typeof g.id==='string'&&typeof g.name==='string'&&Number.isFinite(g.target)&&g.target>0&&Number.isFinite(g.start)&&/^\d{4}-\d\d-\d\d$/.test(g.date)&&/^\d{4}-\d\d$/.test(g.from)&&typeof g.done==='object'&&g.done!==null;
const chainOk=l=>l.every(g=>{let n=0,x=g;while(x&&x.after&&n++<=l.length)x=l.find(y=>y.id===x.after);return n<=l.length});
const good=s=>{try{return!!s&&typeof s.m==='object'&&s.m!==null&&Object.entries(s.m).every(([k,x])=>/^\d{4}-(0[1-9]|1[0-2])$/.test(k)&&Number.isFinite(x.salary)&&x.bills.every(b=>typeof b.id==='string'&&typeof b.name==='string'&&Number.isFinite(b.a))&&x.dep.every(d=>typeof d.id==='string'&&Number.isFinite(d.a)))&&(!s.goal||goodGoal(s.goal))&&(!s.goals||(s.goals.every(goodGoal)&&chainOk(s.goals)))}catch{return false}};
// النسخة الأولى كانت بهدف واحد (goal)
const norm=o=>({m:o.m,goals:o.goals||(o.goal?[o.goal]:[])});
let S={m:{},goals:[]};
try{const raw=localStorage.getItem(KEY);if(raw){let o=null;try{o=JSON.parse(raw)}catch{}if(good(o))S=norm(o);else localStorage.setItem(KEY+'-damaged',raw)}}catch{}
let view=cur(),seen=cur();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));return true}catch{setTimeout(()=>note('لم يُحفظ','المتصفح يمنع التخزين أو مساحته ممتلئة. افتح الموقع خارج وضع التصفح الخاص.'));return false}}
const keys=()=>Object.keys(S.m).sort();
// الشهر الذي لم يُعدَّل بعد يأخذ راتب آخر شهر قبله والتزاماته المتكررة غير مسددة
function get(m){if(S.m[m])return S.m[m];const k=keys().filter(x=>x<m).pop();
  return k?{salary:S.m[k].salary,bills:S.m[k].bills.filter(b=>!b.once).map(b=>({id:b.id,name:b.name,a:b.a,once:false,paid:null})),dep:[]}:{salary:0,bills:[],dep:[]}}
const own=m=>S.m[m]||(S.m[m]=get(m));
const later=m=>keys().filter(k=>k>m).map(k=>S.m[k]);

/* ---------- الأهداف: ترتيب القائمة هو الأولوية ---------- */
const G=i=>S.goals.find(g=>g.id===i);
// آخر قسط هو آخر شهر ينتهي في موعد الهدف أو قبله
function lastOf(date,from){const m=date.slice(0,7),l=+date.slice(8)>=lastDay(m)?m:step(m,-1);return l<from?from:l}
const depIn=(m,g)=>sum((S.m[m]?.dep||[]).filter(d=>d.g===g.id),d=>d.a);
const savedBefore=(m,g)=>r2(g.start+sum(keys().filter(k=>k<m),k=>depIn(k,g)));
const total=g=>r2(g.start+sum(keys(),k=>depIn(k,g))),reached=g=>total(g)>=g.target;
// الهدف المنتظر يبدأ في الشهر التالي لاكتمال الهدف الذي قبله
function startOf(g){const x=g.after&&G(g.after);if(!x)return g.from;
  if(reached(x)){let t=x.start;if(t>=x.target)return cur();for(const k of keys()){t=r2(t+depIn(k,x));if(t>=x.target)return step(k,1)}}
  const l=lastOf(x.date,startOf(x));return step(l<cur()?cur():l,1)}
const lastG=g=>lastOf(g.date,startOf(g)),late=g=>g.date.slice(0,7)<startOf(g);
const inGoal=(m,g)=>g.done[m]!=null||(m>=startOf(g)&&m<=lastG(g));
function need(m,g){if(g.done[m]!=null)return g.done[m];if(!inGoal(m,g))return 0;
  // الشهر القادم يُحسب على أن مطلوب هذا الشهر سيكتمل
  const c=cur(),left=r2(g.target-savedBefore(m,g)-(m>c&&inGoal(c,g)?Math.max(0,need(c,g)-depIn(c,g)):0));
  return left<=0?0:Math.min(left,Math.ceil(left/(idx(lastG(g))-idx(m)+1)))}
const due=(m,g)=>r2(Math.max(0,need(m,g)-depIn(m,g)));
// يثبّت المطلوب للأشهر المنتهية بالترتيب، ويقف عند أول شهر ناقص لم يُجب عنه
function settle(){let ch=false;const asks=[];
  for(const g of S.goals)if(g.after&&(!G(g.after)||startOf(g)<=cur())){g.from=startOf(g);g.after=null;ch=true}
  for(const g of S.goals){if(g.after)continue;const l=lastG(g);for(let m=g.from;m<cur()&&m<=l;m=step(m,1)){if(g.done[m]!=null)continue;const n=need(m,g);if(depIn(m,g)>=n){g.done[m]=n;ch=true}else{asks.push({m,g});break}}}
  if(ch)save();return asks.sort((a,b)=>a.m<b.m?-1:a.m>b.m?1:0)[0]||null}
// إيقاف هدف أو تأجيله لا يغيّر سجل أشهره الماضية
function freeze(g){if(g.after)return;const l=lastG(g);for(let m=g.from;m<cur()&&m<=l;m=step(m,1))if(g.done[m]==null)g.done[m]=need(m,g)}
// يحسب على قائمة أهداف مقترحة دون حفظها
function trial(list,fn){const o=S.goals;S.goals=list;try{return fn()}finally{S.goals=o}}
// يوزّع المبلغ على مطلوب الشهر بالأولوية، ثم الزائد على الأهداف بالترتيب
function spread(m,a){const out=new Map,put=(g,x)=>{x=r2(Math.min(a,x));if(x>0){out.set(g,r2((out.get(g)||0)+x));a=r2(a-x)}};
  for(const g of S.goals)put(g,due(m,g));
  for(const pass of[0,1])for(const g of S.goals)if(!!g.after===!!pass)put(g,r2(g.target-total(g)-(out.get(g)||0)));
  if(a>0)out.set(null,a);return out}

/* ---------- العرض ---------- */
const chev=d=>`<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const tick='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4.5 4.5L19 7"/></svg>';
const firstM=()=>{const l=[...keys(),cur()];for(const g of S.goals)l.push(g.from,...Object.keys(g.done));return l.sort()[0]};
function render(){
  if(seen!==cur()){if(view===seen)view=cur();seen=cur()}
  const ask=settle(),M=get(view),past=view<cur(),bills=sum(M.bills,b=>b.a),paid=sum(M.bills.filter(b=>b.paid),b=>b.a),open=r2(bills-paid);
  const dep=sum(M.dep,d=>d.a),res=past?dep:r2(dep+sum(S.goals,g=>due(view,g))),rem=r2(M.salary-bills-res),now=r2(M.salary-paid-dep);
  const base=Math.max(M.salary,bills+res)||1,pc=x=>(x/base*100).toFixed(2)+'%';
  $('#top').innerHTML=`<div class="mo"><button data-a="go" data-v="${step(view,-1)}" aria-label="الشهر السابق" ${view<=firstM()?'disabled':''}>${chev('M9 5l7 7-7 7')}</button><h1>${mName(view)}</h1><button data-a="go" data-v="${step(view,1)}" aria-label="الشهر التالي" ${view>cur()?'disabled':''}>${chev('M15 5l-7 7 7 7')}</button></div>
  ${M.salary?`<div class="rem"><p>${rem<0?'زائد على الراتب':'المتبقي لك'}</p><strong><bdi>${fmt(Math.abs(rem))}</bdi><small>ريال</small></strong></div>
  <div class="bar" aria-hidden="true"><i class="k1" style="width:${pc(paid)}"></i><i class="k2" style="width:${pc(open)}"></i><i class="k3" style="width:${pc(res)}"></i></div>
  <button id="sal" data-a="salary"><span>الراتب</span><u>تعديل</u><b>${fmt(M.salary)}</b></button>
  <dl class="lg"><div><i class="k1"></i><dt>التزامات مسددة</dt><dd>${fmt(paid)}</dd></div><div><i class="k2"></i><dt>التزامات لم تُسدد</dt><dd>${fmt(open)}</dd></div><div><i class="k3"></i><dt>${past||dep>=res?'التحويش':dep?`التحويش (تم منه ${fmt(dep)})`:'التحويش المطلوب'}</dt><dd>${fmt(res)}</dd></div>
  ${!past&&now!==rem?`<div><i></i><dt>معك الآن قبل سداد الباقي</dt><dd dir="ltr">${fmt(now)}</dd></div>`:''}</dl>`:`<div class="rem"><p style="margin-bottom:12px">ابدأ براتبك، ثم أضف التزاماتك.</p><button id="sal" class="empty" data-a="salary">اكتب راتبك الشهري</button></div>`}`;
  $('#main').innerHTML=askBox(ask)+oldBills()+billsBox(M)+saveBox(M,past,r2(M.salary-bills),res)+
  `<div class="foot"><p class="mut">بياناتك محفوظة في هذا الجهاز فقط، ولا يراها أحد غيرك.</p><div class="two"><button data-a="export">نسخة احتياطية</button><button data-a="import">استعادة نسخة</button></div></div>`}
function askBox(q){if(!q)return'';const{m,g}=q,n=need(m,g),d=depIn(m,g),x=r2(n-d),v=m+'|'+g.id;
  return`<div class="ask" role="status"><h2>انتهى ${mShort(m)}. هل حوّشت المطلوب لهدف «${esc(g.name)}»؟</h2><p class="mut">${d?`سجّلت ${cash(d)} من ${cash(n)}، والناقص ${cash(x)}.`:`المطلوب كان ${cash(n)}.`}</p><div class="two"><button class="pri" data-a="yes" data-v="${v}">نعم، حوّشته</button><button data-a="no" data-v="${v}">لا، لم أحوّشه</button></div></div>`}
function oldBills(){const p=step(cur(),-1);if(view!==cur()||!S.m[p])return'';const n=S.m[p].bills.filter(b=>!b.paid).length;
  return n?`<div class="line" style="margin-top:12px"><span>في ${mShort(p)} ${cnt(n,'التزام واحد لم يُسدد','التزامان لم يُسددا','التزامات لم تُسدد','التزامًا لم يُسدد')}</span><button class="lnk" data-a="go" data-v="${p}">عرضها</button></div>`:''}
function billsBox(M){const n=M.bills.filter(b=>b.paid).length,t=M.bills.length;
  return`<section><div class="hd"><h2>الالتزامات</h2>${t?`<span class="${n===t?'yes stt':'mut'}">${n===t?'سُددت كلها':`سُدد ${n} من ${t}`}</span>`:''}</div>
  ${t?M.bills.map(b=>`<div class="row ${b.paid?'paid':''}"><button class="tick" role="checkbox" aria-checked="${!!b.paid}" aria-label="تم سداد ${esc(b.name)}" data-a="pay" data-v="${b.id}"><i>${tick}</i></button><button class="nm" data-a="bill" data-v="${b.id}" aria-label="تعديل ${esc(b.name)}"><span>${esc(b.name)}${b.paid||b.once?`<small>${[b.paid?'سُدد يوم '+dName(b.paid):'',b.once?'هذا الشهر فقط':''].filter(Boolean).join('، ')}</small>`:''}</span><b>${fmt(b.a)}</b></button></div>`).join(''):'<p class="mut">أضف ما تدفعه كل شهر مثل الإيجار والأقساط. يظهر تلقائيًا في كل شهر جديد، وتضع عليه علامة عند السداد.</p>'}
  <button class="add" data-a="bill">إضافة التزام أو مصروف</button></section>`}
function saveBox(M,past,avail,res){const GS=S.goals;
  const deps=M.dep.length?`<h3>ما حوّشته في ${mShort(view)}</h3>`+M.dep.map(d=>{const g=G(d.g);return`<div class="line"><span>${cash(d.a)}<small>${GS.length?(g?esc(g.name):'دون هدف')+'، ':''}سُجل يوم ${dName(d.d)}</small></span><button class="lnk del" data-a="deldep" data-v="${d.id}">حذف</button></div>`}).join(''):'';
  if(!GS.length)return`<section><div class="hd"><h2>التحويش</h2></div><p class="mut">حدد المبلغ الذي تريد الوصول إليه وموعده، ويُحسب لك المطلوب كل شهر.</p><button class="pri" style="margin-top:12px" data-a="goal">تحديد هدف</button><button class="add" data-a="dep">تسجيل مبلغ دون هدف</button>${deps}</section>`;
  const open=GS.filter(g=>!reached(g)),fin=GS.filter(reached),act=GS.filter(g=>need(view,g)>0),tn=sum(act,g=>need(view,g)),td=sum(act,g=>due(view,g));
  const over=!past&&M.salary>0&&td>0&&res>avail?r2(res-Math.max(0,avail)):0;
  const all=act.length>1?`<div class="box"><p class="mut">المطلوب في ${mShort(view)} لكل الأهداف</p><p class="big">${cash(tn)}</p>${td?`<p class="mut">${td<tn?`الباقي منه ${cash(td)}`:past?'لم يكتمل':'لم يُسدد بعد'}</p><div class="two"><button class="pri" data-a="full">حوّشت ${fmt(td)}</button><button data-a="dep">مبلغ آخر</button></div>`:'<p class="yes"><b>تم تحويش المطلوب كله</b></p>'}</div>`:'';
  const warn=over?`<p class="wr"><b>التحويش أكثر من المتبقي بعد الالتزامات بـ ${cash(over)}.</b> ${open.length>1?'قدّم الهدف الضروري واجعل البقية تنتظر، أو أخّر موعد أحدها.':'أخّر موعد الهدف ليقل المطلوب شهريًا.'}</p>`:'';
  const ms={};for(const g of GS)for(let m=firstM();m<=cur();m=step(m,1)){if(!inGoal(m,g))continue;const n=need(m,g),d=depIn(m,g);if(n||d)(ms[m]||=[]).push({g,n,d})}
  const hist=Object.keys(ms).sort().reverse().map(m=>{const l=ms[m],ok=l.every(x=>x.d>=x.n);return`<div class="line"><span>${mName(m)}${l.map(x=>`<small>${GS.length>1?esc(x.g.name)+': ':''}حوّشت ${fmt(x.d)} من ${fmt(x.n)}${l.length>1&&x.d>=x.n?' ✓':''}</small>`).join('')}</span><span class="stt ${ok?'yes':m<cur()?'red':'mut'}">${ok?'تم':m<cur()?'لم يكتمل':'لم يُسدد بعد'}</span></div>`});
  return`<section><div class="hd"><h2>التحويش</h2>${GS.length>1?`<span class="mut">${cnt(GS.length,'هدف واحد','هدفان','أهداف','هدفًا')}</span>`:''}</div>${all}${warn}
  ${open.map((g,i)=>goalCard(g,i,open.length,past,act.length>1)).join('')}${fin.map(g=>`<div class="line"><span><b>${esc(g.name)}</b><small>حوّشت ${fmt(total(g))} من ${fmt(g.target)}</small></span><span class="stt yes">وصلت للهدف</span><button class="lnk" data-a="goal" data-v="${g.id}" aria-label="تعديل ${esc(g.name)}">تعديل</button></div>`).join('')}
  <button class="add" data-a="goal">إضافة هدف آخر</button>${deps}${hist.length?`<h3>هل تم المطلوب كل شهر؟</h3>${hist.join('')}`:''}</section>`}
function goalCard(g,i,n,past,multi){const tot=total(g),left=r2(g.target-tot),pc=Math.min(100,tot/g.target*100),st=startOf(g),lst=lastG(g),nd=need(view,g),x=due(view,g),dl=lastDay(view)-+today().slice(8),w=g.after&&G(g.after);let b;
  const btn=(p)=>`<div class="two"><button class="${p?'pri':''}" data-a="full" data-v="${g.id}">حوّشت ${fmt(x)}</button><button data-a="dep" data-v="${g.id}">مبلغ آخر</button></div>`;
  if(nd)b=x?`<p class="${past||(view===cur()&&dl<=5)?'red':''}">المطلوب في ${mShort(view)}: <b>${cash(nd)}</b><br>${past?'لم يكتمل، والناقص '+cash(x):`لم يُسدد بعد${x<nd?'، والباقي '+cash(x):''}${view===cur()?dl?`، ويبقى على نهاية الشهر ${cnt(dl,'يوم واحد','يومان','أيام','يومًا')}`:'، واليوم آخر الشهر':''}`}</p>${btn(!multi)}`:`<p class="yes"><b>تم تحويش مطلوب ${mShort(view)}: ${cash(nd)}</b></p>`;
  else if(w)b=late(g)?`<p class="red"><b>ينتظر اكتمال «${esc(w.name)}» حتى ${mName(step(st,-1))}، وموعده قبل ذلك.</b></p><button data-a="goal" data-v="${g.id}">تغيير الموعد</button>`:`<p>ينتظر اكتمال «${esc(w.name)}»، ثم يبدأ من ${mName(st)} بمبلغ ${cash(need(st,g))} شهريًا.</p>`;
  else if(view<st)b=`<p>يبدأ من ${mName(st)}، والمطلوب ${cash(need(st,g))} شهريًا.</p>`;
  else if(view>lst&&lst<cur())b=`<p class="red"><b>انتهت أشهر الخطة وباقي ${cash(left)}.</b></p><button class="pri" data-a="goal" data-v="${g.id}">تغيير الموعد</button>`;
  else if(view>lst)b=`<p class="mut">تنتهي خطته في ${mName(lst)}.</p>`;else b='';
  return`<article class="box gc"><div class="hd"><h3>${n>1?`<i>${i+1}</i>`:''}${esc(g.name)}</h3><span>${i?`<button class="lnk" data-a="first" data-v="${g.id}" aria-label="تقديم ${esc(g.name)} على البقية">تقديم</button>`:''}<button class="lnk" data-a="goal" data-v="${g.id}" aria-label="تعديل ${esc(g.name)}">تعديل</button></span></div>
  <div class="gbar" role="progressbar" aria-label="نسبة الوصول لهدف ${esc(g.name)}" aria-valuenow="${Math.floor(pc)}"><i style="width:${pc}%"></i></div>
  <div class="sp"><span>${cash(tot)} من ${fmt(g.target)}</span><b>${Math.floor(pc)}%</b></div><p class="mut">الموعد ${dName(g.date)} ${g.date.slice(0,4)}، والباقي ${cash(left)}</p>${b}</article>`}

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
function addDep(m,a,g){if(a>0)own(m).dep.push({id:id(),a:r2(a),d:today(),g:g?g.id:null})}
function salaryBox(){const M=get(view);box(`<h2 id="dt">الراتب الشهري</h2>${money('a','المبلغ بالريال',M.salary||'')}<p class="mut" style="margin-top:8px">يُعتمد من ${mShort(view)} وما بعده حتى تغيّره.</p>${acts('حفظ')}`,f=>{const a=num(f.a.value);if(pos(a))return'اكتب مبلغ الراتب بالأرقام.';own(view).salary=a;later(view).forEach(x=>x.salary=a);save()}).a.focus()}
function billBox(bid){const b=bid&&get(view).bills.find(x=>x.id===bid);
  const f=box(`<h2 id="dt">${b?'تعديل':'إضافة التزام أو مصروف'}</h2><label>الاسم<input name="n" maxlength="60" autocomplete="off" value="${b?esc(b.name):''}"></label>${b?'':`<div class="chips">${['الإيجار','قسط السيارة','الكهرباء والماء','الإنترنت والجوال','المدارس','راتب العاملة'].map(x=>`<button type="button" data-chip="${x}">${x}</button>`).join('')}</div>`}${money('a','المبلغ بالريال',b?b.a:'')}<label class="ck"><input type="checkbox" name="r" ${b?.once?'':'checked'}>يتكرر كل شهر</label>${acts(b?'حفظ':'إضافة',b?`<button type="button" class="del" data-a="delbill" data-v="${b.id}">حذف</button>`:'')}`,f=>{
    const n=f.n.value.trim(),a=num(f.a.value),once=!f.r.checked;if(!n)return'اكتب اسم الالتزام.';if(pos(a))return'اكتب المبلغ بالأرقام.';
    const M=own(view);let x=b&&M.bills.find(y=>y.id===b.id);if(x)Object.assign(x,{name:n,a,once});else M.bills.push(x={id:id(),name:n,a,once,paid:null});
    for(const L of later(view)){const i=L.bills.findIndex(y=>y.id===x.id);if(i<0){if(!once)L.bills.push({...x,paid:null})}else if(!L.bills[i].paid){if(once)L.bills.splice(i,1);else Object.assign(L.bills[i],{name:n,a})}}
    save()});
  f.querySelectorAll('[data-chip]').forEach(c=>c.onclick=()=>{f.n.value=c.dataset.chip;f.a.focus()})}
function depBox(v){const m=view,l=S.goals.filter(g=>!reached(g)),multi=!v&&l.length>1;
  const f=box(`<h2 id="dt">تحويش ${mName(m)}${v?`: ${esc(G(v).name)}`:''}</h2>${money('a','المبلغ بالريال','')}${multi?`<fieldset><legend>لأي هدف؟</legend>${[['','وزّعه بالأولوية'],...l.map(g=>[g.id,esc(g.name)])].map(([k,t],i)=>`<label class="ck"><input type="radio" name="g" value="${k}" ${i?'':'checked'}>${t}</label>`).join('')}</fieldset><p class="pv" id="pv" aria-live="polite"></p>`:''}${acts('تسجيل')}`,f=>{const a=num(f.a.value);if(pos(a))return'اكتب المبلغ بالأرقام.';
    const k=v||(multi?f.g.value:'');if(k)addDep(m,a,G(k));else if(l.length===1)addDep(m,a,l[0]);else spread(m,a).forEach((x,g)=>addDep(m,x,g));save()});
  if(multi){const pv=()=>{const a=num(f.a.value),e=f.querySelector('#pv');e.hidden=pos(a)||!!f.g.value;if(!e.hidden)e.innerHTML=[...spread(m,a)].map(([g,x])=>`${g?esc(g.name):'دون هدف'}: <b>${cash(x)}</b>`).join('<br>')};f.addEventListener('input',pv);pv()}
  f.a.focus()}
// هل ينتظر الهدف a اكتمال b، مباشرة أو عبر غيره؟
const waits=(a,b)=>{while(a&&a.after){if(a.after===b.id)return true;a=G(a.after)}return false};
function setStart(g,v){if(v.startsWith('after:')){freeze(g);g.after=v.slice(6)}else{const run=!g.after&&g.from<=cur();if(v===cur()&&run)return;freeze(g);g.after=null;g.from=v}}
const plan=g=>{const st=startOf(g),m=st>cur()?st:cur(),l=lastG(g);return{m,l,n:m>l?0:need(m,g),k:idx(l)-idx(m)+1}};
function goalBox(v){const g=v?G(v):null,c=cur(),nx=step(c,1),pre=S.goals.filter(x=>x!==g&&!reached(x)&&!(g&&waits(x,g)));
  const adopt=S.goals.length?0:sum(keys(),k=>sum(S.m[k].dep.filter(d=>!d.g),d=>d.a)),sel=g?g.after?'after:'+g.after:g.from>c?nx:c:c;
  const read=f=>{const target=num(f.t.value),start=f.s.value.trim()?num(f.s.value):0,date=f.d.value;
    if(pos(target))return'اكتب المبلغ الهدف بالأرقام.';if(!(start>=0))return'اكتب ما حوّشته من قبل بالأرقام، أو اتركه فارغًا.';if(!/^\d{4}-\d\d-\d\d$/.test(date))return'اختر الموعد.';if(date<=today())return'اختر موعدًا بعد اليوم.';
    const t={...(g||{id:'-',from:c,after:null}),done:{...(g?g.done:{})},target,start,date},list=g?S.goals.map(x=>x===g?t:x):[...S.goals,t];
    return trial(list,()=>{setStart(t,f.from.value);const s=startOf(t);if(date.slice(0,7)<s)return`هذا الهدف يبدأ من ${mName(s)}. اختر موعدًا بعد ذلك.`;if(idx(date.slice(0,7))-idx(s)>600)return'الموعد بعيد جدًا.';
      if(lastG(t)<c)return'لا يبقى شهر كامل قبل هذا الموعد. اختر موعدًا أبعد.';if(!g)t.start=r2(t.start+adopt);
      return{t,p:plan(t),sum:sum(list,x=>!reached(x)&&inGoal(plan(t).m,x)?plan(x).n:0),others:list.length>1}})};
  const f=box(`<h2 id="dt">${g?'تعديل الهدف':'هدف التحويش'}</h2><label>تحوّش لأي شيء؟<input name="n" maxlength="40" autocomplete="off" placeholder="مثل: سيارة، سفر" value="${g?esc(g.name):''}"></label>${money('t','المبلغ الهدف بالريال',g?g.target:'')}<label>الموعد<input type="date" name="d" min="${today()}" value="${g?g.date:''}"></label>${money('s','معك من قبل لهذا الهدف (اختياري)',g&&g.start||'','0')}
  <fieldset><legend>متى يبدأ التحويش له؟</legend>${[[c,`من ${mShort(c)}${S.goals.length>(g?1:0)?'، مع الأهداف الأخرى':''}`],[nx,`من ${mName(nx)}`],...pre.map(x=>['after:'+x.id,`بعد اكتمال «${esc(x.name)}»`])].map(([k,t])=>`<label class="ck"><input type="radio" name="from" value="${k}" ${k===sel?'checked':''}>${t}</label>`).join('')}</fieldset>
  <p class="pv" id="pv" aria-live="polite"></p>${acts('حفظ الهدف',g?`<button type="button" class="del" data-a="delgoal" data-v="${g.id}">حذف الهدف</button>`:'')}`,f=>{
    const r=read(f);if(typeof r==='string')return r;const name=f.n.value.trim()||(S.goals.length?'هدف '+(S.goals.length+1):'هدفي');
    if(g){setStart(g,f.from.value);Object.assign(g,{name,target:r.t.target,start:r.t.start,date:r.t.date})}
    else{const first=!S.goals.length,x={...r.t,id:id(),name,start:f.s.value.trim()?num(f.s.value):0};S.goals.push(x);if(first)for(const k of keys())S.m[k].dep.forEach(d=>{if(!d.g)d.g=x.id})}save()});
  const pv=()=>{const r=read(f),e=f.querySelector('#pv');if(typeof r==='string'){e.textContent=f.t.value&&f.d.value?r:'اكتب المبلغ والموعد ليظهر المطلوب شهريًا.';return}
    const{m,l,n,k}=r.p;e.innerHTML=n?`المطلوب <b>${cash(n)}</b> شهريًا لمدة ${nMonths(k)}، من ${mName(m)} إلى ${mName(l)}.${r.others&&r.sum>n?`<br>مع الأهداف الأخرى يصبح مطلوب ${mShort(m)} <b>${cash(r.sum)}</b>.`:''}`:'المبلغ مكتمل، ولا يبقى شيء للتحويش.'};
  f.addEventListener('input',pv);pv()}
// تقديم هدف: يصبح الأول، والبقية تمشي معه أو تنتظر اكتماله
function firstBox(v){const g=G(v);
  const apply=(L,wait,date)=>{const x=L.find(y=>y.id===v);if(date)x.date=date;if(x.after){x.after=null;x.from=cur()}
    for(const y of L)if(y!==x&&!reached(y)){if(wait){if(!y.after){freeze(y);y.after=v}}else if(y.after===v){y.after=null;y.from=cur()}}L.sort((a,b)=>(b===x)-(a===x));return x};
  const go=f=>{const date=f.d.value;if(!/^\d{4}-\d\d-\d\d$/.test(date)||date<=today())return'اختر موعدًا بعد اليوم.';const L=S.goals.map(x=>({...x,done:{...x.done}}));
    return trial(L,()=>{const x=apply(L,f.w.value==='1',date);if(date.slice(0,7)<x.from||lastG(x)<cur())return'لا يبقى شهر كامل قبل هذا الموعد. اختر موعدًا أبعد.';
      return L.filter(y=>!reached(y)).map(y=>{const p=plan(y);return late(y)?`<span class="red">${esc(y.name)}: يبدأ من ${mName(startOf(y))} وموعده قبل ذلك، فغيّر موعده بعد الحفظ</span>`:`${esc(y.name)}: <b>${cash(p.n)}</b> شهريًا من ${mName(p.m)}`}).join('<br>')})};
  const f=box(`<h2 id="dt">تقديم «${esc(g.name)}»</h2><p class="mut">يصبح الهدف الأول، وأي مبلغ توزّعه يغطي المطلوب له قبل غيره.</p><label>ضروري يكتمل قبل<input type="date" name="d" min="${today()}" value="${g.date}"></label>
  <fieldset><legend>والأهداف الأخرى؟</legend><label class="ck"><input type="radio" name="w" value="1" checked>تنتظر حتى يكتمل</label><label class="ck"><input type="radio" name="w" value="0">تمشي معه</label></fieldset><p class="pv" id="pv" aria-live="polite"></p>${acts('تقديم الهدف')}`,f=>{
    const r=go(f);if(!r.includes('<b>'))return r;apply(S.goals,f.w.value==='1',f.d.value);save()});
  const pv=()=>{f.querySelector('#pv').innerHTML=go(f)};f.addEventListener('input',pv);pv()}

/* ---------- الأوامر ---------- */
const A={go(v){view=v;render();scrollTo(0,0)},close(){dlg.close()},salary:salaryBox,bill:billBox,dep:depBox,goal:goalBox,first:firstBox,
  pay(v){const b=own(view).bills.find(x=>x.id===v);b.paid=b.paid?null:today();save();render();$(`[data-a=pay][data-v="${v}"]`)?.focus({preventScroll:true})},
  delbill(v){const b=get(view).bills.find(x=>x.id===v);sure(`حذف «${esc(b.name)}»؟`,b.once?'سيُحذف من هذا الشهر.':`سيُحذف من ${mShort(view)} وما بعده، وتبقى الأشهر السابقة كما هي.`,'حذف',()=>{const M=own(view);M.bills=M.bills.filter(x=>x.id!==v);later(view).forEach(L=>L.bills=L.bills.filter(x=>x.id!==v||x.paid));save()})},
  full(v){for(const g of v?[G(v)]:S.goals)addDep(view,due(view,g),g);save();render()},
  deldep(v){const d=S.m[view].dep.find(x=>x.id===v);sure('حذف هذا المبلغ؟',`سيُحذف ${cash(d.a)} من تحويش ${mShort(view)}.`,'حذف',()=>{S.m[view].dep=S.m[view].dep.filter(x=>x.id!==v);save()})},
  delgoal(v){const g=G(v);sure(`حذف هدف «${esc(g.name)}»؟`,'يُحذف الهدف وسجل أشهره، وتبقى المبالغ التي سجلتها له دون هدف.','حذف',()=>{for(const k of keys())S.m[k].dep.forEach(d=>{if(d.g===v)d.g=null});
    for(const x of S.goals)if(x.after===v){x.after=g.after||null;if(!x.after)x.from=cur()}S.goals=S.goals.filter(x=>x.id!==v);save()})},
  yes(v){const[m,i]=v.split('|'),g=G(i);addDep(m,due(m,g),g);save();render()},
  no(v){const[m,i]=v.split('|'),g=G(i),c=cur();g.done[m]=need(m,g);save();render();if(g.done[c]==null&&need(c,g)&&step(m,1)===c)note('سُجّل أنه لم يكتمل',`وُزّع الناقص على الأشهر الباقية، والمطلوب لهدف «${esc(g.name)}» في ${mShort(c)} ${cash(need(c,g))}.`)},
  async export(){const n=`masareef-${today()}.json`,file=new File([JSON.stringify(S)],n,{type:'application/json'});
    try{if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3)},
  import(){$('#file').click()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&!b.disabled)A[b.dataset.a](b.dataset.v)});
$('#file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let o=null;try{o=JSON.parse(await f.text())}catch{}
  if(!good(o))return note('لم تُستعد النسخة','هذا الملف ليس نسخة احتياطية من مصاريفي.');
  sure('استعادة هذه النسخة؟','ستحل محل كل البيانات الموجودة على هذا الجهاز.','استعادة',()=>{S=norm(o);view=cur();save()})};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!dlg.open)render()});
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue){try{const o=JSON.parse(e.newValue);if(good(o)){S=norm(o);if(!dlg.open)render()}}catch{}}});
render();
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
