'use strict';
// صورة كل ابن: يختارها من صفحته، وتُصغَّر وتُشفَّر في هاتفه بمفتاح رمز الأبناء، ثم تظهر عند الأب. لا تدخل في السجل ولا في نسخته
const PK=window.KIDS_PAGE?'quran-abnaa-kids-pics':'quran-abnaa-v1-pics';let PX={};
const picOk=u=>typeof u==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);
try{PX=Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(PK))||{}).filter(([k,v])=>/^k[1-9]$/.test(k)&&picOk(v.u)))}catch{}
const keepP=()=>{try{localStorage.setItem(PK,JSON.stringify(PX))}catch{}};
const pic=(k,c='')=>PX[k.id]?`<img class="av ${c}" src="${PX[k.id].u}" alt="">`:'';
// ما وصل من الصور: r.p = {ابن: {at, d}}، وd فارغ إذا كانت الصورة عندنا. ما شُفّر برمز قديم يبقى على نسخته المحلية
async function picsPull(r,key){if(r.error)return false;let ch=false;for(const k in PX)if(!r.p[k]&&!r.keep){delete PX[k];ch=true}
  for(const k in r.p){const{at,d}=r.p[k];if(!d)continue;try{const u=await unseal(d,key(k));if(picOk(u)){PX[k]={u,at};ch=true}}catch{}}
  if(ch)keepP();return ch}
async function picSend(i,key,kid,u){const r=await rpc('qw_kid_pic',{i,d:u?await seal(u,key):null});if(!r.ok)throw Error('net');if(u)PX[kid]={u,at:r.at};else delete PX[kid];keepP()}
// عند الأب: بعد كل مزامنة. وإذا تغيّر رمز أُعيد تشفير الصور بالرموز الجديدة
async function picsSync(me){const l=coded();if(!l.length)return;const K={};for(const k of l)K[k.id]=await keyOf(me,k.sh);if(me.pp){for(const k of l)if(PX[k.id])await picSend(K[k.id].a,K[k.id].k,k.id,PX[k.id].u);me.pp=0}
  if(await picsPull(await rpc('qw_kids_pics',{u:me.u,a:me.a,h:Object.fromEntries(Object.entries(PX).map(([k,v])=>[k,v.at]))}),k=>K[k].k)&&!$('d').open&&view!=='set')render()}
const picActs={picd:v=>{const k=S.kids[v];box(`<h2>حذف صورة ${esc(k.name)}</h2><p>تُحذف من هنا ومن صفحة الأبناء، ويمكنه اختيار غيرها.</p><p id="pe" class="g1" role="alert"></p><button data-a="picd2" data-v="${v}" style="color:var(--fix)">حذف الصورة</button><button data-a="x">إلغاء</button>`,k.id)},
  picd2:async v=>{try{const k=S.kids[v],s=await keyOf(acc,k.sh);await picSend(s.a,s.k,k.id,null);shut()}catch{if($('pe'))$('pe').textContent='تعذّر الاتصال. حاول مرة أخرى.'}}};
// في صفحة الابن: اختيار الصورة وضبطها داخل الدائرة بالسحب والتكبير
let CR=null;
function cropOpen(file){const im=new Image(),url=URL.createObjectURL(file);im.onerror=()=>{URL.revokeObjectURL(url);box('<h2>لم تُفتح الصورة</h2><p>اختر صورة أخرى.</p><button data-a="x">إغلاق</button>')};
  im.onload=()=>{const m=Math.min(im.naturalWidth,im.naturalHeight);if(!m)return im.onerror();CR={im,url,m,z:1,x:im.naturalWidth/2,y:im.naturalHeight>im.naturalWidth?im.naturalWidth*.55:im.naturalHeight/2};
    box('<h2>صورتي</h2><p class="mut">حرّك الصورة بإصبعك، وكبّرها بالشريط</p><canvas id="cv" width="288" height="288"></canvas><input type="range" id="cz" min="1" max="4" step="0.02" value="1" aria-label="تكبير الصورة"><p id="pe" class="g1" role="alert"></p><button class="pri" id="cs">حفظ الصورة</button><button data-a="x">إلغاء</button>',Z.who);cropDraw();const c=$('cv');let p=null;
    c.onpointerdown=e=>{p=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(!p)return;const f=CR.m/CR.z/c.clientWidth;CR.x-=(e.clientX-p[0])*f;CR.y-=(e.clientY-p[1])*f;p=[e.clientX,e.clientY];cropDraw()};c.onpointerup=c.onpointercancel=()=>p=null;
    $('cz').oninput=e=>{CR.z=+e.target.value;cropDraw()};$('cs').onclick=cropSave};im.src=url}
function cropDraw(){const{im,m,z}=CR,s=m/z,h=s/2,g=$('cv').getContext('2d');CR.x=Math.max(h,Math.min(im.naturalWidth-h,CR.x));CR.y=Math.max(h,Math.min(im.naturalHeight-h,CR.y));g.fillStyle='#fff';g.fillRect(0,0,288,288);g.imageSmoothingQuality='high';g.drawImage(im,CR.x-h,CR.y-h,s,s,0,0,288,288)}
async function cropSave(){const b=$('cs');b.disabled=true;$('pe').textContent='لحظات…';try{const u=$('cv').toDataURL('image/jpeg',.82);await picSend(Z.a,Z.k,Z.who,u);URL.revokeObjectURL(CR.url);shut()}catch{if($('pe')){$('pe').textContent='تعذّر الإرسال. تأكد من الإنترنت وحاول مرة أخرى.';b.disabled=false}}}
