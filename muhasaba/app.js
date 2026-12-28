'use strict';
/* ============ محاسبة — متابعة العبادات اليومية ============ */
const LS_KEY = 'muhasaba.v2';
const VERSION = '1.1';
const AR_DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const AR_DAYS_SHORT = ['أحد','اثن','ثلا','أرب','خمي','جمع','سبت'];
const DEFAULT_TIMES = { fajr:'04:56', sunrise:'06:18', dhuhr:'11:35', asr:'14:32', maghrib:'16:52', isha:'18:22' };
const PRAYERS = [
  {k:'fajr', n:'الفجر'}, {k:'dhuhr', n:'الظهر'}, {k:'asr', n:'العصر'},
  {k:'maghrib', n:'المغرب'}, {k:'isha', n:'العشاء'}
];
const SUNAN = [
  {k:'s_fajr', n:'سنة الفجر', s:'ركعتان قبل الفريضة'},
  {k:'s_dhuhr_pre', n:'سنة الظهر القبلية', s:'أربع ركعات'},
  {k:'s_dhuhr_post', n:'سنة الظهر البعدية', s:'ركعتان'},
  {k:'s_maghrib', n:'سنة المغرب', s:'ركعتان بعد الفريضة'},
  {k:'s_isha', n:'سنة العشاء', s:'ركعتان بعد الفريضة'},
  {k:'witr', n:'الوتر', s:'آخر الليل'}
];
const CITIES = [
  {n:'الدوحة', lat:25.2854, lon:51.5310},
  {n:'الريان', lat:25.2919, lon:51.4244},
  {n:'الوكرة', lat:25.1659, lon:51.6034},
  {n:'أم صلال', lat:25.4167, lon:51.4000},
  {n:'الخور', lat:25.6839, lon:51.5058},
  {n:'مدينة الشمال', lat:26.1158, lon:51.2150},
  {n:'مسيعيد', lat:24.9917, lon:51.5500},
  {n:'دخان', lat:25.4167, lon:50.7833}
];


/* ---------- أحاديث وأقوال (مصادرها مذكورة) ---------- */
const QUOTES = {
  prayers: [
    {t:'مَن صلّى الصبحَ فهو في ذمّةِ الله', s:'رواه مسلم'},
    {t:'مَن صلّى البَردَينِ دخلَ الجنّة', s:'متفق عليه'},
    {t:'أقربُ ما يكونُ العبدُ من ربّه وهو ساجد', s:'رواه مسلم'},
    {t:'الصلواتُ الخمسُ، والجمعةُ إلى الجمعةِ، كفّارةٌ لما بينهنّ ما لم تُغْشَ الكبائر', s:'رواه مسلم'}
  ],
  sunan: [
    {t:'مَن صلّى اثنتَي عشرةَ ركعةً في يومٍ وليلةٍ بُنيَ له بيتٌ في الجنّة', s:'رواه مسلم'},
    {t:'ركعتا الفجرِ خيرٌ من الدنيا وما فيها', s:'رواه مسلم'},
    {t:'عن عبد الله بن مغفّل رضي الله عنه، أن النبي ﷺ قال: بين كلِّ أذانينِ صلاة، بين كلِّ أذانينِ صلاة، ثم قال في الثالثة: لمن شاء', s:'متفق عليه'}
  ],
  adhkar: [
    {t:'مَن قال: سبحان الله وبحمده، في يومٍ مئةَ مرة، حُطّت خطاياه وإن كانت مثل زبد البحر', s:'متفق عليه'},
    {t:'كلمتانِ خفيفتانِ على اللسان، ثقيلتانِ في الميزان، حبيبتانِ إلى الرحمن: سبحان الله وبحمده، سبحان الله العظيم', s:'متفق عليه'},
    {t:'مَن قال: لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، في يومٍ مئةَ مرة، كانت له عدلَ عشرِ رقاب', s:'متفق عليه'},
    {t:'إذا أخذتَ مضجعَك فتوضّأ وضوءَك للصلاة ثم اضطجع على شقّك الأيمن', s:'متفق عليه'},
    {t:'قال الحسن البصري: ابنَ آدم، إنما أنت أيام، كلما مضى يومٌ ذهب بعضُك', s:'حلية الأولياء لأبي نعيم'}
  ],
  nawafil: [
    {t:'عن أبي هريرة رضي الله عنه قال: أوصاني خليلي ﷺ بثلاث: صيام ثلاثة أيام من كل شهر، وركعتي الضحى، وأن أوتر قبل أن أنام', s:'متفق عليه'},
    {t:'مَن صام يومًا في سبيل الله بعّد الله وجهه عن النار سبعين خريفًا', s:'متفق عليه'},
    {t:'صلاةُ الأوّابين حين تَرمَضُ الفِصال', s:'رواه مسلم'}
  ],
  quran: [
    {t:'مَن قرأ حرفًا من كتاب الله فله به حسنة', s:'رواه الترمذي'},
    {t:'خيركم من تعلّم القرآن وعلّمه', s:'رواه البخاري'},
    {t:'مَن سلك طريقًا يبتغي فيه علمًا سهّل الله له طريقًا إلى الجنة', s:'رواه مسلم'},
    {t:'ما اجتمع قومٌ في بيتٍ من بيوت الله يتلون كتاب الله ويتدارسونه بينهم إلا نزلت عليهم السكينة', s:'رواه مسلم'},
    {t:'قال عبد الله بن مسعود: كان الرجلُ منّا إذا تعلّم عشرَ آياتٍ لم يجاوزهنّ حتى يعرف معانيهنّ والعملَ بهنّ', s:'إسناده صحيح'}
  ],
  qiyam: [
    {t:'عن عائشة رضي الله عنها: كان النبي ﷺ يقوم من الليل حتى تتفطّر قدماه', s:'متفق عليه'},
    {t:'أفضلُ الصلاةِ بعد المفروضةِ صلاةُ الليل', s:'رواه مسلم'},
    {t:'مَن قام رمضانَ إيمانًا واحتسابًا غُفر له ما تقدّم من ذنبه', s:'متفق عليه'}
  ],
  custom: [
    {t:'أحبُّ الأعمالِ إلى الله أدومُها وإن قلّ', s:'متفق عليه'},
    {t:'بادِروا بالأعمالِ فتنًا كقِطَعِ الليلِ المظلم', s:'رواه مسلم'},
    {t:'اتقِ الله حيثما كنت، وأتبع السيئةَ الحسنةَ تمحُها، وخالقِ الناسَ بخلقٍ حسن', s:'رواه الترمذي'},
    {t:'قال عمر بن الخطاب: حاسبوا أنفسَكم قبل أن تُحاسَبوا، وزِنوا أنفسَكم قبل أن تُوزَنوا', s:'مصنف ابن أبي شيبة'}
  ]
};
function quoteFor(group){
  const list = QUOTES[group] || QUOTES.custom;
  const d = new Date();
  const idx = (d.getFullYear()*372 + d.getMonth()*31 + d.getDate()) % list.length;
  return list[idx];
}
let AUDIO = {};
function quoteIdx(group){
  const list = QUOTES[group] || QUOTES.custom;
  const d = new Date();
  return (d.getFullYear()*372 + d.getMonth()*31 + d.getDate()) % list.length;
}
function audioSrcIdx(group,i){
  const have = AUDIO[group] || [];
  return have.indexOf(i)>=0 ? 'sawt/'+group+'-'+i+'.mp3?v=2' : null;
}
function audioSrc(group){
  const i = quoteIdx(group);
  const have = AUDIO[group] || [];
  return have.indexOf(i)>=0 ? 'sawt/'+group+'-'+i+'.mp3?v=2' : null;
}
function quoteLine(group){
  const q = quoteFor(group);
  const src = audioSrc(group);
  return '<div class="quote">«'+q.t+'» <span>'+q.s+'</span>'+
    (src? ' <button class="pill" data-t="play" data-v="'+src+'">اسمع الفضل</button>' : '')+'</div>';
}
function loadAudio(){
  fetch('sawt/manifest.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>{ AUDIO=j||{}; render(); }).catch(()=>{});
}

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const pad2 = n => String(n).padStart(2,'0');
const keyOf = d => d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
const parseKey = k => { const a=k.split('-').map(Number); return new Date(a[0],a[1]-1,a[2]); };
const addDays = (d,n) => { const x=new Date(d); x.setDate(x.getDate()+n); return x; };
const todayKey = () => keyOf(new Date());
const nowMin = () => { const d=new Date(); return d.getHours()*60+d.getMinutes(); };
const toMin = t => { const a=String(t).split(':'); return (+a[0])*60+(+a[1]); };
const plusMin = (t,n) => { let m=(toMin(t)+n)%1440; if(m<0)m+=1440; return pad2(Math.floor(m/60))+':'+pad2(m%60); };
const fmt12 = t => { const a=String(t).split(':'); let h=+a[0]; const m=a[1]; const ap=h<12?'ص':'م'; h=h%12; if(h===0)h=12; return h+':'+m+' '+ap; };
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function hijri(d){
  try{
    return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'long',year:'numeric'}).format(d);
  }catch(e){ return ''; }
}
function hijriParts(d){
  try{
    const p=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn',{day:'numeric',month:'numeric'}).formatToParts(d);
    const o={}; p.forEach(x=>o[x.type]=x.value); return {day:+o.day, month:+o.month};
  }catch(e){ return {day:0,month:0}; }
}
function greg(d){ return d.getDate()+' '+['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][d.getMonth()]; }

/* ---------- state ---------- */
function defaultState(){
  return {
    v: 2,
    settings: {
      name: '',
      city: {n:'الدوحة', lat:25.2854, lon:51.5310},
      quranTarget: 5,
      quranUnit: 'juz',
      kitabSince: todayKey(),
      custom: [],
      reminders: {
        enabled: true,
        morning:{on:true, off:30},
        duha:{on:true, off:25},
        quran:{on:true, at:'07:30'},
        tafsir:{on:true, at:'20:30'},
        lecture:{on:true, at:'21:00'},
        kitab:{on:true, at:'22:00'},
        evening:{on:true, off:30},
        sleep:{on:true, off:60},
        fast:{on:true, off:90},
        adhan:{on:false}
      }
    },
    days: {}, times: {}, ac: {}, notified: {}
  };
}
let state = defaultState();
function load(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(raw){
      const s = JSON.parse(raw);
      const d = defaultState();
      state = Object.assign({}, d, s);
      state.settings = Object.assign({}, d.settings, s.settings||{});
      state.settings.reminders = Object.assign({}, d.settings.reminders, (s.settings||{}).reminders||{});
      state.settings.city = Object.assign({}, d.settings.city, (s.settings||{}).city||{});
      if(!Array.isArray(state.settings.custom)) state.settings.custom=[];
      if(!state.settings.quranUnit){ state.settings.quranUnit='juz'; state.settings.quranTarget=5; }
      if(!state.settings.kitabSince) state.settings.kitabSince=todayKey();
      ['days','times','ac','notified'].forEach(k=>{ if(!state[k]||typeof state[k]!=='object') state[k]={}; });
    }
  }catch(e){ console.warn('load failed', e); }
}
function save(){
  try{ localStorage.setItem(LS_KEY, JSON.stringify(state)); }
  catch(e){ toast('تعذر الحفظ على الجهاز'); }
}
function newDay(){
  return { fajr:0,dhuhr:0,asr:0,maghrib:0,isha:0, jam:{},
    s_fajr:0,s_dhuhr_pre:0,s_dhuhr_post:0,s_maghrib:0,s_isha:0,witr:0,
    morning:0,evening:0,sleep:0, duha:0, qiyam:0, fast:0, fastSkip:0,
    qpages:0, tafsir:0, lecture:0, lectureTitle:'', kitab:0, salawat:0, tak:{} };
}
function day(k){
  if(!state.days[k]) state.days[k] = newDay();
  const d = state.days[k];
  const base = newDay();
  for(const key in base) if(d[key]===undefined) d[key]=base[key];
  if(!d.jam || typeof d.jam!=='object') d.jam={};
  if(!d.tak || typeof d.tak!=='object') d.tak={};
  return d;
}
function hasData(k){ return !!state.days[k]; }

/* ---------- خطة الختمة: السبت ١-٥ … الخميس ٢٦-٣٠، والجمعة للصلاة على النبي ---------- */
function rngStr(a,b){ return String.fromCharCode(0x2066)+a+'–'+b+String.fromCharCode(0x2069); }
function quranPlan(d){
  const map = {6:0, 0:1, 1:2, 2:3, 3:4, 4:5, 5:-1};
  const idx = map[d.getDay()];
  if(idx < 0) return null;
  const t = state.settings.quranTarget || 5;
  return { idx: idx, start: idx*t+1, end: idx*t+t };
}

/* ---------- scoring ---------- */
function score(k){
  if(!state.days[k]) return null;
  const d = day(k); let got=0, tot=0;
  PRAYERS.forEach(p=>{ tot+=8; if(d[p.k]) got+=8; tot+=1; if(d.tak && d.tak[p.k]) got+=1; });
  SUNAN.forEach(s=>{ tot+=2.5; if(d[s.k]) got+=2.5; });
  ['morning','evening','sleep'].forEach(a=>{ tot+=5; if(d[a]) got+=5; });
  tot+=5; if(d.duha) got+=5;
  tot+=5; if(d.qiyam) got+=5;
  (state.settings.custom||[]).forEach(c=>{ tot+=5; if(d['c_'+c.id]) got+=5; });
  if(!d.fastSkip){ tot+=5; if(d.fast) got+=5; }
  const plan = quranPlan(parseKey(k));
  tot+=10;
  if(plan){ if((d.qpages||0) >= (state.settings.quranTarget||5)) got+=10; }
  else { if(d.salawat) got+=10; }
  tot+=5; if(d.tafsir) got+=5;
  tot+=5; if(d.lecture) got+=5;
  const since = state.settings.kitabSince;
  if(!since || k >= since){ tot+=5; if(d.kitab) got+=5; }
  return tot? Math.round(got/tot*100) : 0;
}
function streak(){
  let n=0; let cur=new Date();
  const ts=score(todayKey());
  if(ts!==null && ts<60) cur=addDays(cur,-1);
  for(let i=0;i<400;i++){
    const s=score(keyOf(cur));
    if(s!==null && s>=60){ n++; cur=addDays(cur,-1); } else break;
  }
  return n;
}
function daysTracked(){ return Object.keys(state.days).filter(k=>{ const s=score(k); return s!==null && s>0; }).length; }

/* ---------- prayer times ---------- */
const timeFail={};
async function fetchTimes(k){
  if(state.times[k]) return state.times[k];
  const c = state.settings.city, d = parseKey(k);
  const url = 'https://api.aladhan.com/v1/timings/'+pad2(d.getDate())+'-'+pad2(d.getMonth()+1)+'-'+d.getFullYear()
    + '?latitude='+c.lat+'&longitude='+c.lon+'&method=10';
  try{
    const r = await fetch(url, {cache:'no-store'});
    const j = await r.json();
    const t = j && j.data && j.data.timings;
    if(!t) throw new Error('no timings');
    const cut = v => String(v).slice(0,5);
    state.times[k] = { fajr:cut(t.Fajr), sunrise:cut(t.Sunrise), dhuhr:cut(t.Dhuhr),
      asr:cut(t.Asr), maghrib:cut(t.Maghrib), isha:cut(t.Isha) };
    delete timeFail[k];
    save();
    return state.times[k];
  }catch(e){
    timeFail[k]=true;
    return state.times[k] || null;
  }
}
function timesFor(k){ return state.times[k] || DEFAULT_TIMES; }

/* ---------- reminders ---------- */
function schedule(k){
  const t = timesFor(k), R = state.settings.reminders, out=[];
  out.push({key:'morning', label:'أذكار الصباح', group:'adhkar', time:plusMin(t.fajr, R.morning.off), on:R.morning.on, hint:'بعد الفجر بـ'+R.morning.off+' د'});
  out.push({key:'duha', label:'صلاة الضحى', group:'nawafil', time:plusMin(t.sunrise, R.duha.off), on:R.duha.on, hint:'بعد الشروق بـ'+R.duha.off+' د'});
  const pl=quranPlan(parseKey(k));
  out.push({key:'quran', label: pl? ('ورد القرآن — الجزء '+rngStr(pl.start,pl.end)) : 'الصلاة على النبي ﷺ', group:'quran', time:R.quran.at, on:R.quran.on, hint:'وقت ثابت'});
  out.push({key:'tafsir', label:'ربع تفسير', group:'quran', time:R.tafsir.at, on:R.tafsir.on, hint:'وقت ثابت'});
  out.push({key:'lecture', label:'سماع محاضرة', group:'quran', time:R.lecture.at, on:R.lecture.on, hint:'وقت ثابت'});
  const K = R.kitab || {on:false, at:'22:00'};
  out.push({key:'kitab', label:'قراءة كتاب', group:'quran', time:K.at, on:K.on, hint:'وقت ثابت'});
  out.push({key:'evening', label:'أذكار المساء', group:'adhkar', time:plusMin(t.asr, R.evening.off), on:R.evening.on, hint:'بعد العصر بـ'+R.evening.off+' د'});
  out.push({key:'sleep', label:'أذكار النوم', group:'adhkar', time:plusMin(t.isha, R.sleep.off), on:R.sleep.on, hint:'بعد العشاء بـ'+R.sleep.off+' د'});
  out.push({key:'fast', label:'تذكير صيام الغد', group:'nawafil', time:plusMin(t.maghrib, R.fast.off), on:R.fast.on, hint:'بعد المغرب بـ'+R.fast.off+' د'});
  if(R.adhan && R.adhan.on){
    PRAYERS.forEach(p=>out.push({key:'adhan_'+p.k, label:'أذان '+p.n, time:t[p.k], on:true, hint:'وقت الأذان'}));
  }
  return out.sort((a,b)=>toMin(a.time)-toMin(b.time));
}
function nextReminder(){
  if(!state.settings.reminders.enabled) return null;
  const k=todayKey(), n=nowMin();
  const s=schedule(k).filter(r=>r.on && toMin(r.time)>n);
  return s.length? s[0] : null;
}
let lastNotified={};
function tick(){
  if(!state.settings.reminders.enabled) return;
  const k=todayKey();
  if(!state.notified[k]) state.notified[k]={};
  const n=nowMin();
  schedule(k).forEach(r=>{
    if(!r.on) return;
    if(toMin(r.time) > n) return;
    if(n - toMin(r.time) > 45) return;            /* لا تنبيه متأخر أكثر من ٤٥ دقيقة */
    if(state.notified[k][r.key]) return;
    state.notified[k][r.key]=1; save();
    notify(r);
  });
}
function silentCatchUp(){
  /* عند أول فتح في اليوم: لا ننبّه على أوقات فاتت قبل أكثر من ٤٥ دقيقة */
  const k=todayKey(), n=nowMin();
  if(!state.notified[k]) state.notified[k]={};
  schedule(k).forEach(r=>{
    if(!r.on) return;
    if(n - toMin(r.time) > 45) state.notified[k][r.key]=1;
  });
  save();
}
function notify(r){
  const q=quoteFor(r.group||'custom');
  let lbl=r.label;
  if(r.key==='lecture'){ const lt=(state.days[todayKey()]||{}).lectureTitle; if(lt) lbl='سماع محاضرة: «'+lt+'»'; }
  const body = 'حان وقت '+lbl+' — «'+q.t.slice(0,90)+'»';
  toast(body);
  try{
    if(window.Notification && Notification.permission==='granted'){
      if(navigator.serviceWorker && navigator.serviceWorker.ready){
        navigator.serviceWorker.ready.then(reg=>reg.showNotification('محاسبة',{body:body, icon:'icon-192.png', badge:'icon-192.png', tag:r.key}));
      } else {
        new Notification('محاسبة',{body:body, icon:'icon-192.png'});
      }
    }
  }catch(e){}
}
function toast(msg){
  const el=$('#toast'); if(!el) return;
  el.textContent=msg; el.classList.add('show');
  clearTimeout(el._t); el._t=setTimeout(()=>el.classList.remove('show'), 3200);
}

/* ---------- header ---------- */
function renderHeader(){
  const k=todayKey(), pct=score(k)||0, st=streak(), nr=nextReminder();
  const d=new Date();
  const R=28, C=2*Math.PI*R, dash=C*(pct/100);
  const name = (state.settings.name||'').trim();
  $('#hdr').innerHTML =
    '<div class="hrow">'+
      '<div class="brand"><h1>محاسبة</h1>'+
        '<div class="sub">'+(name? name+' · ':'')+hijri(d)+' · '+AR_DAYS[d.getDay()]+'</div></div>'+
      '<div class="ringwrap">'+
        '<svg width="74" height="74" viewBox="0 0 74 74">'+
          '<circle cx="37" cy="37" r="'+R+'" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="7"/>'+
          '<circle cx="37" cy="37" r="'+R+'" fill="none" stroke="#e2c477" stroke-width="7" stroke-linecap="'+(pct>0?'round':'butt')+'" stroke-dasharray="'+dash+' '+C+'"/>'+
        '</svg>'+
        '<div class="ringtxt">'+pct+'%<small>اليوم</small></div>'+
      '</div>'+
    '</div>'+
    '<div class="streakbar">'+
      '<span class="chip gold">'+(st===0?'لا سلسلة بعد':'سلسلة '+st+' '+(st===1?'يوم':st===2?'يومان':st<=10?'أيام':'يومًا'))+'</span>'+
      '<span class="chip">'+daysTracked()+' يوم مُسجَّل</span>'+
      (nr? '<span class="chip">التالي: '+nr.label+' '+fmt12(nr.time)+'</span>' : '<span class="chip">انتهت تذكيرات اليوم</span>')+
    '</div>';
}

/* ---------- today view ---------- */
function rowTick(o){
  return '<div class="row'+(o.on?' done':'')+'">'+
    '<button class="tick'+(o.on?' on':'')+'" data-t="'+o.t+'" data-k="'+o.k+'" aria-label="'+o.label+'">✓</button>'+
    '<div class="lbl"><b>'+o.label+'</b>'+(o.sub?'<small>'+o.sub+'</small>':'')+'</div>'+
    (o.extra||'')+'</div>';
}
function viewToday(){
  const k=todayKey(), d=day(k), t=timesFor(k);
  const hasNet = !!state.times[k] && !timeFail[k];
  const pct=score(k)||0;
  const np = PRAYERS.filter(p=>toMin(t[p.k])>nowMin())[0];
  const jh=hijriParts(addDays(new Date(),1));
  const tomorrow=new Date(); tomorrow.setDate(tomorrow.getDate()+1);
  const fastDay = [1,4].includes(tomorrow.getDay()) || [13,14,15].includes(jh.day);

  let h='';
  /* times */
  h+='<div class="card"><div class="card-head"><h2>مواقيت الصلاة</h2>'+
     '<span class="cnt">'+state.settings.city.n+'</span></div>'+
     '<div class="times">';
  const strip=[{k:'fajr',n:'الفجر'},{k:'sunrise',n:'الشروق'},{k:'dhuhr',n:'الظهر'},{k:'asr',n:'العصر'},{k:'maghrib',n:'المغرب'},{k:'isha',n:'العشاء'}];
  strip.forEach(p=>{
    const cls = (np && np.k===p.k) ? ' next' : '';
    h+='<div class="tpill'+cls+'"><b>'+p.n+'</b><span>'+fmt12(t[p.k])+'</span></div>';
  });
  h+='</div>';
  if(np){
    const left=toMin(t[np.k])-nowMin();
    h+='<div class="note" style="padding-top:0">باقي على '+np.n+' '+Math.floor(left/60)+' س '+pad2(left%60)+' د · '+fmt12(t[np.k])+'</div>';
  }
  if(!hasNet) h+='<div class="note">تعذر تحديث المواقيت الآن (لا يوجد اتصال). الأوقات المعروضة تقديرية حتى يعود الاتصال.</div>';
  h+='</div>';

  /* prayers */
  const pd = PRAYERS.filter(p=>d[p.k]).length;
  h+='<div class="card"><div class="card-head"><h2>الصلوات الخمس</h2><span class="cnt">'+pd+' / 5</span></div><div class="card-body">';
  PRAYERS.forEach(p=>{
    const jam = d.jam && d.jam[p.k];
    const tak = d.tak && d.tak[p.k];
    h+=rowTick({t:'item',k:p.k,label:p.n,sub:fmt12(t[p.k]),on:!!d[p.k],
      extra:'<button class="pill'+(tak?' on':'')+'" data-t="tak" data-k="'+p.k+'">إحرام</button>'+
            '<button class="pill'+(jam?' on':'')+'" data-t="jam" data-k="'+p.k+'">جماعة</button>'});
  });
  h+='</div></div>';

  /* sunan */
  const sd = SUNAN.filter(s=>d[s.k]).length;
  h+='<div class="card"><div class="card-head"><h2>السنن الرواتب</h2><span class="cnt">'+sd+' / 6</span></div><div class="card-body">';
  SUNAN.forEach(s=>{ h+=rowTick({t:'item',k:s.k,label:s.n,sub:s.s,on:!!d[s.k]}); });
  h+=quoteLine('sunan');
  h+='</div></div>';

  /* adhkar */
  const ad = ['morning','evening','sleep'].filter(a=>d[a]).length;
  h+='<div class="card"><div class="card-head"><h2>الأذكار</h2><span class="cnt">'+ad+' / 3</span>'+
     '<button class="pill ghost" data-t="go" data-v="adhkar">اقرأ</button></div><div class="card-body">';
  h+=rowTick({t:'item',k:'morning',label:'أذكار الصباح',sub:'بعد الفجر',on:!!d.morning});
  h+=rowTick({t:'item',k:'evening',label:'أذكار المساء',sub:'بعد العصر',on:!!d.evening});
  h+=rowTick({t:'item',k:'sleep',label:'أذكار النوم',sub:'قبل النوم',on:!!d.sleep});
  h+=quoteLine('adhkar');
  h+='</div></div>';

  /* nawafil */
  h+='<div class="card"><div class="card-head"><h2>النوافل والصيام</h2></div><div class="card-body">';
  h+=rowTick({t:'item',k:'duha',label:'صلاة الضحى',sub:'من الشروق إلى قبيل الظهر',on:!!d.duha});
  h+=rowTick({t:'item',k:'qiyam',label:'قيام الليل',sub:'ركعات في جوف الليل',on:!!d.qiyam});
  h+=rowTick({t:'item',k:'fast',label:'الصيام',sub:fastDay?'غدًا يوم يُسنّ صيامه':'اليوم',on:!!d.fast,
    extra:'<button class="pill'+(d.fastSkip?' on':'')+'" data-t="fastskip">'+(d.fastSkip?'لا أصوم':'ليس اليوم')+'</button>'});
  if(fastDay) h+='<div class="note">غدًا '+AR_DAYS[tomorrow.getDay()]+(jh.day&&[13,14,15].includes(jh.day)?' ('+jh.day+' من الشهر الهجري)':'')+'، ويُسنّ صيامه.</div>';
  h+=quoteLine('nawafil');
  h+='</div></div>';

  /* quran + knowledge */
  const qn=d.qpages||0, qt=state.settings.quranTarget||5, qDone=qn>=qt;
  const plan=quranPlan(new Date());
  const qIsQuran = !!plan;
  const qOn = qIsQuran ? qDone : !!d.salawat;
  h+='<div class="card"><div class="card-head"><h2>القرآن والعلم</h2></div><div class="card-body">';
  h+='<div class="row'+(qOn?' done':'')+'">'+
     '<button class="tick'+(qOn?' on':'')+'" data-t="'+(qIsQuran?'qtick':'item')+'"'+(qIsQuran?'':' data-k="salawat"')+'>✓</button>'+
     '<div class="lbl"><b>'+(qIsQuran?'ورد القرآن':'الصلاة على النبي ﷺ')+'</b><small>'+(qIsQuran?('ورد اليوم: الجزء '+rngStr(plan.start,plan.end)):'الجمعة للصلاة على النبي، والختمة تنتهي الخميس')+'</small></div>'+
     (qIsQuran? '<div class="stepper"><button data-t="qminus">−</button><span class="n" dir="ltr">'+qn+' / '+qt+'</span><button data-t="qplus">+</button></div>' : '')+'</div>';
  h+=rowTick({t:'item',k:'tafsir',label:'ربع تفسير',sub:'قراءة ربع مع التفسير',on:!!d.tafsir});
  h+='<div class="row'+(d.lecture?' done':'')+'">'+
     '<button class="tick'+(d.lecture?' on':'')+'" data-t="item" data-k="lecture" aria-label="سماع محاضرة">✓</button>'+
     '<div class="lbl"><b>سماع محاضرة</b><small>محاضرة أو درس مسموع</small></div></div>'+
     '<div class="tfield"><input type="text" maxlength="80" data-s="lectureTitle" value="'+esc(d.lectureTitle||'')+'" placeholder="عنوان المحاضرة" aria-label="عنوان المحاضرة"></div>';
  h+=rowTick({t:'item',k:'kitab',label:'قراءة كتاب',sub:'ولو صفحات قليلة',on:!!d.kitab});
  if(plan) h+='<div class="note">الختمة: السبت ١–٥، الأحد ٦–١٠، الاثنين ١١–١٥، الثلاثاء ١٦–٢٠، الأربعاء ٢١–٢٥، الخميس ٢٦–٣٠، والجمعة للصلاة على النبي ﷺ.</div>';
  h+=quoteLine('quran');
  h+='</div></div>';

  /* custom items */
  const cs=state.settings.custom||[];
  h+='<div class="card"><div class="card-head"><h2>أمور أضفتها</h2><span class="cnt" dir="ltr">'+cs.length+'</span>'+
     '<button class="pill" data-t="addcustom">+ إضافة</button></div><div class="card-body">';
  if(!cs.length) h+='<div class="note">أضف ما تريد متابعته: قراءة، رياضة، بر الوالدين، صدقة…</div>';
  cs.forEach(c=>{
    h+='<div class="row'+(d['c_'+c.id]?' done':'')+'">'+
       '<button class="tick'+(d['c_'+c.id]?' on':'')+'" data-t="item" data-k="c_'+c.id+'">✓</button>'+
       '<div class="lbl"><b>'+c.name+'</b></div>'+
       '<button class="pill" data-t="delcustom" data-k="'+c.id+'">حذف</button></div>';
  });
  h+=quoteLine('custom');
  h+='</div></div>';

  h+='<div class="note" style="text-align:center;padding-bottom:18px">يُحفظ تلقائيًا على جهازك · '+pct+'% اليوم</div>';
  return h;
}

/* ---------- reports ---------- */
function lastN(n){ const out=[],t=new Date(); for(let i=n-1;i>=0;i--) out.push(keyOf(addDays(t,-i))); return out; }
function weekStart(d){ const x=new Date(d); x.setHours(0,0,0,0); const diff=(x.getDay()+1)%7; x.setDate(x.getDate()-diff); return x; }
function avg(keys){ const v=keys.map(score).filter(x=>x!==null); if(!v.length) return null; return Math.round(v.reduce((a,b)=>a+b,0)/v.length); }
function itemList(){
  return [
    ...PRAYERS.map(p=>({k:p.k,n:p.n,w:'صلاة'})),
    ...SUNAN.map(s=>({k:s.k,n:s.n,w:'سنة'})),
    {k:'morning',n:'أذكار الصباح',w:'ذكر'},{k:'evening',n:'أذكار المساء',w:'ذكر'},{k:'sleep',n:'أذكار النوم',w:'ذكر'},
    {k:'duha',n:'صلاة الضحى',w:'نافلة'},{k:'qiyam',n:'قيام الليل',w:'نافلة'},{k:'fast',n:'الصيام',w:'صيام'},
    ...(state.settings.custom||[]).map(c=>({k:'c_'+c.id,n:c.name,w:'إضافة'})),
    {k:'quran',n:'ورد القرآن',w:'قرآن'},{k:'tafsir',n:'ربع تفسير',w:'علم'},{k:'lecture',n:'محاضرة',w:'علم'},
    {k:'kitab',n:'قراءة كتاب',w:'علم'},
    {k:'tak',n:'تكبيرة الإحرام',w:'صلاة'},{k:'salawat',n:'الصلاة على النبي (الجمعة)',w:'ذكر'}
  ];
}
function itemDone(k,key){
  const d=state.days[key]; if(!d) return false;
  if(k==='quran') return (d.qpages||0)>=state.settings.quranTarget;
  if(k==='tak') return !!(d.tak && Object.keys(d.tak).some(x=>d.tak[x]));
  if(k==='salawat') return !!d.salawat;
  return !!d[k];
}
function itemStats(keys){
  return itemList().map(it=>{
    let n=0, den=0;
    keys.forEach(k=>{
      if(!state.days[k]) return;
      if(it.k==='kitab' && state.settings.kitabSince && k < state.settings.kitabSince) return;
      if(it.k==='fast' && state.days[k].fastSkip) return;
      const pl=quranPlan(parseKey(k));
      if(it.k==='quran' && !pl) return;
      if(it.k==='salawat' && pl) return;
      den++; if(itemDone(it.k,k)) n++;
    });
    return {n:it.n, c:n, den:den};
  });
}
function barsHTML(keys){
  let h='<div class="bars">';
  const today=new Date(); today.setHours(0,0,0,0);
  keys.forEach(k=>{
    const s=score(k);
    const pct = s===null?0:s;
    const dt=parseKey(k);
    const fut = dt>today;
    h+='<div class="b">'+
        '<span class="v">'+(s===null||fut?'':pct)+'</span>'+
        '<div class="fill'+(fut?' fut':(pct<50?' low':''))+'" style="height:'+(fut?4:Math.max(pct,3))+'%"></div>'+
        '<span class="d">'+AR_DAYS_SHORT[dt.getDay()]+'</span></div>';
  });
  return h+'</div>';
}
function gradeOf(p){
  if(p===null) return {g:'لا سجل', c:'var(--muted)'};
  if(p>=85) return {g:'ممتاز', c:'#12603f'};
  if(p>=70) return {g:'جيد جدًا', c:'#1a6f4c'};
  if(p>=55) return {g:'جيد', c:'#8a6d17'};
  if(p>=40) return {g:'مقبول', c:'#b4453a'};
  return {g:'يحتاج مجاهدة', c:'#b4453a'};
}
function gradeBanner(label, p){
  const g=gradeOf(p);
  return '<div class="card"><div class="card-head"><h2>تقييم '+label+'</h2></div>'+
    '<div style="display:flex;align-items:center;gap:14px;padding:0 16px 14px">'+
      '<div style="font-size:26px;font-weight:800;color:'+g.c+'">'+g.g+'</div>'+
      '<div style="font-size:13px;color:var(--muted);font-weight:700">'+(p===null?'ابدأ التسجيل ليظهر تقييمك':p+'% من العبادات')+'</div>'+
    '</div></div>';
}
function viewReports(){
  const k=todayKey();
  const seg='<div class="seg">'+
    ['day:يومي','week:أسبوعي','month:شهري'].map(s=>{const [v,l]=s.split(':');return '<button data-t="seg" data-v="'+v+'" class="'+(repTab===v?'on':'')+'">'+l+'</button>';}).join('')+'</div>';
  let h=seg;

  if(repTab==='day'){
    const y=keyOf(addDays(new Date(),-1));
    const s7=avg(lastN(7)), s30=avg(lastN(30));
    h+='<div class="card"><div class="card-head"><h2>ملخص اليوم</h2></div><div class="statgrid">'+
       '<div class="stat"><b>'+(score(k)||0)+'%</b><small>اليوم</small></div>'+
       '<div class="stat"><b>'+(score(y)===null?'—':score(y)+'%')+'</b><small>أمس</small></div>'+
       '<div class="stat"><b>'+(s7===null?'—':s7+'%')+'</b><small>متوسط ٧ أيام</small></div>'+
       '<div class="stat"><b>'+(s30===null?'—':s30+'%')+'</b><small>متوسط ٣٠ يومًا</small></div>'+
       '</div></div>';
    const anyData = lastN(30).some(x=>score(x)!==null);
    h+='<div class="card"><div class="card-head"><h2>آخر ١٤ يومًا</h2></div>'+
       (anyData? barsHTML(lastN(14)) : '<div class="note" style="padding:6px 14px 18px">لا يوجد سجل بعد. ابدأ من تبويب «اليوم» بتسجيل صلواتك وأذكارك، وسيظهر تقدمك هنا.</div>')+
       '<div style="height:10px"></div></div>';
    h+=gradeBanner('اليوم', score(k));
    const st=itemStats([k]);
    h+='<div class="card"><div class="card-head"><h2>تفصيل اليوم</h2></div><div class="card-body"><table class="pt">';
    st.forEach(r=>{ h+='<tr><td>'+r.n+'</td><td>'+(r.c? '✓':'—')+'</td></tr>'; });
    h+='</table>';
    if(day(k).lectureTitle) h+='<div class="note" style="padding:8px 6px 4px">محاضرة اليوم: «'+esc(day(k).lectureTitle)+'»</div>';
    h+='</div></div>';
    return h;
  }

  if(repTab==='week'){
    const ws=weekStart(new Date());
    const keys=[...Array(7)].map((_,i)=>keyOf(addDays(ws,i)));
    const pws=addDays(ws,-7);
    const pkeys=[...Array(7)].map((_,i)=>keyOf(addDays(pws,i)));
    const w=avg(keys), pw=avg(pkeys);
    const delta = (w!==null&&pw!==null)? w-pw : null;
    h+='<div class="card"><div class="card-head"><h2>هذا الأسبوع</h2><span class="cnt">من '+greg(ws)+' إلى '+greg(addDays(ws,6))+'</span></div>'+
       '<div class="statgrid">'+
       '<div class="stat"><b>'+(w===null?'—':w+'%')+'</b><small>متوسط الأسبوع</small></div>'+
       '<div class="stat"><b>'+(pw===null?'—':pw+'%')+'</b><small>الأسبوع الماضي</small></div>'+
       '<div class="stat"><b dir="ltr">'+(delta===null?'—':(delta>0?'+':'')+delta+'%')+'</b><small>الفرق عن الأسبوع الماضي</small></div>'+
       '<div class="stat"><b>'+keys.filter(x=>{const s=score(x);return s!==null&&s>=60;}).length+'</b><small>أيام فوق ٦٠٪</small></div>'+
       '</div>'+barsHTML(keys)+'<div style="height:10px"></div></div>';
    const st=itemStats(keys);
    h+='<div class="card"><div class="card-head"><h2>التزام كل بند</h2></div><div class="card-body"><table class="pt">';
    st.forEach(r=>{ h+='<tr><td>'+r.n+'</td><td>'+(r.den? r.c+' / '+r.den : '—')+'</td></tr>'; });
    h+='</table></div></div>';
    return h;
  }

  /* month */
  const now=new Date();
  const y=now.getFullYear(), m=now.getMonth();
  const first=new Date(y,m,1), last=new Date(y,m+1,0);
  const startPad=(first.getDay()+1)%7;
  const mkeys=[]; for(let i=1;i<=last.getDate();i++) mkeys.push(keyOf(new Date(y,m,i)));
  const pm=new Date(y,m-1,1), pmLast=new Date(y,m,0);
  const pmKeys=[]; for(let i=1;i<=pmLast.getDate();i++) pmKeys.push(keyOf(new Date(pm.getFullYear(),pm.getMonth(),i)));
  const ma=avg(mkeys), pma=avg(pmKeys);
  let grid='<div class="mgrid">';
  ['سبت','أحد','اثن','ثلا','أرب','خمي','جمع'].forEach(d=>grid+='<div class="hd">'+d+'</div>');
  for(let i=0;i<startPad;i++) grid+='<div class="c empty"></div>';
  mkeys.forEach(kk=>{
    const s=score(kk), dnum=parseKey(kk).getDate();
    let lv='';
    if(s!==null){ lv = s>=90?' l4': s>=70?' l3': s>=40?' l2': s>0?' l1':''; }
    grid+='<div class="c'+lv+(kk===todayKey()?' today':'')+'">'+dnum+'</div>';
  });
  grid+='</div>';
  h+='<div class="card"><div class="card-head"><h2>'+['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'][m]+' '+y+'</h2></div>'+
     '<div class="statgrid">'+
     '<div class="stat"><b>'+(ma===null?'—':ma+'%')+'</b><small>متوسط الشهر</small></div>'+
     '<div class="stat"><b>'+(pma===null?'—':pma+'%')+'</b><small>الشهر الماضي</small></div>'+
     '<div class="stat"><b>'+mkeys.filter(x=>{const s=score(x);return s!==null&&s>=60;}).length+'</b><small>أيام فوق ٦٠٪</small></div>'+
     '<div class="stat"><b>'+mkeys.filter(x=>score(x)!==null).length+'</b><small>أيام مُسجَّلة</small></div>'+
     '</div>'+grid+'</div>';
  h+=gradeBanner('هذا الشهر', ma);
  const st=itemStats(mkeys);
  h+='<div class="card"><div class="card-head"><h2>التزام كل بند</h2></div><div class="card-body"><table class="pt">';
  st.forEach(r=>{ h+='<tr><td>'+r.n+'</td><td>'+(r.den? r.c+' / '+r.den : '—')+'</td></tr>'; });
  h+='</table></div></div>';
  return h;
}

/* ---------- adhkar ---------- */
function acFor(k,kind){
  if(!state.ac[k]) state.ac[k]={};
  const list=ADHKAR[kind]||[];
  if(!state.ac[k][kind] || state.ac[k][kind].length!==list.length) state.ac[k][kind]=list.map(()=>0);
  return state.ac[k][kind];
}
function viewAdhkar(){
  const k=todayKey();
  const seg='<div class="seg">'+[['morning','الصباح والمساء'],['sleep','النوم']].map(([v,l])=>
    '<button data-t="aseg" data-v="'+v+'" class="'+(adhTab===v?'on':'')+'">'+l+'</button>').join('')+'</div>';
  const kind=adhTab, list=ADHKAR[kind]||[], c=acFor(k,kind);
  const doneAll = list.every((it,i)=>c[i]>=it.r);
  let h=seg;
  h+='<div class="note">'+(kind==='sleep'
      ? 'أذكار النوم من حصن المسلم. اضغط على الذكر لتحتسب واحدة.'
      : 'تُقال في الصباح بصيغة «أصبحنا» وفي المساء بصيغة «أمسينا». اضغط على الذكر لتحتسب واحدة.')+'</div>';
  h+='<div class="card"><div class="card-head"><h2>'+(kind==='sleep'?'أذكار النوم':'أذكار الصباح والمساء')+'</h2>'+
     '<span class="cnt">'+list.filter((it,i)=>c[i]>=it.r).length+' / '+list.length+'</span></div><div class="card-body" style="padding:6px 12px 12px">';
  list.forEach((it,i)=>{
    const cnt=c[i], done=cnt>=it.r;
    h+='<div class="adh'+(done?' done':'')+'">'+
       '<div class="txt">'+it.t+'</div>'+
       '<div class="foot"><span class="rep">× '+it.r+'</span>'+
       '<div class="prog"><b dir="ltr">'+cnt+' / '+it.r+'</b>'+
       '<button class="pill'+(done?' on':'')+'" data-t="adhinc" data-i="'+i+'">'+(done?'تم':'احسب')+'</button></div></div></div>';
  });
  h+='</div></div>';
  h+='<div class="card"><div class="card-body" style="padding:12px">'+
     '<button class="btn '+(doneAll?'alt':'gold')+'" data-t="adhdone">'+(doneAll?'تم إكمال أذكار '+(kind==='sleep'?'النوم':'هذا الوقت'):'علّم أني أكملت أذكار '+(kind==='sleep'?'النوم':'هذا الوقت'))+'</button>'+
     '<div style="height:8px"></div>'+
     '<button class="btn alt" data-t="adhreset">تصفير عدادات هذا اليوم</button>'+
     '</div></div>';
  return h;
}


/* ---------- فضائل وفوائد (نصوص متحققة) ---------- */
const FADL = [
  { sec:'فضل الصلاة', items:[
    {t:'مثلُ الصلواتِ الخمسِ كمثلِ نهرٍ غَمْرٍ ببابِ أحدِكم يغتسلُ منه كلَّ يومٍ خمسَ مرات', s:'متفق عليه — البخاري ٥٢٨، مسلم ٦٦٨', a:'الصلوات تُغسل الذنوب كل يوم، فلا تُؤجَّل واحدة عن وقتها.'},
    {t:'الصلواتُ الخمسُ، والجمعةُ إلى الجمعةِ، كفّارةٌ لما بينهنّ ما لم تُغْشَ الكبائر', s:'رواه مسلم ٢٣٣', a:'ما بين الصلوات كفارة، فاحرص أن تكون على وقتها.'},
    {t:'أقربُ ما يكونُ العبدُ من ربّه وهو ساجد', s:'رواه مسلم ٤٨٢', a:'أطل السجود، ففيه أقرب موضع لك من ربك.'},
    {t:'مَن صلّى الصبحَ فهو في ذمّةِ الله', s:'رواه مسلم ٦٥٧', a:'صلاة الفجر أمانُ يومك كله.'}
  ]},
  { sec:'فضل الجماعة', items:[
    {t:'صلاةُ الجماعةِ تفضُلُ صلاةَ الفَذِّ بسبعٍ وعشرينَ درجة', s:'رواه البخاري ٦٤٥', a:'بين البيت والمسجد سبعٌ وعشرون درجة، فقليلُ الطريق كثيرُ الأجر.'},
    {t:'مَن صلّى العشاءَ في جماعةٍ فكأنما قام نصفَ الليل، ومَن صلّى الصبحَ في جماعةٍ فكأنما صلّى الليلَ كلَّه', s:'رواه مسلم ٦٥٦', a:'عشاءٌ وفجرٌ في جماعة = ليلة كاملة في ميزانك.'},
    {t:'بشِّرِ المشّائينَ في الظُّلَمِ إلى المساجدِ بالنورِ التامِّ يومَ القيامة', s:'رواه أبو داود ٥٦١، وصحّحه الألباني', a:'الظلمة في الدنيا نورٌ في الآخرة، فأبشِر.'}
  ]},
  { sec:'فضل تكبيرة الإحرام', items:[
    {t:'مَن صلّى لله أربعينَ يومًا في جماعةٍ يُدركُ التكبيرةَ الأولى كُتبت له براءتان: براءةٌ من النار، وبراءةٌ من النفاق', s:'رواه الترمذي ٢٤١، وفي إسناده كلام وحسّنه بعض أهل العلم', a:'أربعون يومًا فقط، فاجعل التكبيرة الأولى عادةً لا استثناء.'},
    {t:'مَن صلّى البردَينِ دخلَ الجنّة', s:'متفق عليه — البخاري ٥٧٤، مسلم ٦٣٥', a:'الفجر والعصر أشدّ الصلوات على النفس، وأعظمها أجرًا.'}
  ]},
  { sec:'عبر وتنبيهات', items:[
    {t:'العهدُ الذي بيننا وبينهم الصلاةُ، فمَن تركها فقد كفر', s:'رواه الترمذي ٢٦٢١، وصحّحه الألباني', a:'ليست الصلاة عادةً تُؤجَّل، بل هي العهد، فحافظ على العهد.'},
    {t:'قال عمر بن الخطاب: حاسبوا أنفسَكم قبل أن تُحاسَبوا، وزِنوا أنفسَكم قبل أن تُوزَنوا', s:'مصنف ابن أبي شيبة — كتاب الزهد', a:'هذا الموقع نفسه محاسبة، فاجعله صدقًا لا أرقامًا.'},
    {t:'قال الحسن البصري: ابنَ آدم، إنما أنت أيام، كلما مضى يومٌ ذهب بعضُك', s:'حلية الأولياء لأبي نعيم ٢/١٤٨', a:'كل يوم يُسجَّل هنا هو يومٌ من عمرك، لا يُرجَع إليه.'},
    {t:'لا صلاةَ لمن لم يقرأ بفاتحةِ الكتاب', s:'متفق عليه — البخاري ٧٥٦، مسلم ٣٩٤', a:'تنبيه: الفاتحة ركن في كل ركعة، فلا تستعجلها.'}
  ]}
];
function viewFadl(){
  let h='<div class="note">نصوص مختارة في فضل الصلاة والجماعة وتكبيرة الإحرام، ومع كل نص عبرة. المصادر مذكورة، وما في إسناده كلام بيّنّاه.</div>';
  let idx=0;
  FADL.forEach(sec=>{
    h+='<div class="card"><div class="card-head"><h2>'+sec.sec+'</h2><span class="cnt" dir="ltr">'+sec.items.length+'</span></div><div class="card-body" style="padding:6px 12px 12px">';
    sec.items.forEach(it=>{
      const src=audioSrcIdx('fadl',idx);
      h+='<div class="adh"><div class="txt" style="font-size:15.5px;line-height:1.9">'+it.t+'</div>'+
         '<div class="foot"><span class="rep" style="background:#f3f6f3;border-color:#dbe6dd;color:#3c5b49">'+it.s+'</span>'+
         (src? '<button class="pill" data-t="play" data-v="'+src+'">اسمع</button>':'')+'</div>'+
         '<div class="quote" style="border-top:1px dashed var(--line);margin-top:8px">عبرة: '+it.a+'</div></div>';
      idx++;
    });
    h+='</div></div>';
  });
  return h;
}

/* ---------- settings ---------- */
function viewSettings(){
  const s=state.settings, R=s.reminders;
  const perm = (window.Notification && Notification.permission) || 'unsupported';
  const permTxt = perm==='granted' ? 'التنبيهات مسموحة' : perm==='denied' ? 'التنبيهات ممنوعة من إعدادات الآيفون' : perm==='unsupported' ? 'هذا المتصفح لا يدعم التنبيهات' : 'لم يُطلب الإذن بعد';
  let h='';
  h+='<div class="card"><div class="card-head"><h2>عام</h2></div><div class="card-body">';
  h+='<div class="set"><div class="lbl"><b>الاسم</b><small>يظهر في الأعلى</small></div><input type="text" data-s="name" value="'+(s.name||'').replace(/"/g,'&quot;')+'" placeholder="اسمك"></div>';
  h+='<div class="set"><div class="lbl"><b>المدينة</b><small>لمواقيت الصلاة</small></div><select data-s="city">'+
     CITIES.map(c=>'<option value="'+c.n+'"'+(s.city.n===c.n?' selected':'')+'>'+c.n+'</option>').join('')+'</select></div>';
  h+='<div class="set"><div class="lbl"><b>ورد القرآن يوميًا</b><small>الختمة من السبت إلى الخميس، والجمعة للصلاة على النبي</small></div><input type="number" min="1" max="30" data-s="quranTarget" value="'+s.quranTarget+'"></div>';
  h+='</div></div>';

  h+='<div class="card"><div class="card-head"><h2>التذكيرات</h2></div><div class="card-body">';
  h+='<div class="set"><div class="lbl"><b>تفعيل التذكيرات</b><small>تنبيه عند كل بند</small></div><button class="sw '+(R.enabled?'on':'')+'" data-t="sw" data-k="enabled"></button></div>';
  h+='<div class="set"><div class="lbl"><b>تنبيه عند الأذان</b><small>مغلق افتراضيًا</small></div><button class="sw '+((R.adhan&&R.adhan.on)?'on':'')+'" data-t="sw" data-k="reminders.adhan.on"></button></div>';
  h+='<div class="set"><div class="lbl"><b>إذن التنبيهات</b><small>'+permTxt+'</small></div>'+
     (perm==='default'?'<button class="pill on" data-t="askperm">اسمح</button>':'<span class="pill ghost">'+perm+'</span>')+'</div>';
  const rows=[
    ['morning','أذكار الصباح','off'],['duha','صلاة الضحى','off'],['quran','ورد القرآن','at'],
    ['tafsir','ربع تفسير','at'],['lecture','سماع محاضرة','at'],['kitab','قراءة كتاب','at'],['evening','أذكار المساء','off'],
    ['sleep','أذكار النوم','off'],['fast','تذكير صيام الغد','off']
  ];
  const sch=schedule(todayKey());
  rows.forEach(([k,label,kind])=>{
    const r=R[k]||{}; const tm=(sch.find(x=>x.key===k)||{}).time||'';
    h+='<div class="set"><div class="lbl"><b>'+label+'</b><small>'+(tm?fmt12(tm):'')+'</small></div>';
    if(kind==='at') h+='<input type="time" data-s="rem.'+k+'.at" value="'+(r.at||'22:00')+'">';
    else h+='<input type="number" min="0" max="300" step="5" data-s="rem.'+k+'.off" value="'+(r.off||0)+'">';
    h+='<button class="sw '+(r.on?'on':'')+'" data-t="sw" data-k="reminders.'+k+'.on"></button>';
    h+='</div>';
  });
  h+='<div class="note">التنبيه داخل الموقع يعمل والتطبيق مفتوح. ليصلك التنبيه والتطبيق مغلق، استخدم تذكيرات التقويم أدناه.</div>';
  h+='</div></div>';

  h+='<div class="card"><div class="card-head"><h2>تذكيرات التقويم</h2></div><div class="card-body" style="padding:8px 12px 14px">'+
     '<div class="note" style="padding:0 0 10px">تُضاف إلى تقويم الآيفون كأحداث متكررة مع تنبيه، فتعمل حتى والتطبيق مغلق.</div>'+
     '<button class="btn gold" data-t="ics1">تذكيرات العبادات (تقويم)</button><div style="height:8px"></div>'+
     '<button class="btn alt" data-t="ics2">مواقيت الصلاة ٦٠ يومًا (تقويم)</button></div></div>';

  h+='<div class="card"><div class="card-head"><h2>النسخ الاحتياطي</h2></div><div class="card-body" style="padding:8px 12px 14px">'+
     '<div class="note" style="padding:0 0 10px">سجلك محفوظ على هذا الجهاز فقط. نزّل نسخة بين فترة وأخرى، أو لنقل السجل لجهاز آخر.</div>'+
     '<button class="btn alt" data-t="backup">تنزيل نسخة من سجلي</button><div style="height:8px"></div>'+
     '<label class="btn alt" style="cursor:pointer">استعادة من نسخة<input type="file" accept="application/json,.json" data-t="restore" style="display:none"></label></div></div>';

  h+='<div class="card"><div class="card-head"><h2>تثبيت على الشاشة</h2></div><div class="card-body"><div class="note" style="padding:0 8px 10px">'+
     'من سفاري: زر المشاركة ← «إضافة إلى الشاشة الرئيسية». بعد التثبيت يعمل بلا إنترنت ويفتح على اليوم.'+
     '</div></div></div>';

  h+='<div class="card"><div class="card-head"><h2>عن الموقع</h2></div><div class="card-body"><div class="note" style="padding:0 8px 10px">'+
     'محاسبة — متابعة العبادات اليومية. النسخة '+VERSION+'. بياناتك على جهازك ولا تُرسل لأي جهة؛ يُستخدم الإنترنت فقط لجلب مواقيت الصلاة.<br>'+
     '<button class="pill" data-t="reset" style="margin-top:8px;color:#b4453a;border-color:#e3c9c5">حذف كل السجل</button>'+
     '</div></div></div>';
  return h;
}

/* ---------- render ---------- */
let tab='today', repTab='day', adhTab='morning';
function render(){
  renderHeader();
  const app=$('#app');
  app.innerHTML = tab==='today'? viewToday() : tab==='reports'? viewReports() : tab==='adhkar'? viewAdhkar() : tab==='fadl'? viewFadl() : viewSettings();
  [...document.querySelectorAll('#tabs button')].forEach(b=>b.classList.toggle('on', b.dataset.tab===tab));
}

/* ---------- events ---------- */
document.getElementById('tabs').addEventListener('click', e=>{
  const b=e.target.closest('button[data-tab]'); if(!b) return;
  tab=b.dataset.tab; if(history.replaceState) history.replaceState(null,'','#'+tab); render(); window.scrollTo(0,0);
});
document.addEventListener('click', e=>{
  const el=e.target.closest('[data-t]'); if(!el) return;
  const t=el.dataset.t, k=el.dataset.k, v=el.dataset.v, i=el.dataset.i;
  const D=()=>day(todayKey());
  if(t==='item'){ const d=D(); d[k]=d[k]?0:1; if(k==='fast'&&d[k]) d.fastSkip=0; save(); render(); }
  else if(t==='tak'){ const d=D(); d.tak=d.tak||{}; d.tak[k]=d.tak[k]?0:1; if(d.tak[k]){ d[k]=1; } save(); render(); }
  else if(t==='jam'){ const d=D(); if(!d[k]){ d[k]=1; d.jam[k]=1; } else { d.jam[k]=d.jam[k]?0:1; } save(); render(); }
  else if(t==='qtick'){ const d=D(); d.qpages=(d.qpages||0)>=(state.settings.quranTarget||5)?0:(state.settings.quranTarget||5); save(); render(); }
  else if(t==='qplus'){ const d=D(); d.qpages=clamp((d.qpages||0)+1,0,state.settings.quranTarget||5); save(); render(); }
  else if(t==='qminus'){ const d=D(); d.qpages=clamp((d.qpages||0)-1,0,60); save(); render(); }
  else if(t==='addcustom'){
    const name=prompt('اسم الأمر الذي تريد متابعته:');
    if(name && name.trim()){
      state.settings.custom=state.settings.custom||[];
      state.settings.custom.push({id:'c'+Date.now().toString(36), name:name.trim().slice(0,40)});
      save(); render(); toast('أُضيف: '+name.trim());
    }
  }
  else if(t==='delcustom'){
    if(confirm('حذف هذا الأمر؟')){
      state.settings.custom=(state.settings.custom||[]).filter(c=>c.id!==k);
      save(); render();
    }
  }
  else if(t==='fastskip'){ const d=D(); d.fastSkip=d.fastSkip?0:1; if(d.fastSkip) d.fast=0; save(); render(); }
  else if(t==='go'){ tab=v; render(); }
  else if(t==='seg'){ repTab=v; render(); }
  else if(t==='aseg'){ adhTab=v; render(); }
  else if(t==='adhinc'){
    const key=todayKey(), kind=adhTab, list=ADHKAR[kind], c=acFor(key,kind);
    c[i]=Math.min(list[i].r,(c[i]||0)+1); save();
    if(list.every((it,j)=>c[j]>=it.r)){ const d=D(); d[kind]=1; save(); toast('تمت أذكار '+(kind==='sleep'?'النوم':'هذا الوقت')+' — تقبّل الله'); }
    render();
  }
  else if(t==='adhdone'){ const d=D(); d[adhTab]=1; save(); toast('سُجّلت أذكار '+(adhTab==='sleep'?'النوم':'هذا الوقت')); render(); }
  else if(t==='adhreset'){ const key=todayKey(); state.ac[key]=state.ac[key]||{}; state.ac[key][adhTab]=(ADHKAR[adhTab]||[]).map(()=>0); save(); render(); }
  else if(t==='sw'){
    const path=k; const cur=path.split('.').reduce((o,p)=>o&&o[p], state.settings);
    setPath('settings.'+path, !cur); save(); render();
  }
  else if(t==='askperm'){
    if(!window.Notification){ toast('هذا المتصفح لا يدعم التنبيهات'); return; }
    try{ Notification.requestPermission().then(()=>render()).catch(()=>render()); }catch(e){ toast('لا يمكن طلب الإذن من هنا — ثبّت الموقع على الشاشة أولًا'); }
  }
  else if(t==='play'){
    try{ const a=new Audio(v); a.play(); toast('يُشغّل فضل اليوم'); }catch(e){}
  }
  else if(t==='ics1'){ downloadICS('tadhkirat-ibadat', icsIbadat()); }
  else if(t==='ics2'){ icsPrayers().then(txt=>downloadICS('mawaqit-salah', txt)); }
  else if(t==='backup'){ downloadJSON(); }
  else if(t==='reset'){
    if(confirm('سيُحذف كل السجل من هذا الجهاز نهائيًا. متأكد؟')){
      state=defaultState(); save(); render(); toast('حُذف السجل');
    }
  }
});
function setPath(path,val){
  const parts=path.split('.'); let o=state;
  for(let i=0;i<parts.length-1;i++){ if(!o[parts[i]]) o[parts[i]]={}; o=o[parts[i]]; }
  o[parts[parts.length-1]]=val;
}
document.addEventListener('input', e=>{
  const el=e.target.closest('[data-s="lectureTitle"]'); if(!el) return;
  const d=day(todayKey());
  d.lectureTitle=String(el.value||'').slice(0,80);
  save();
});
document.addEventListener('change', e=>{
  const el=e.target.closest('[data-s]'); if(!el) return;
  const s=el.dataset.s;
  if(s==='name'){ state.settings.name=el.value.trim(); save(); render(); return; }
  if(s==='city'){
    const c=CITIES.find(x=>x.n===el.value)||CITIES[0];
    state.settings.city={n:c.n,lat:c.lat,lon:c.lon};
    state.times={}; save(); initTimes().then(render); render(); return;
  }
  if(s==='quranTarget'){ state.settings.quranTarget=clamp(parseInt(el.value||'5',10),1,30); save(); render(); return; }
  if(s==='lectureTitle'){
    const d=day(todayKey());
    d.lectureTitle=String(el.value||'').trim().slice(0,80);
    el.value=d.lectureTitle;
    save();
    return;
  }
  if(s.startsWith('rem.')){
    const p=s.split('.'); // rem,key,prop
    const kk=p[1], prop=p[2];
    if(prop==='at') state.settings.reminders[kk].at=el.value||'21:00';
    else state.settings.reminders[kk].off=clamp(parseInt(el.value||'0',10),0,300);
    save(); render(); return;
  }
});
document.addEventListener('change', e=>{
  const el=e.target.closest('[data-t="restore"]'); if(!el) return;
  const f=el.files && el.files[0]; if(!f) return;
  const rd=new FileReader();
  rd.onload=()=>{
    try{
      const s=JSON.parse(String(rd.result));
      if(!s || typeof s!=='object' || !s.days) throw new Error('bad');
      state=Object.assign(defaultState(), s);
      save(); render(); toast('استُعيد السجل');
    }catch(err){ toast('الملف غير صالح'); }
  };
  rd.readAsText(f);
});

/* ---------- ICS ---------- */
function dtLocal(d,hms){ return d.getFullYear()+pad2(d.getMonth()+1)+pad2(d.getDate())+'T'+hms.replace(':','')+'00'; }
function fold(line){
  const out=[]; let s=line;
  while(s.length>73){ out.push(s.slice(0,73)); s=' '+s.slice(73); }
  out.push(s); return out.join('\r\n');
}
function icsWrap(name, events){
  const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//muhasaba//ar','CALSCALE:GREGORIAN','METHOD:PUBLISH',
    'X-WR-CALNAME:'+name,'X-WR-TIMEZONE:Asia/Qatar'];
  events.forEach(ev=>{
    L.push('BEGIN:VEVENT');
    L.push('UID:'+ev.uid+'@muhasaba');
    L.push('DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z');
    L.push('DTSTART:'+ev.start);
    L.push('DTEND:'+ev.end);
    if(ev.rrule) L.push('RRULE:'+ev.rrule);
    L.push(fold('SUMMARY:'+ev.summary));
    if(ev.desc) L.push(fold('DESCRIPTION:'+ev.desc));
    L.push('BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY');
    L.push(fold('DESCRIPTION:'+ev.summary));
    L.push('END:VALARM','END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
function icsIbadat(){
  const t=timesFor(todayKey()), R=state.settings.reminders, d=new Date();
  const rows=[
    ['morning','أذكار الصباح', plusMin(t.fajr,R.morning.off)],
    ['duha','صلاة الضحى', plusMin(t.sunrise,R.duha.off)],
    ['quran','ورد القرآن ('+state.settings.quranTarget+' أجزاء)', R.quran.at],
    ['tafsir','ربع تفسير', R.tafsir.at],
    ['lecture','سماع محاضرة', R.lecture.at],
    ['kitab','قراءة كتاب', (R.kitab||{}).at||'22:00'],
    ['evening','أذكار المساء', plusMin(t.asr,R.evening.off)],
    ['sleep','أذكار النوم', plusMin(t.isha,R.sleep.off)]
  ].filter(r=>R[r[0]] && R[r[0]].on);
  if(R.adhan && R.adhan.on){
    PRAYERS.forEach(p=>rows.push(['adhan_'+p.k,'أذان '+p.n,t[p.k]]));
    rows.sort((a,b)=>toMin(a[2])-toMin(b[2]));
  }
  const ev=rows.map(([k,label,tm])=>({
    uid:'ib-'+k,
    start:dtLocal(d,tm), end:dtLocal(d,plusMin(tm,20)),
    rrule:'FREQ=DAILY',
    summary:'محاسبة: '+label,
    desc:'تذكير من موقع محاسبة'
  }));
  return icsWrap('تذكيرات العبادات', ev);
}
async function icsPrayers(){
  toast('جاري تجهيز المواقيت…');
  const map={};
  const today=new Date();
  const months=[[today.getFullYear(),today.getMonth()+1]];
  for(let i=1;i<=2;i++){
    const d=new Date(today.getFullYear(),today.getMonth()+i,1);
    months.push([d.getFullYear(),d.getMonth()+1]);
  }
  const c=state.settings.city;
  for(const [y,m] of months){
    try{
      const r=await fetch('https://api.aladhan.com/v1/calendar/'+y+'/'+m+'?latitude='+c.lat+'&longitude='+c.lon+'&method=10',{cache:'no-store'});
      const j=await r.json();
      (j.data||[]).forEach(day=>{
        const g=day.date && day.date.gregorian && day.date.gregorian.date; // dd-mm-yyyy
        if(!g) return;
        const [dd,mm,yy]=g.split('-');
        const key=yy+'-'+mm+'-'+dd;
        const t=day.timings;
        map[key]={fajr:t.Fajr.slice(0,5),sunrise:t.Sunrise.slice(0,5),dhuhr:t.Dhuhr.slice(0,5),
          asr:t.Asr.slice(0,5),maghrib:t.Maghrib.slice(0,5),isha:t.Isha.slice(0,5)};
      });
    }catch(e){}
  }
  const ev=[];
  for(let i=0;i<60;i++){
    const d=addDays(today,i), k=keyOf(d);
    const t=map[k]||state.times[k]||DEFAULT_TIMES;
    PRAYERS.forEach(p=>{
      ev.push({uid:'pr-'+k+'-'+p.k, start:dtLocal(d,t[p.k]), end:dtLocal(d,plusMin(t[p.k],15)),
        summary:'أذان '+p.n+' — محاسبة', desc:'مواقيت صلاة '+p.n});
    });
  }
  return icsWrap('مواقيت الصلاة', ev);
}
function downloadICS(name, text){
  const blob=new Blob([text],{type:'text/calendar;charset=utf-8'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob); a.download=name+'.ics';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('نزّل الملف، ثم افتحه لإضافته إلى التقويم');
}
function downloadJSON(){
  const blob=new Blob([JSON.stringify(state,null,1)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='muhasaba-backup-'+todayKey()+'.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  toast('نُزّلت نسخة من سجلك');
}


/* ---------- init ---------- */
async function initTimes(){
  const k=todayKey();
  if(!state.times[k]) await fetchTimes(k);
  const nk=keyOf(addDays(new Date(),1));
  if(!state.times[nk]) fetchTimes(nk).then(()=>{ if(tab==='today') renderHeader(); });
}
function init(){
  load();
  const h=(location.hash||'').replace('#','');
  if(['today','reports','adhkar','fadl','settings'].indexOf(h)>=0) tab=h;
  render();
  initTimes().then(render);
  loadAudio();
  setInterval(()=>{ tick(); if(tab==='today') renderHeader(); }, 20000);
  setTimeout(()=>{ silentCatchUp(); tick(); }, 2500);
  if('serviceWorker' in navigator){
    window.addEventListener('load', ()=>{ navigator.serviceWorker.register('sw.js').catch(()=>{}); });
  }
}
init();
