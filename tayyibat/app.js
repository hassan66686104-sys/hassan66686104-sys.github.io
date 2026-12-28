'use strict';

/* ============ بيانات اليوم ============ */
const SLOTS = [
  {t:'على الريق', time:'٦:٣٠', items:['كأس ماء']},
  {t:'الفطور', time:'٧:٠٠ – ٩:٠٠', items:['توست حبة كاملة بالزبدة','عسل أو مربى طبيعي','قهوة تركي أو شاي أخضر','٣ تمرات']},
  {t:'بين الوجبات', time:'١٠:٣٠', items:['تمر (١–٦ حبات)','فاكهة مقشّرة','مكسرات حسب اليوم']},
  {t:'الغداء', time:'١٢:٣٠ – ٣:٠٠', items:['أرز بالزبدة','لحم مسلوق أو مشوي','بطاطس','سمك مرة أسبوعياً','أو أرز مع جبنة معتقة']},
  {t:'مشروب العصر', time:'٤:٣٠', items:['شاي أخضر','قهوة تركي','عصير معلّب']},
  {t:'العشاء', time:'٦:٣٠ – ٨:٠٠', items:['أرز بالزبدة','تمر','فاكهة','أو يُترك إن لم يكن هناك جوع']},
  {t:'قبل النوم', time:'١٠:٣٠', items:['كأس ماء صغير'], hint:'لا شرب أثناء الأكل؛ بين الوجبة والمشروب ساعة على الأقل.'}
];

/* ============ خطة الأسبوع ============ */
const WEEK = [
  {d:'السبت', tag:'يوم لحم', meals:{'الفطور':'توست حبة كاملة + زبدة + عسل','الغداء':'أرز + لحم بقري مسلوق + بطاطس','العشاء':'أرز + زبدة + تمر'}},
  {d:'الأحد', tag:'يوم راحة', meals:{'الفطور':'توست + جبنة جودة + قهوة','الغداء':'بطاطس بالزبدة + أرز','العشاء':'أرز بالزبدة + تمر'}},
  {d:'الإثنين', tag:'صيام', fast:true, meals:{'الإفطار':'تمر + أرز + بطاطس','بين الوجبات':'شاي أخضر'}},
  {d:'الثلاثاء', tag:'يوم سمك', meals:{'الفطور':'توست + زبدة','الغداء':'أرز + سردين مشوي + بطاطس','العشاء':'تمر + شاي أخضر'}},
  {d:'الأربعاء', tag:'يوم راحة', meals:{'الفطور':'توست + جبنة شيدر','الغداء':'أرز + بطاطس','العشاء':'تمر + قهوة'}},
  {d:'الخميس', tag:'صيام', fast:true, meals:{'الإفطار':'تمر + لحم + أرز','بين الوجبات':'ماء وشاي أخضر'}},
  {d:'الجمعة', tag:'يوم لحم', meals:{'الفطور':'توست + زبدة + عسل','الغداء':'أرز + لحم ضاني مسلوق + بطاطس','العشاء':'فاكهة + تمر'}}
];

/* ============ المسموح ============ */
const FREQ = {
  d2:{lbl:'كل يوم', cls:'g', hint:'يومياً بلا قيود'},
  d:{lbl:'يومي', cls:'g', hint:'يومياً'},
  w:{lbl:'٢–٣ أسبوعياً', cls:'y', hint:'مرتين إلى ثلاث في الأسبوع'},
  o:{lbl:'أحياناً', cls:'p', hint:'مرة في الخطة'},
  a:{lbl:'يوم ويوم', cls:'b', hint:'يوماً بعد يوم'}
};

const ALLOWED = [
  {t:'الأساسيات اليومية', n:'تُؤكل كل يوم باعتدال', items:[
    {x:'أرز بسمتي أو أبيض أو بني', f:'d2'},
    {x:'بطاطس مسلوقة أو مشوية أو مقلية', f:'d2'},
    {x:'تمر (١–٦ حبات)', f:'d2'},
    {x:'زبدة طبيعية', f:'d2'},
    {x:'سمن بلدي', f:'d2'},
    {x:'سكر (حتى ١٥ ملعقة)', f:'d2'},
    {x:'توست حبة كاملة', f:'d2'},
    {x:'زيت زيتون بكر ممتاز', f:'d2'}
  ]},
  {t:'نشويات وحبوب', n:'قاعدة الطاقة اليومية', items:[
    {x:'أرز بأنواعه', f:'d2'},
    {x:'كسكس مطبوخ بالبخار', f:'w'},
    {x:'شعير مسلوق', f:'w'},
    {x:'خبز ذرة', f:'w'},
    {x:'ذرة مشوية أو مسلوقة', f:'w'},
    {x:'فشار طبيعي بدون إضافات', f:'w'}
  ]},
  {t:'بهارات ونكهات', items:[
    {x:'ملح طبيعي', f:'d2'},
    {x:'زعتر طبيعي', f:'w'},
    {x:'خل قصب السكر', f:'w'},
    {x:'زيتون مخلل', f:'w'}
  ]},
  {t:'دهون وزيوت', items:[
    {x:'قشطة طبيعية', f:'d2'},
    {x:'زيت ذرة أو عباد الشمس (للقلي)', f:'d'},
    {x:'طحينة سمسم طبيعية', f:'w'}
  ]},
  {t:'لحوم وبروتين', n:'قاعدة «يوم آه ويوم لأ»', items:[
    {x:'لحم بقري أو بتلو مسلوق', f:'a'},
    {x:'لحم ضاني', f:'a'},
    {x:'لحم ماعز', f:'a'},
    {x:'لحم إبل', f:'a'},
    {x:'لحم أرنب', f:'a'},
    {x:'لحم جاموسي', f:'a'},
    {x:'لحمة مفرومة سادة بملح فقط', f:'a'},
    {x:'كبدة الأنعام (ما عدا الدجاج)', f:'w'},
    {x:'كوارع مطبوخة', f:'w'},
    {x:'ممبار محشي', f:'w'}
  ]},
  {t:'أسماك وبروتين بحري', items:[
    {x:'سردين طازج مشوي', f:'w'},
    {x:'سمك بحري يتغذى على سمك', f:'w'}
  ]},
  {t:'طيور مسموحة', items:[
    {x:'حمام', f:'w'},
    {x:'سمان وطيور مهاجرة', f:'w'},
    {x:'يمام', f:'w'}
  ]},
  {t:'أجبان معتقة', n:'المعتّق فقط', items:[
    {x:'جودة (Gouda)', f:'w'},
    {x:'إيدام (Edam)', f:'w'},
    {x:'شيدر', f:'w'},
    {x:'إمنتال', f:'w'},
    {x:'ريكفورد وكشكفال', f:'w'},
    {x:'مثلثات مطبوخة (ما عدا الكيري)', f:'w'},
    {x:'جبن كريمي أكواب', f:'w'}
  ]},
  {t:'فواكه', n:'مقشّرة، ٢–٣ حبات في اليوم', items:[
    {x:'رمان', f:'w'},
    {x:'عنب أسود أو أحمر', f:'w'},
    {x:'تفاح', f:'w'},
    {x:'موز (واحدة كحد أقصى)', f:'w'},
    {x:'كرز', f:'w'},
    {x:'جوافة بدون بذر', f:'o'},
    {x:'برقوق وكمثرى وخوخ', f:'w'},
    {x:'مانجا معصورة', f:'o'},
    {x:'تين أسود', f:'w'},
    {x:'توت', f:'w'}
  ]},
  {t:'خضار', n:'ثلاثة أصناف فقط في النظام', items:[
    {x:'بطاطس', f:'d2'},
    {x:'محشي كوسا أو باذنجان', f:'o'}
  ]},
  {t:'مكسرات', items:[
    {x:'لوز طبيعي', f:'o'},
    {x:'فول سوداني', f:'w'},
    {x:'جوز (عين جمل)', f:'w'},
    {x:'كاجو', f:'w'},
    {x:'صنوبر', f:'w'},
    {x:'فستق حلبي', f:'w'}
  ]},
  {t:'حلويات', items:[
    {x:'حلاوة طحينية غامقة', f:'w'},
    {x:'حلاوة المولد (نوجا)', f:'w'},
    {x:'فواكه مجففة بدون سكر مضاف', f:'w'},
    {x:'مربى طبيعي', f:'w'},
    {x:'بسبوسة بدون بيض', f:'w'},
    {x:'شوكولاتة باعتدال', f:'d'},
    {x:'نوتيلا (صباحاً وليلاً)', f:'d'}
  ]},
  {t:'مشروبات ساخنة وأعشاب', items:[
    {x:'قهوة تركي', f:'d'},
    {x:'شاي أخضر', f:'w'},
    {x:'زعتر كمشروب', f:'w'}
  ]},
  {t:'عصائر', items:[
    {x:'عصائر معلبة من شركات معروفة', f:'w'},
    {x:'عصير جوز الهند', f:'o'}
  ]},
  {t:'عسل ومنتجات نحل', items:[
    {x:'عسل نحل طبيعي ١٠٠٪', f:'d'},
    {x:'شمع عسل', f:'w'},
    {x:'عسل أسود (دبس)', f:'w'}
  ]},
  {t:'نشويات مصنعة مسموحة', n:'الأنواع البسيطة بالملح فقط', items:[
    {x:'شيبسي', f:'w'},
    {x:'ليز', f:'w'},
    {x:'برنجلز كلاسيك', f:'w'}
  ]},
  {t:'مياه ومشروبات يومية', items:[
    {x:'ماء', f:'d2'},
    {x:'ماء بالعسل', f:'d'}
  ]}
];

/* ============ الممنوع ============ */
const BANNED = [
  {t:'الدقيق والمخبوزات', n:'٣٥ صنفاً — أكبر فئة ممنوعة', items:['خبز أبيض بكل أنواعه','عيش بلدي من دقيق أبيض','فينو وساندويتش','تورتيلا وصاج','باجيت وعيش فرنساوي','كرواسان وبريوش','دوناتس','مافن وكيك','إسباجيتي','مكرونة بأشكالها','نودلز','لازانيا ورافيولي','سمبوسة','فطائر','فطير مشلتت','بيتزا','بقلاوة','كنافة','قطايف','بسكويت وكوكيز','كاتو وجاتوه','تورتة','حلويات الدقيق الأبيض']},
  {t:'ألبان ومشتقات', n:'الحليب والزبادي والقشطة المصنعة', items:['حليب بقري طازج أو مبستر','حليب طويل الأمد UHT','حليب مركز','حليب بودرة','زبادي بأنواعه','لبن رايب','قشطة مصنعة','مشروبات حليب بالنكهات','آيس كريم بالحليب']},
  {t:'أجبان غير معتقة', items:['جبنة بيضاء (فيتا)','جبنة قريش','جبنة كيري','جبنة دمياطي','جبنة عكاوي','كل جبن غير معتّق']},
  {t:'دواجن وبيض', items:['دجاج مزارع','دجاج بلدي','بيض الدجاج','مايونيز وصلصات بالبيض','بط وإوز وديك رومي']},
  {t:'ورقيات', items:['خس','سبانخ','جرجير','ملوخية','رجلة','بقدونس وكزبرة ونعناع بكميات','بروكلي','قرنبيط','كرنب']},
  {t:'أسماك وقشريات', items:['بلطي وبوري (مزارع)','جمبري','كابوريا واستاكوزا','أخطبوط وحبار','محار']},
  {t:'خضار', items:['طماطم','خيار','كوسا (ما عدا المحشي)','فلفل','بصل','ثوم']},
  {t:'فواكه', items:['بطيخ','شمام وكنتالوب','أناناس']},
  {t:'بقوليات', n:'فئة كاملة ممنوعة', items:['فول بأنواعه','عدس','فاصوليا بيضاء وحمراء وسوداء','حمص','لوبيا','بازلاء','ترمس','فول صويا']},
  {t:'نشويات مصنعة', items:['مكرونة','نودلز وإندومي','كورن فليكس','بسكويت إفطار']},
  {t:'مشروبات غازية وصناعية', items:['كولا وبيبسي','سفن أب وسبرايت وفانتا','مشروبات طاقة','عصائر مركزة (تانج)','مياه منكهة','شاي مثلج معلّب','مشروبات كوفي شوب جاهزة','شربات صناعي']},
  {t:'عصائر طازجة', n:'الفاكهة كاملة أفضل من عصيرها', items:['عصير فواكه طازج']},
  {t:'بذور', n:'المسموح منها: السمسم والطحينة', items:['بذور الشيا','بذور الكتان','كينوا']},
  {t:'تدخين ومنبهات', items:['سجائر','شيشة ومعسل','سجائر إلكترونية','تبغ','مشروبات كافيين مركزة']},
  {t:'مكملات صناعية', items:['فيتامينات صناعية','بروتين واي','أدوية تنحيف','مسهلات صناعية']}
];

/* ============ الأساسيات والقواعد ============ */
const BASICS = ['أرز','بطاطس','تمر','زبدة','سكر'];

const RULES = [
  {t:'الأكل عند الجوع الحقيقي فقط', d:'الجوع الحقيقي يبدأ تدريجياً ويُشبع بأي مسموح؛ الجوع الكاذب يأتي فجأة ويطلب صنفاً بعينه.'},
  {t:'التوقف قبل الشبع التام', d:'قاعدة ٨٠٪: توقّف قبل أن تمتلئ، ليبقى الهضم خفيفاً.'},
  {t:'٢–٣ عناصر في الوجبة', d:'التنويع يكون بين الوجبات، لا داخل الوجبة الواحدة.'},
  {t:'الشرب عند العطش الحقيقي', d:'لا شرب أثناء الأكل، وبين الوجبة والمشروب ساعة على الأقل.'},
  {t:'الصيام أساسي', d:'الإثنين والخميس أسبوعياً، والأيام البيض ١٣ و١٤ و١٥ من الشهر الهجري، وصيام يومي ١٢–١٤ ساعة بين العشاء والفطور.'},
  {t:'«يوم آه ويوم لأ» للبروتين الحيواني', d:'يوم لحم أو سمك، ويوم راحة تُبنى وجباته على الأساسيات.'}
];

/* ============ أدوات ============ */
const AR_DAYS = ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const toAr = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const $ = s => document.querySelector(s);

/* ============ التبويبات ============ */
const views = {today:'v-today', week:'v-week', allowed:'v-allowed', banned:'v-banned', rules:'v-rules', src:'v-src'};
function show(v){
  if(!views[v]) v = 'today';
  Object.values(views).forEach(id => document.getElementById(id).classList.remove('is-on'));
  document.getElementById(views[v]).classList.add('is-on');
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('is-on', b.dataset.view === v));
  if(history.replaceState) history.replaceState(null,'','#'+v);
  window.scrollTo({top:0, behavior:'instant'});
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));

/* ============ اليوم ============ */
const todayIdx = new Date().getDay();            // 0 = الأحد
const todayRow = WEEK[(todayIdx + 1) % 7];       // WEEK يبدأ بالسبت
const dateStr = `${toAr(new Date().getDate())} ${AR_MONTHS[new Date().getMonth()]} ${toAr(new Date().getFullYear())}`;

const LS = 'tayyibat.v1';
const todayKey = new Date().toISOString().slice(0,10);
let state = {date: todayKey, done:{}};
try{
  const raw = JSON.parse(localStorage.getItem(LS) || 'null');
  if(raw && raw.date === todayKey && raw.done) state = raw;
}catch(e){}

function save(){ try{ localStorage.setItem(LS, JSON.stringify(state)); }catch(e){} }

function renderDay(){
  $('#todayName').textContent = AR_DAYS[todayIdx];
  $('#todayDate').textContent = dateStr;
  const plan = todayRow.fast
    ? 'صيام — الإفطار: ' + todayRow.meals['الإفطار']
    : 'غداء: ' + todayRow.meals['الغداء'];
  $('#todayPlan').textContent = plan;

  const tl = $('#timeline');
  tl.innerHTML = '';
  SLOTS.forEach((s, si) => {
    const isFast = todayRow.fast && s.t === 'الفطور';
    const items = isFast ? ['صيام حتى المغرب', 'الإفطار: ' + todayRow.meals['الإفطار']] : s.items;
    const wrap = document.createElement('div');
    wrap.className = 'slot' + (isFast ? ' fast' : '');
    const card = document.createElement('div');
    card.className = 'card';
    const head = document.createElement('div');
    head.className = 'slot-h';
    head.innerHTML = `<span class="slot-t">${s.t}</span><span class="slot-time">${isFast ? 'الفجر – المغرب' : s.time}</span>`;
    card.appendChild(head);
    const ul = document.createElement('ul');
    items.forEach((it, ii) => {
      const li = document.createElement('li');
      li.textContent = it;
      const key = si + ':' + ii;
      if(state.done[key]) li.classList.add('done');
      li.addEventListener('click', () => {
        li.classList.toggle('done');
        if(li.classList.contains('done')) state.done[key] = 1; else delete state.done[key];
        save(); progress();
      });
      ul.appendChild(li);
    });
    card.appendChild(ul);
    if(isFast){
      const h = document.createElement('p');
      h.className = 'hint';
      h.textContent = 'الإثنين والخميس صيام في هذا النظام.';
      card.appendChild(h);
    }
    if(s.hint && !isFast){
      const h = document.createElement('p');
      h.className = 'hint';
      h.textContent = s.hint;
      card.appendChild(h);
    }
    wrap.appendChild(card);
    tl.appendChild(wrap);
  });
  progress();
}

function progress(){
  const total = SLOTS.reduce((a,s) => a + ((todayRow.fast && s.t === 'الفطور') ? 2 : s.items.length), 0);
  const done = Object.keys(state.done).length;
  const pct = total ? Math.round(done / total * 100) : 0;
  $('#dayProgress').firstElementChild.style.width = pct + '%';
  $('#dayProgressLbl').textContent = `${toAr(done)} من ${toAr(total)}`;
}

/* ============ الأسبوع ============ */
function renderWeek(){
  const box = $('#weekList');
  box.innerHTML = '';
  WEEK.forEach(d => {
    const el = document.createElement('div');
    el.className = 'wday' + (d.d === AR_DAYS[todayIdx] ? ' today' : '') + (d.fast ? ' fast' : '');
    const tagCls = d.fast ? 'f' : (d.d === AR_DAYS[todayIdx] ? 't' : '');
    let meals = '';
    Object.entries(d.meals).forEach(([k,v]) => {
      meals += `<div class="wm"><em>${k}</em><span>${v}</span></div>`;
    });
    el.innerHTML = `<div class="wday-h"><b>${d.d}</b><span class="wday-tag ${tagCls}">${d.d === AR_DAYS[todayIdx] ? 'اليوم' : d.tag}</span></div><div class="wmeals">${meals}</div>`;
    box.appendChild(el);
  });
}

/* ============ المسموح والممنوع ============ */
function chip(text, f, em){
  const cls = f ? FREQ[f].cls : 'x';
  return `<span class="item ${cls}"><i class="f"></i>${text}${em ? `<em>${em}</em>` : ''}</span>`;
}

function renderAllowed(){
  const box = $('#allowedList');
  box.innerHTML = ALLOWED.map(c => {
    const items = c.items.map(it => {
      const fq = FREQ[it.f];
      return `<span class="item ${fq.cls}" data-q="${it.x}"><i class="f"></i>${it.x}<em>${fq.lbl}</em></span>`;
    }).join('');
    return `<div class="cat"><div class="cat-h"><b>${c.t}</b>${c.n ? `<i>${c.n}</i>` : ''}</div><div class="items">${items}</div></div>`;
  }).join('');

  $('#legend').innerHTML = Object.values(FREQ).map(f => `<span><i class="dot" style="background:${f.cls === 'g' ? '#2e8f66' : f.cls === 'y' ? '#c19a3e' : f.cls === 'p' ? '#8a6aa8' : '#4a6ea8'}"></i>${f.lbl} — ${f.hint}</span>`).join('');
}

function renderBanned(){
  $('#bannedList').innerHTML = BANNED.map(c => {
    const items = c.items.map(x => `<span class="item x" data-q="${x}"><i class="f"></i>${x}</span>`).join('');
    return `<div class="cat"><div class="cat-h"><b>${c.t}</b>${c.n ? `<i>${c.n}</i>` : ''}</div><div class="items">${items}</div></div>`;
  }).join('');
}

function wireSearch(inputSel, listSel, emptySel){
  const input = $(inputSel);
  input.addEventListener('input', () => {
    const q = input.value.trim();
    let any = false;
    document.querySelectorAll(listSel + ' .item').forEach(it => {
      const hit = !q || (it.dataset.q || '').includes(q);
      it.style.display = hit ? '' : 'none';
      if(hit) any = true;
    });
    document.querySelectorAll(listSel + ' .cat').forEach(cat => {
      const visible = [...cat.querySelectorAll('.item')].some(it => it.style.display !== 'none');
      cat.style.display = visible ? '' : 'none';
    });
    $(emptySel).hidden = any || !q;
  });
}

/* ============ القواعد ============ */
function renderRules(){
  $('#basics').innerHTML = BASICS.map((b,i) => `<div class="basic"><span>${toAr(i+1)}</span><b>${b}</b></div>`).join('');
  $('#rules').innerHTML = RULES.map((r, i) => `<div class="rule"><span class="n">${toAr(i+1)}</span><div><b>${r.t}</b><p>${r.d}</p></div></div>`).join('');
}

/* ============ تشغيل ============ */
renderDay();
renderWeek();
renderAllowed();
renderBanned();
renderRules();
wireSearch('#qAllowed', '#allowedList', '#emptyAllowed');
wireSearch('#qBanned', '#bannedList', '#emptyBanned');
show((location.hash || '#today').slice(1));
window.addEventListener('hashchange', () => show(location.hash.slice(1)));
