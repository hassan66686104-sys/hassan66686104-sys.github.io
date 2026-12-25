// حساب أوقات الصلاة في الدوحة وجدول الجمعة. كل الأوقات بالدقائق من منتصف الليل بتوقيت قطر.
const RULES={
  start:13*60+30,   // بداية اللعب
  turn:30,          // دقائق كل دور
  before:5,         // يتوقف اللعب قبل الأذان
  after:40,         // ولا لعب بعد الأذان
  lunchBefore:30,   // الأكل: يبدأ قبل العصر
  lunchAfter:60     // وينتهي بعد أذان العصر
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

function build(y,m,d){
  const p=prayers(y,m,d),R=RULES;
  const stops=[
    {type:'pray',name:'الجمعة',adhan:p.dhuhr,from:p.dhuhr-R.before,to:p.dhuhr+R.after},
    {type:'lunch',name:'الأكل وصلاة العصر',adhan:p.asr,prayer:'العصر',from:p.asr-R.lunchBefore,to:p.asr+R.lunchAfter},
    {type:'pray',name:'صلاة المغرب',adhan:p.maghrib,prayer:'المغرب',from:p.maghrib-R.before,to:p.maghrib+R.after},
    {type:'pray',name:'صلاة العشاء',adhan:p.isha,prayer:'العشاء',from:p.isha-R.before,to:p.isha+R.after}
  ];
  const out=[],boys=[...BOYS],girls=[...GIRLS];let t=R.start,s=0;
  const turn=(name,o)=>{out.push({type:'turn',name,from:t,to:t+R.turn,...o});t+=R.turn};
  while(boys.length||girls.length){
    while(s<stops.length&&stops[s].to<=t)s++;
    const n=stops[s];
    if(!n||t+R.turn<=n.from){boys.length?turn(boys.shift()):turn(girls.shift(),{girl:1});continue}
    // دور الولد لا يكتمل قبل التوقف: تلعب البنات إلى نهاية وقت الصلاة (إلا وقت الأكل فلا أحد يلعب)
    if(n.type==='pray')while(girls.length&&t+R.turn<=n.to)
      turn(girls.shift(),{girl:1,prayer:n.prayer,adhan:n.adhan>=t&&n.adhan<t+R.turn?n.adhan:0});
    if(!boys.length&&!girls.length)break;
    if(n.from>t){out.push({type:'gap',from:t,to:n.from});t=n.from}
    if(n.to>t)out.push({...n,from:t});
    t=n.to;s++;
  }
  return{p,items:out};
}
if(typeof module!=='undefined')module.exports={prayers,build,RULES,BOYS,GIRLS};
