'use strict';
// الإجازات والاختبارات ورمضان. تقويم أم القرى قد يسبق الرؤية أو يتأخر يومًا، فيُضبط من الإعدادات.
// اختبارات المدارس من التقويم السنوي ٢٠٢٦/٢٠٢٧ بحسب الصف. g: مجموعة الصفوف، s: أول يوم يسري فيه.
const GRADES=[['9','الصفوف ١ إلى ٩'],['11','الصف ١٠ أو ١١'],['12','الصف ١٢'],['no','ليس في المدرسة']],gradeOf=k=>k.gr||'9';
const MID='منتصف الفصل الثاني',END='نهاية الفصل الثاني';
const EXAMS=[['9',MID,'2027-03-22','2027-03-30'],['11',MID,'2027-03-21','2027-03-30'],['9',END,'2027-06-03','2027-06-14'],['11',END,'2027-06-03','2027-06-15'],['12',END,'2027-06-01','2027-06-17']]
  .map(([g,l,from,to])=>({g,l,from,to,s:'2026-12-27'}));
const hf=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{day:'numeric',month:'numeric',year:'numeric'}),hc={},mc={};
const hij=d=>hc[d]??=(p=>({y:+p.year,m:+p.month,d:+p.day}))(Object.fromEntries(hf.formatToParts(D(d)).map(p=>[p.type,p.value])));
function month1(y,m){const key=y+'-'+m;return mc[key]??=(()=>{const t='2026-12-26',h=hij(t),g=plus(t,Math.round(((y-h.y)*12+m-h.m)*29.53)-h.d+1);for(let i=-4;i<5;i++){const x=plus(g,i),z=hij(x);if(z.y===y&&z.m===m&&z.d===1)return x}return g})()}
const hstart=(y,m)=>plus(month1(y,m),S.hs[y+'-'+m]||0);
const near=(d,f)=>{const y=hij(d).y;return[y-1,y,y+1].some(f)};
const ramadan=d=>near(d,y=>d>=hstart(y,9)&&d<hstart(y,10));
const EID=[['عيد الفطر',10,0],['عيد الأضحى',12,9]];
const eid=d=>EID.find(([,m,o])=>near(d,y=>{const s=plus(hstart(y,m),o);return d>=s&&d<=plus(s,2)}))?.[0];
// الاختبارات والإجازات المضافة: تسري من يوم إضافتها، فلا تغيّر ريالات الأيام الماضية
const hols=()=>[...EXAMS.map(x=>({...x,t:'exam'})),...S.hol],mineH=(x,k,d)=>(x.g?!!k&&!k.ty&&x.g===gradeOf(k):!x.kid||x.kid===k?.id)&&d>=x.s;
function offName(d,k){const e=eid(d);if(e)return'إجازة '+e;if(D(d).getDay()===REST)return'إجازة الثلاثاء';const x=hols().find(x=>d>=x.from&&d<=x.to&&mineH(x,k,d));return x?x.t==='exam'?'إجازة اختبارات':'إجازة':''}
// قبل الاختبارات بأسبوعين: مراجعة وتثبيت، وقبلها بأسبوع: مراجعة فقط
function before(k,d){const x=hols().filter(x=>x.t==='exam'&&mineH(x,k,d)&&d<x.from&&d>=plus(x.from,-14)).sort((a,b)=>a.from<b.from?-1:1)[0];return x?Math.round((D(x.from)-D(d))/864e5):0}
const allowed=(k,d)=>{if(k.ty)return['rev'];const n=before(k,d);return!n?['rev','new','fix']:n<=7?['rev']:['rev','fix']};
const dayNote=(k,d)=>{if(k.ty)return'';const n=before(k,d),l=[];if(n)l.push(`الاختبارات بعد ${dayT(n)}: ${n<=7?'مراجعة فقط':'مراجعة وتثبيت دون جديد'}`);if(d>=PAY0&&ramadan(d))l.push('رمضان: قسم واحد له ريال');return l.map(x=>`<p class="nt">${x}</p>`).join('')};
const dm=d=>new Intl.DateTimeFormat('ar-EG',{weekday:'long',day:'numeric',month:'long'}).format(D(d));
const HM=[['رمضان',9,0],['عيد الفطر',10,0],['عيد الأضحى',12,9]];
function calView(){const t=now(),y=hij(t).y,who=x=>x.g?S.kids.filter(k=>!k.ty&&gradeOf(k)===x.g).map(k=>k.name).join('، '):x.kid?S.kids.find(k=>k.id===x.kid)?.name||'':'الجميع';
  return`<h2>الإجازات والاختبارات</h2>${hols().sort((a,b)=>a.from<b.from?-1:1).filter(x=>x.to>=t&&who(x)).map(x=>`<div class="pl"><span><b>${x.t==='exam'?'اختبارات'+(x.l?' '+x.l:''):'إجازة'}: ${esc(who(x))}</b><span class="mut">${x.from===x.to?dm(x.from):'من '+dm(x.from)+' إلى '+dm(x.to)}${x.t==='exam'?`<br>دون جديد من ${dm(plus(x.from,-14))}<br>مراجعة فقط من ${dm(plus(x.from,-7))}`:''}</span></span>${S.hol.includes(x)?`<button data-a="unhol" data-v="${x.id}">حذف</button>`:''}</div>`).join('')||'<p class="mut">لا توجد اختبارات أو إجازات قادمة مضافة.</p>'}
  <button data-a="hol">أضف اختبارات أو إجازة</button><h3>رمضان والعيدان</h3><p class="mut">أول ثلاثة أيام من كل عيد إجازة. إذا اختلفت الرؤية فاضبط اليوم هنا.</p>${HM.map(([l,m,o])=>{const g=[y,y+1].find(v=>plus(hstart(v,m),o+(m===9?29:2))>=t),kk=g+'-'+m,v=S.hs[kk]||0;return`<label>${l}: ${dm(plus(hstart(g,m),o))}<select id="hs${m}" data-h="${kk}">${opt([-1,0,1],v,x=>x<0?'أبكر بيوم':x?'أبعد بيوم':'بحسب التقويم')}</select></label>`}).join('')}`}
const holBox=()=>box(`<form id="hf" style="padding:0"><h2>إضافة اختبارات أو إجازة</h2>${sel('ht','النوع','<option value="exam">اختبارات</option><option value="off">إجازة</option>')}${sel('hk','لمن','<option value="">الجميع</option>'+S.kids.map(k=>`<option value="${k.id}">${esc(k.name)}</option>`).join(''))}<div class="two"><label>أول يوم<input type="date" id="h1" required min="${now()}"></label><label>آخر يوم<input type="date" id="h2" required min="${now()}"></label></div><p class="mut">الاختبارات: أيامها إجازة، وقبلها بأسبوع مراجعة فقط، وقبلها بأسبوعين دون جديد.</p><button class="pri">إضافة</button><button type="button" data-a="x" style="margin:0">إلغاء</button></form>`);
function saveHol(){const from=$('h1').value,b=$('h2').value,to=b<from?from:b;S.hol.push({id:uid(),t:$('ht').value,kid:$('hk').value,from,to,s:now()});save();shut()}
document.addEventListener('change',e=>{const k=e.target.dataset?.h;if(k){S.hs[k]=+e.target.value;save();$('cal').innerHTML=calView();$(e.target.id)?.focus()}});
const calOk=(x,day)=>x.hol.every(h=>['exam','off'].includes(h.t)&&(h.kid===''||/^k\d$/.test(h.kid))&&day(h.from)&&day(h.to)&&day(h.s)&&/^[a-z0-9]+$/.test(h.id))&&Object.entries(x.hs).every(([k,v])=>/^\d{4}-\d\d?$/.test(k)&&[-1,0,1].includes(v));
