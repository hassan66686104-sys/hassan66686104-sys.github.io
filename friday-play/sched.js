// حساب أوقات الصلاة في الدوحة وجدول الجمعة. كل الأوقات بالدقائق من منتصف الليل بتوقيت قطر.
const RULES={
  start:13*60+30,   // بداية اللعب
  turn:30,          // دقائق كل دور
  before:5,         // يتوقف اللعب قبل الأذان
  after:40          // ولا لعب للأولاد بعد الأذان
};
const BOYS=['خالد الحسن','علي الحسن','عبدالعزيز الحسن','عبدالعزيز عبدالله','حمزة محمد','علي عبدالله'];
const GIRLS=['جنى محمد','حور محمد','حلا الحسن']; // أدوارهن وقت صلاة الأولاد

function prayers(y,m,d){
  const LAT=25.2854,LNG=51.5310,TZ=3,R=Math.PI/180;
  const sin=x=>Math.sin(x*R),cos=x=>Math.cos(x*R),acos=x=>Math.acos(x)/R;
  const jd0=Date.UTC(y,m-1,d)/864e5+2440587.5-LNG/360;
  const sun=t=>{ // t جزء من اليوم
    const D=jd0+t-2451545,g=357.529+.98560028*D,q=280.459+.98564736*D;
    const L=q+1.915*sin(g)+.020*sin(2*g),e=23.439-.00000036*D;
    const ra=Math.atan2(cos(e)*sin(L),cos(L))/R/15;
    let eq=(q/15-ra)%24;if(eq>12)eq-=24;if(eq<-12)eq+=24;
    return{dec:Math.asin(sin(e)*sin(L))/R,eq};
  };
  const noon=t=>12+TZ-LNG/15-sun(t).eq;
  const after=(t,alt)=>{const{dec}=sun(t);return noon(t)+acos((sin(alt)-sin(dec)*sin(LAT))/(cos(dec)*cos(LAT)))/15};
  let asr=15/24,mag=18/24;
  for(let i=0;i<3;i++){
    asr=after(asr,Math.atan(1/(1+Math.tan(Math.abs(LAT-sun(asr).dec)*R)))/R)/24;
    mag=after(mag,-.833)/24;
  }
  const r=h=>Math.round(h*60);
  const maghrib=r(mag*24);
  return{dhuhr:r(noon(.5)),asr:r(asr*24),maghrib,isha:maghrib+90};
}

// meals: أوقات الطعام المسجلة يدويًا [{from,to}]، و to=null يعني أن الطعام مستمر. now: الدقيقة الحالية
// absent: فترات الغياب [{name,from,to}]، و to=null يعني أنه ما زال غائبًا
function build(y,m,d,meals=[],now=0,absent=[]){
  const p=prayers(y,m,d),R=RULES,E=1e-6;
  const pray=(name,prayer,adhan)=>({type:'pray',name,prayer,adhan,from:adhan-R.before,to:adhan+R.after});
  // جمعة 25/12/2026 لُعبت على النظام القديم (الأكل مع العصر)، فتبقى كما كانت
  const old=y===2026&&m===12&&d===25;
  const stops=[pray('صلاة الجمعة','الجمعة',p.dhuhr),
    old?{type:'food',fixed:1,name:'الأكل وصلاة العصر',prayer:'العصر',adhan:p.asr,from:p.asr-30,to:p.asr+60}:pray('صلاة العصر','العصر',p.asr),
    pray('صلاة المغرب','المغرب',p.maghrib),pray('صلاة العشاء','العشاء',p.isha)];
  const food=meals.map(x=>({from:x.from,to:x.to==null?Math.max(now,x.from):x.to,open:x.to==null}));
  const out=[],boys=BOYS.map(name=>({name,left:R.turn})),girls=GIRLS.map(name=>({name,left:R.turn,girl:1}));
  let t=R.start,s=0,held=null; // held: من قطع الطعام دوره
  const add=(o,from,to)=>{if(o.open||to-from>1/60)out.push({...o,from,to})};
  const eat=()=>{const f=food.shift();add({type:'food',name:'وقت الطعام',open:f.open},Math.min(f.from,t),Math.max(f.to,Math.min(f.from,t)));return Math.max(t,f.to)};
  // يضيف فترة، ويقطعها إذا بدأ الطعام خلالها
  const span=(o,to)=>{
    if(food[0]&&food[0].from<to-E){const c=Math.max(t,food[0].from);add({...o,cut:o.type==='turn'},t,c);const did=c-t;t=c;t=eat();return did}
    add(o,to>t?t:to,to);const did=to-t;t=to;return did;
  };
  const away=(k,x)=>absent.some(a=>a.name===k.name&&a.from<=x+E&&(a.to==null||a.to>x+E));
  const pick=q=>q.find(k=>!away(k,t)),drop=k=>{const q=k.girl?girls:boys;q.splice(q.indexOf(k),1)};
  const play=(k,o)=>{
    drop(k);
    const leave=Math.min(...absent.filter(a=>a.name===k.name&&a.from>t+E).map(a=>a.from),1e9),end=Math.min(t+k.left,leave);
    const went=leave<t+k.left-E&&!(food[0]&&food[0].from<leave);
    k.left-=span({type:'turn',name:k.name,girl:k.girl,more:k.left<R.turn-E,went,...o},end);
    if(k.left>1/60){if(went)(k.girl?girls:boys).unshift(k);else held=k}
  };
  while(food[0]&&food[0].from<=t){if(food[0].to<=t&&!food[0].open)food.shift();else t=eat()} // طعام قبل بداية اللعب
  while(held||boys.length||girls.length){
    while(s<stops.length&&stops[s].to<=t+E)s++;
    const n=stops[s],mark=k=>n&&n.type==='pray'&&t+k.left>n.from+E?{prayer:n.prayer,adhan:n.adhan>=t&&n.adhan<t+k.left?n.adhan:0}:{};
    if(held){const k=held;held=null;(k.girl?girls:boys).unshift(k);
      if(k.girl&&!away(k,t)&&!(n&&n.fixed&&t+k.left>n.from+E)){play(k,mark(k));continue}}
    const boy=pick(boys),girl=pick(girls),k=boy||girl;
    if(!k){ // الباقون كلهم غائبون: ننتظر من رجع منهم، وإلا انتهى الجدول
      const back=Math.min(...absent.filter(a=>a.to!=null&&a.to>t+E&&[...boys,...girls].some(q=>q.name===a.name)).map(a=>a.to),1e9);
      if(back<1e9){span({type:'gap'},back);continue}
      break}
    if(!n||t+k.left<=n.from+E){play(k,{});continue}
    // دور الولد لا يكتمل قبل الصلاة: تلعب البنات إلى نهاية وقتها
    if(n.type==='pray'&&girl&&t+girl.left<=n.to+E){play(girl,mark(girl));continue}
    if(n.from>t+E){span({type:'gap'},n.from);continue}
    span(n,n.to);
  }
  while(food.length)t=eat();
  return{p,items:out};
}
if(typeof module!=='undefined')module.exports={prayers,build,RULES,BOYS,GIRLS};
