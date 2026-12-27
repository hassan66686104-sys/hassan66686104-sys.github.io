'use strict';
// المكافآت، وعدّاد الختم، والتقارير، وورد ولي الأمر. يعتمد على app.js عند العرض فقط.
const PAY0='2026-12-27'; // أول يوم تُحسب فيه الريالات
const riyal=n=>n===1?'ريال واحد':n===2?'ريالان':N(n)+(n>2&&n%100>2&&n%100<11?' ريالات':n?' ريالًا':' ريال');
const full=d=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(D(d));

// ---- السورة التي تعود في المراجعة لا تُحتسب إلا إذا قلّت أخطاؤها عن المرة السابقة (أو كانت بلا أخطاء) ----
const pk=p=>p.a+'-'+p.b;
function past0(k){return memo[k.id]??=(()=>{const o={};history(k).forEach(r=>{if(!r.pg&&!r.re)parts(r).forEach(p=>{const e=r.es?.[p.a[0]];if(e!==undefined&&gOf(r,p.a[0]))(o[pk(p)]??=[]).push([r.date,e])})});return o})()}
const prevE=(k,d,p)=>past0(k)[pk(p)]?.findLast(x=>x[0]<d)?.[1];
function counted(k,d,r,p){const e=r.es?.[p.a[0]];if(d<PAY0||r.pg||r.re||e===undefined)return true;const q=prevE(k,d,p);return q===undefined||e<q||e===0}
const pvT=e=>e?`المرة السابقة: ${errs(e)}. تُحتسب إذا كانت ${e===1?'بلا أخطاء':'أقل'}.`:'المرة السابقة بلا أخطاء. تُحتسب إذا بقيت بلا أخطاء.';

// ---- التثبيت: عدد التكرار لكل مقطع (m.t)، والمطلوب في اليوم (k.fh: من تاريخ كذا العدد كذا، حتى لا يتغير حساب الأيام السابقة) ----
const goal=m=>m.t||GOAL,openF=m=>m.n<goal(m)&&!m.h,fday=(k,d)=>{const x=Object.keys(k.fh||{}).filter(y=>y<=d).sort().pop();return x?k.fh[x]:GOAL},reps=(k,d)=>S.mem.reduce((a,m)=>a+(m.kid===k.id?m.d[d]||0:0),0);
// ---- ما أُنجز في اليوم: المقرر كاملًا، أو حفظ جديد، أو تثبيت اكتمل (أو ٧٠ تكرارًا) ----
function feats(k,d){const o=S.rev[d]?.[k.id],m=S.mem.filter(m=>m.kid===k.id),sum=(m,y)=>Object.entries(m.d).reduce((a,[x,c])=>a+(x<=y?c:0),0);
  return{rev:!!o&&!left(o).length&&live(o).every(p=>counted(k,d,o,p)),new:m.some(m=>!m.fx&&m.date===d),fix:m.some(m=>m.d[d]&&sum(m,d)>=goal(m)&&sum(m,d)-m.d[d]<goal(m))||reps(k,d)>=fday(k,d)}}
// ريال زيادة لمن حفظ ضعف متوسطه اليومي. المتوسط يُحفظ مع كل تسجيل، فلا يغيّر تعديله حساب الأيام السابقة
const newL=(k,d)=>{const l=S.mem.filter(m=>m.kid===k.id&&!m.fx&&m.date===d);return{n:l.reduce((a,m)=>a+lines(mpart(m)),0),goal:2*(l.find(m=>m.av)?.av||k.av||5)}};
const twice=(k,d)=>{const x=newL(k,d);return x.n>0&&x.n+.3>=x.goal};
// ريال زيادة لضعف المراجعة: المقرر كاملًا ومثله معه. يوم جزء عمّ يكفي معه المقدار اليومي المعتاد. الإعادة لا تُحسب
const need2=(k,x)=>{const std=k.n*37.5;if(x.u){let t=0;for(let s=k.from;s<=k.to;s++)t+=LINES[s-1][cntA(s)-1]/10;return 2*Math.min(std,t)}const L=live(x).reduce((a,p)=>a+lines(p),0);return L+Math.min(L,std)};
const revL=(k,d)=>{const o=S.rev[d]?.[k.id],L=r=>(r.pg?[r]:live(r)).reduce((a,p)=>a+(gOf(r,p.a[0])&&counted(k,d,r,p)?lines(p):0),0);return{n:(o?L(o):0)+S.more.filter(m=>m.kid===k.id&&m.date===d&&!m.re).reduce((a,m)=>a+L(m),0),goal:o?o.bs||need2(k,o):d===now()&&begun(k)?need2(k,due(k)):0}};
const twiceR=(k,d)=>{const o=S.rev[d]?.[k.id];if(!o||left(o).length)return false;const x=revL(k,d);return x.n+.3>=x.goal};
const wage=(k,d)=>{if(d<PAY0||off(d,k))return 0;const al=allowed(k,d),f=feats(k,d),n=al.filter(t=>f[t]).length;return(n>1||n&&(k.one||ramadan(d)||al.length===1)?n:0)+(al.includes('new')&&twice(k,d)?1:0)+(twiceR(k,d)?1:0)};
const twiceRT=(k,d)=>{if(d<PAY0||d>now()||off(d,k))return'';const x=revL(k,d);if(!x.goal)return'';return`<p class="mut tw">${twiceR(k,d)?'<b>✓ راجع الضعف: ريال زيادة</b>':`ضعف المراجعة (${pgT(x.goal/15)}) له ريال زيادة${x.n?'، سُمع منها '+pgT(x.n/15):''}`}</p>`};
const twiceT=(k,d)=>{const pz=pzNew(k,d);if(d<PAY0||d>now()||off(d,k))return pz;const x=newL(k,d),g=N(x.goal)+(x.goal<11&&x.goal>2?' أسطر':x.goal===2?' (سطران)':' سطرًا');return pz+`<p class="mut tw">${twice(k,d)?`<b>✓ حفظ الضعف: ريال زيادة</b>`:`ضعف الحفظ (${g}) له ريال زيادة${x.n?'، حفظ منها '+N(Math.floor(x.n)):''}`}</p>`};
// ---- جائزة ٥٠ ريالًا عند إتمام مقدار من الحفظ الجديد. المقادير بالأرباع (٨ في الجزء)، ولا تُحسب إلا مما سُجّل حفظًا جديدًا ولم يكن تقييمه «يُعاد» ----
const PRIZE=50,PZ={j:'كل جزء',h3:'كل نصف جزء حتى ثلاثة أجزاء، ثم كل جزء',q:'كل ربعين حتى آخر جزء عمّ، ثم كل نصف جزء حتى المجادلة، ثم كل جزء',0:'بلا جائزة'};
const pzDef=k=>k.one?'q':k.from>=58?'h3':'j',pzOf=k=>k.pz??pzDef(k);
const pzUnits=z=>{const o=[];if(z==='0')return o;for(let i=240;i>0;){const n=z==='q'&&i>232?2:z!=='j'&&i>216?4:8;o.push([i-n,i-1]);i-=n}return o};
const pzName=([a,b])=>b-a===7?'الجزء '+N(a/8+1):(b-a===3?'نصف جزء ':'ربعين ')+name({a:[RUBS[a][0],RUBS[a][1]],b:endOf(b)});
function prizes(k){return memo['z'+k.id]??=(()=>{const c={},got=[],todo=[];S.mem.forEach(m=>{if(m.kid!==k.id||m.fx||m.o||m.g===1)return;const p=mpart(m);for(let a=p.a[1];a<=p.b[1];a++){const y=m.s+'.'+a;if(!c[y]||c[y]>m.date)c[y]=m.date}});
  pzUnits(pzOf(k)).forEach(u=>{const[s0,a0]=RUBS[u[0]],[s1,a1]=endOf(u[1]);let d='',L=0,T=0;for(let s=s0;s<=s1;s++)for(let a=s===s0?a0:1;a<=(s===s1?a1:cntA(s));a++){const v=(LINES[s-1][a-1]-(a>1?LINES[s-1][a-2]:0))/10,x=c[s+'.'+a];T+=v;if(x){if(x>d)d=x}else if(s<k.from)L+=v}
    if(L>.05)todo.push({u,l:pzName(u),L,T,s:s0});else if(d>=PAY0)got.push({u,l:pzName(u),d})});return{got,todo}})()}
const pzNew=(k,d)=>prizes(k).got.filter(p=>p.d===d).map(p=>`<p class="tw"><b>✓ أتمّ حفظ ${p.l}: ${riyal(PRIZE)}</b></p>`).join('');
const pzNext=k=>{const p=prizes(k).todo[0];return p?`<p>أتمّ حفظ <b>${p.l}</b></p><div class="s1"><i style="width:${(1-p.L/p.T)*100}%"></i></div><p class="mut">بقي ${pgT(Math.max(.1,p.L/15))}</p>`:''};
const pzList=k=>prizes(k).got.slice().sort((a,b)=>a.d<b.d?1:-1).map(p=>`<div class="pl"><span><b class="up">${riyal(PRIZE)} على ${p.l}</b><span class="mut">${full(p.d)}</span></span></div>`).join('');
const paid=k=>S.pay.filter(p=>p.kid===k.id).reduce((a,p)=>a+p.n,0);
function earned(k){const ds=new Set(Object.keys(S.rev).filter(d=>S.rev[d][k.id]));S.mem.forEach(m=>{if(m.kid===k.id){ds.add(m.date);Object.keys(m.d).forEach(d=>ds.add(d))}});let t=0;ds.forEach(d=>t+=wage(k,d));return t+prizes(k).got.length*PRIZE}
const balance=k=>Math.max(0,earned(k)-paid(k)+S.adj.filter(p=>p.kid===k.id).reduce((a,p)=>a+p.n,0));
const head2=(k,i)=>`<h2 class="hb"><span>${esc(k.name)}</span><button data-a="bal" data-v="${i}" aria-label="رصيد ${esc(k.name)}">${riyal(balance(k))}</button></h2>`;
function progress(k,d){if(d<PAY0||d>now()||off(d,k))return'';const f=feats(k,d);return`<p class="fe">${SEC.filter(([t])=>allowed(k,d).includes(t)).map(([t,l])=>`<span class="${f[t]?'on':''}">${f[t]?'✓ ':''}${l}</span>`).join('')}${twice(k,d)?'<span class="on">✓ ضعف الجديد</span>':''}${twiceR(k,d)?'<span class="on">✓ ضعف المراجعة</span>':''}</p>`}
function payBox(i){const k=S.kids[i],b=balance(k),l=S.pay.filter(p=>p.kid===k.id).sort((a,b)=>b.at-a.at);
  box(`<h2>رصيد ${esc(k.name)}</h2><p class="big1">${riyal(b)}</p><p class="mut">${now()<PAY0?'يبدأ الحساب '+full(PAY0)+'. ':''}${k.one?'إنجاز قسم واحد: ريال. ':''}إنجاز قسمين في اليوم: ريالان. إنجاز الثلاثة: ${riyal(3)}. ضعف الجديد: ريال زيادة. ضعف المراجعة: ريال زيادة. في رمضان، وفي أسبوع المراجعة قبل الاختبارات: قسم واحد له ريال.</p>${b?`<button class="pri" data-a="pay" data-v="${i}">سلّمت المبلغ اليوم، ${full(now())}</button>`:''}<div class="sg" style="margin-top:10px"><button data-a="adj" data-v="${i}" data-t="1">زيادة على الرصيد</button><button data-a="adj" data-v="${i}" data-t="-1" ${b?'':'disabled'}>خصم من الرصيد</button></div>${pzOf(k)==='0'?'':`<h3>جائزة الحفظ (${riyal(PRIZE)})</h3><p class="mut">${PZ[pzOf(k)]}</p>${pzList(k)}${pzNext(k)?`<div class="top" style="margin-top:10px"><p class="mut">القادمة</p>${pzNext(k)}</div>`:''}`}${adjList(k,i)}<h3>ما استُلم حتى الآن: ${riyal(paid(k))}</h3>${payList(l,i)}<button data-a="x">إغلاق</button>`,k.id)}
// زيادة أو خصم يدوي، مع سبب اختياري
const adjList=(k,i)=>{const l=S.adj.filter(p=>p.kid===k.id).sort((a,b)=>b.at-a.at);return l.length?`<h3>التعديلات اليدوية</h3>${l.map(p=>`<div class="pl"><span><b class="${p.n>0?'up':'dn'}">${p.n>0?'زيادة':'خصم'} ${riyal(Math.abs(p.n))}</b><span class="mut">${full(p.date)}${p.w?'، '+esc(p.w):''}</span></span><button data-a="unadj" data-v="${p.id}" data-s="${i}">إلغاء</button></div>`).join('')}`:''};
function adjBox(i,g){const k=S.kids[i],b=balance(k);box(`<form id="af" data-v="${i}" data-g="${g}" style="padding:0"><h2>${g>0?'زيادة على رصيد':'خصم من رصيد'} ${esc(k.name)}</h2><p class="mut">الرصيد الآن: ${riyal(b)}</p><label>المبلغ بالريال<input id="an" type="number" inputmode="numeric" min="1" max="${g>0?1000:b}" step="1" value="1" required></label><label>السبب (اختياري)<input id="aw" maxlength="60" autocomplete="off"></label><button class="pri">${g>0?'زيادة':'خصم'}</button><button type="button" data-a="bal" data-v="${i}" style="margin:0">رجوع</button></form>`,k.id)}
function saveAdj(f){const i=+f.dataset.v,g=+f.dataset.g,k=S.kids[i],n=Math.min(g>0?1000:balance(k),Math.max(1,Math.round(+$('an').value||0)));if(n)S.adj.push({id:uid(),kid:k.id,date:now(),at:Date.now(),n:g*n,w:$('aw').value.trim()});save();payBox(i)}
const payList=(l,i)=>l.map(p=>`<div class="pl"><span><b>${riyal(p.n)}</b><span class="mut">${full(p.date)}</span></span><button data-a="unpay" data-v="${p.id}" data-s="${i}">إلغاء</button></div>`).join('')||'<p class="mut">لم يُسلَّم مبلغ بعد.</p>';
const doPay=k=>{const n=balance(k);if(n)S.pay.push({id:uid(),kid:k.id,date:now(),at:Date.now(),n})};

// ---- عدّاد الختم: ما بقي من البقرة إلى ما قبل نطاق المحفوظ، بمتوسط أسطر في اليوم ----
const AV=[1,2,3,4,5,6,7,8,10,12,15,20,22,30,45,60,75],avT=n=>(n===1?'سطر واحد':n===2?'سطران':N(n)+(n<11?' أسطر':' سطرًا'))+(n===15?' (صفحة)':n===30?' (صفحتان)':n>30&&n%15===0?' ('+N(n/15)+' صفحات)':n===5?' (ثلث صفحة)':n===8?' (نصف صفحة تقريبًا)':'');
function remain(k){const c={};S.mem.forEach(m=>{if(m.kid===k.id&&!m.fx&&m.s<k.from){const p=mpart(m);for(let a=p.a[1];a<=p.b[1];a++)c[m.s+'.'+a]=1}});let t=0;for(let s=1;s<k.from;s++)LINES[s-1].forEach((v,i,l)=>{if(!c[s+'.'+(i+1)])t+=v-(i?l[i-1]:0)});return t/10}
const plr=(n,a)=>n===1?a[0]:n===2?a[1]:N(n)+' '+(n%100>2&&n%100<11?a[2]:a[3]),dayT=n=>plr(n,['يوم واحد','يومان','أيام','يومًا']);
function period(n){const u=[[365,['سنة','سنتان','سنوات','سنة']],[30,['شهر','شهران','أشهر','شهرًا']],[7,['أسبوع','أسبوعان','أسابيع','أسبوعًا']],[1,['يوم','يومان','أيام','يومًا']]],o=[];for(const[d,a]of u){const c=Math.floor(n/d);if(c){o.push(plr(c,a));n-=c*d}if(o.length===2)break}return o.join(' و')}
function khatm(k){const L=remain(k);if(L<.05)return{done:true};const work=Math.ceil(L/(k.av||5)),days=Math.ceil(work*7/6);return{L,work,days,end:plus(now(),days)}} // الثلاثاء إجازة
const khT=k=>{const h=khatm(k);return h.done?'أتمّ حفظ القرآن كاملًا':`<b>${dayT(h.days)}</b> حتى الختم${h.days>13?' ('+period(h.days)+')':''}`};

// ---- التقارير ----
let rs='rev',rspan=7;
function daily(k,t){const o={},put=(d,n)=>o[d]=(o[d]||0)+n;if(t==='rev')history(k).forEach(r=>(r.pg?[r]:parts(r)).forEach(p=>{if(gOf(r,p.a[0]))put(r.date,lines(p)/15)}));
  else S.mem.forEach(m=>{if(m.kid!==k.id)return;if(t==='new'){if(!m.fx)put(m.date,lines(mpart(m))/15)}else Object.entries(m.d).forEach(([d,n])=>put(d,n))});return o}
const r1=n=>Math.round(n*10)/10,pgT=n=>{n=r1(n);return n===1?'صفحة':n===2?'صفحتان':N(n)+(Number.isInteger(n)&&n>2&&n<11?' صفحات':' صفحة')},rpT=n=>n===1?'مرة':n===2?'مرتان':N(n)+(n>2&&n<11?' مرات':' مرة');
const bars=(cols,mx)=>`<div class="ba">${cols.map(c=>`<div><small>${c.n?N(r1(c.n)):''}</small><i style="height:${c.n?Math.max(4,c.n/mx*100):1.5}px" class="${c.n?'':'z'}"></i><span class="${c.off?'of':''}">${c.l}</span></div>`).join('')}</div>`;
function repView(){const t=now(),T=[...SEC,['pay','الرصيد']],tabs=`<div class="tabs four">${T.map(([v,l])=>`<button data-a="rs" data-t="${v}" aria-pressed="${v===rs}" aria-selected="${v===rs}">${l}</button>`).join('')}</div>`;
  if(rs==='pay'){const tot=S.kids.reduce((a,k)=>a+balance(k),0);return tabs+`${now()<PAY0?`<p class="mut">يبدأ حساب الريالات ${full(PAY0)}.</p>`:''}${S.kids.map((k,i)=>`<section class="kid ${cls(k)}">${head2(k,i)}<p>استلم حتى الآن: <b>${riyal(paid(k))}</b></p>${balance(k)?`<button class="add" data-a="pay" data-v="${i}">سلّمت المبلغ (${riyal(balance(k))})</button>`:''}</section>`).join('')}${tot?`<button class="pri" data-a="payall" style="margin-top:20px">سلّمت الجميع: ${riyal(tot)}</button>`:''}<h3 style="margin-top:24px">سجل التسليم</h3>${S.pay.slice().sort((a,b)=>b.at-a.at).map(p=>`<div class="pl"><span><b>${esc(S.kids.find(k=>k.id===p.kid)?.name||'')}: ${riyal(p.n)}</b><span class="mut">${full(p.date)}</span></span><button data-a="unpay" data-v="${p.id}">إلغاء</button></div>`).join('')||'<p class="mut">لم يُسلَّم مبلغ بعد.</p>'}`}
  const tx=rs==='fix'?rpT:pgT,data=S.kids.map(k=>{const o=daily(k,rs),sum=(a,b)=>{let n=0;for(let i=a;i<=b;i++)n+=o[plus(t,-i)]||0;return n};
    const cols=rspan===7?R(0,6).map(i=>{const d=plus(t,i-6);return{n:o[d]||0,off:off(d,k),l:new Intl.DateTimeFormat('ar-EG',{weekday:'short'}).format(D(d))}}):R(0,7).map(i=>{const a=(7-i)*7;return{n:sum(a,a+6),l:new Intl.DateTimeFormat('ar-EG',{day:'numeric',month:'numeric'}).format(D(plus(t,-a-6)))}}),c=rspan===7?7:28;return{k,cols,cur:sum(0,c-1),prev:sum(c,2*c-1)}}),mx=Math.max(1,...data.flatMap(x=>x.cols.map(c=>c.n)));
  const cmp=x=>{const d=r1(x.cur-x.prev),w=rspan===7?'الأيام السبعة السابقة':'الأسابيع الأربعة السابقة';return!x.cur&&!x.prev?'لا يوجد تسجيل بعد':!d?'مثل '+w:`<b class="${d>0?'up':'dn'}">${d>0?'▲ زاد':'▼ نقص'} ${tx(Math.abs(d))}</b> عن ${w}`};
  return tabs+`<div class="sg"><button data-a="rspan" data-v="7" aria-pressed="${rspan===7}">آخر ٧ أيام</button><button data-a="rspan" data-v="56" aria-pressed="${rspan===56}">آخر ٨ أسابيع</button></div>${data.map(x=>`<section class="kid ${cls(x.k)}">${head2(x.k,S.kids.indexOf(x.k))}<p><b class="tt">${tx(x.cur)}</b> <span class="mut">${rspan===7?'في ٧ أيام':'في ٤ أسابيع'}</span></p><p class="mut">${cmp(x)}</p>${bars(x.cols,mx)}${rs==='new'?`<p class="kh">${khT(x.k)}${khatm(x.k).done?'':`<br><span class="mut">بقي ${pgT(Math.max(.1,remain(x.k)/15))}، بمعدل ${avT(x.k.av||5)} في اليوم. الختم المتوقع في ${new Intl.DateTimeFormat('ar-EG',{month:'long',year:'numeric'}).format(D(khatm(x.k).end))}</span>`}</p>`:''}</section>`).join('')}${rs==='rev'?`<h3 style="margin-top:24px">عدد مرات كل سورة</h3>${suView()}`:''}`}

// ---- وردي: خمسة أجزاء من السبت إلى الخميس، والجمعة للصلاة على النبي ﷺ ----
const wi=d=>(D(d).getDay()+1)%7,sat=d=>plus(d,-wi(d)),jz=i=>R(i*5+1,i*5+5),ME0='2026-12-26';
const week=d=>{const o={};R(0,6).forEach(i=>{const x=plus(sat(d),i);(S.me.j[x]||[]).forEach(j=>o[j]=x)});return o};
const juz=j=>{const a=RUBS[(j-1)*8],z=RUBS[j*8-1];return{l:SURAHS[a[0]-1][0]+(a[1]>1?' '+N(a[1]):''),p:N(a[2])+'–'+N(z[3])}};
const khatmat=()=>[...new Set(Object.keys(S.me.j).map(sat))].filter(w=>Object.keys(week(w)).length===30).length;
const jb=(j,w,dis)=>{const x=juz(j);return`<button class="${w[j]?'on':''}" data-a="jz" data-v="${j}" aria-pressed="${!!w[j]}" ${dis?'disabled':''}><b>${w[j]?'✓ ':''}الجزء ${N(j)}</b><small>${x.l}</small><small>ص ${x.p}</small></button>`};
function meView(){const t=now(),i=wi(date),w=week(date),n=Object.keys(w).length,fut=date>t,miss=fut?[]:R(0,Math.min(i,6)-1).filter(x=>plus(sat(date),x)>=ME0).flatMap(jz).filter(j=>!w[j]||w[j]===date),
    cols=R(0,5).map(x=>({n:jz(x).filter(j=>w[j]).length,l:new Intl.DateTimeFormat('ar-EG',{weekday:'short'}).format(D(plus(sat(date),x)))}));
  const q=S.me.q[date]||0,all=Object.values(S.me.q).reduce((a,b)=>a+b,0),pq=S.me.q[plus(date,-7)]||0;
  return`<section class="kc me">${i===6?`<div style="text-align:center;padding-top:18px"><h2>الصلاة على النبي ﷺ</h2><p style="font-size:20px;margin-top:8px">اللهم صلِّ وسلِّم على نبينا محمد</p>${fut?'<p class="mut">لم يأتِ هذا اليوم بعد.</p>':`<button id="tap" class="er qt" data-a="q" data-v="1" aria-label="أضف مرة"><span id="qn">${N(q)}</span><small>اضغط بعد كل صلاة</small></button><div class="three"><button data-a="q" data-v="-1">إنقاص ${N(1)}</button><button data-a="q" data-v="10">زيادة ${N(10)}</button><button data-a="q" data-v="100">زيادة ${N(100)}</button></div><p class="mut" style="margin-top:12px">الجمعة الماضية: ${N(pq)}، والمجموع: <span id="qa">${N(all)}</span></p>`}</div>`
    :`<div class="rh"><b>${jz(i).every(j=>w[j])?'✓ ':''}وردك: من الجزء ${N(i*5+1)} إلى ${N(i*5+5)}</b></div><div class="su">${jz(i).map(j=>jb(j,w,fut)).join('')}</div>${fut||jz(i).every(j=>w[j])?'':'<button class="lnk" data-a="jall">قرأت الخمسة كلها</button>'}`}
  ${miss.length?`<div class="rh"><b>بقي من الأيام السابقة</b><span class="mut">إذا قرأت جزءًا منها اليوم فاضغط عليه</span></div><div class="su">${miss.map(j=>jb(j,w,false)).join('')}</div>`:''}
  <div class="rh" style="margin-top:26px"><b>هذا الأسبوع: ${N(n)} من ${N(30)} جزءًا</b></div><div class="s1"><i style="width:${n/30*100}%"></i></div>${bars(cols,5)}<p class="mut" style="margin-top:10px">الختمات المكتملة: ${N(khatmat())}</p></section>`}
const extraActs={
  bal:v=>payBox(+v),pay:v=>{doPay(S.kids[v]);save();if($('d').open)payBox(+v);else render()},payall:()=>{S.kids.forEach(doPay);save();render()},
  adj:(v,g,t)=>adjBox(+v,+t),unadj:(v,g,t,b)=>{S.adj=S.adj.filter(p=>p.id!==v);save();payBox(+b.dataset.s)},
  unpay:(v,g,t,b)=>{S.pay=S.pay.filter(p=>p.id!==v);save();if(b.dataset.s)payBox(+b.dataset.s);else render()},
  rs:(v,g,t)=>{rs=t;render();scrollTo(0,0)},rspan:v=>{rspan=+v;render()},
  jz:v=>{const j=+v,w=week(date);if(w[j])S.me.j[w[j]]=S.me.j[w[j]].filter(x=>x!==j);else(S.me.j[date]??=[]).push(j);save();render()},
  jall:()=>{const w=week(date);jz(wi(date)).forEach(j=>{if(!w[j])(S.me.j[date]??=[]).push(j)});save();render()},
  q:v=>{S.me.q[date]=Math.max(0,(S.me.q[date]||0)+ +v);save();$('qn').textContent=N(S.me.q[date]);$('qa').textContent=N(Object.values(S.me.q).reduce((a,b)=>a+b,0));try{navigator.vibrate?.(12)}catch{}}};
const extraOk=(x,day)=>{const I=(n,b)=>Number.isInteger(n)&&n>=0&&n<=b;return x.pay.every(p=>I(p.n,1e6)&&day(p.date)&&Number.isFinite(p.at)&&/^k\d$/.test(p.kid)&&/^[a-z0-9]+$/.test(p.id))&&Object.entries(x.me.j).every(([d,l])=>day(d)&&l.every(j=>I(j,30)&&j))&&Object.entries(x.me.q).every(([d,n])=>day(d)&&I(n,1e7))&&x.kids.every(k=>k.av===undefined||AV.includes(k.av))&&x.adj.every(p=>Number.isInteger(p.n)&&Math.abs(p.n)<1e6&&day(p.date)&&Number.isFinite(p.at)&&/^k\d$/.test(p.kid)&&/^[a-z0-9]+$/.test(p.id)&&typeof p.w==='string')&&x.mem.every(m=>(m.t===undefined||I(m.t,1000)&&m.t>0)&&(m.h===undefined||m.h===0||m.h===1))&&x.kids.every(k=>(k.fg===undefined||I(k.fg,1000)&&k.fg>0)&&(k.fa===undefined||k.fa===0||k.fa===1)&&Object.entries(k.fh||{}).every(([d,n])=>day(d)&&I(n,1000)&&n))&&x.kids.every(k=>k.pz===undefined||Object.hasOwn(PZ,k.pz))&&x.mem.every(m=>m.o===undefined||m.o===0||m.o===1)&&x.kids.every(k=>k.one===undefined||k.one===0||k.one===1)&&x.kids.every(k=>k.gr===undefined||GRADES.some(g=>g[0]===k.gr))&&x.mem.every(m=>m.av===undefined||AV.includes(m.av))};
