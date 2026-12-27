'use strict';
// أول هدف يضعه الأب، ثم تُحسب الأهداف بعده. k.g0 = بداية الهدف الأول، k.g1 = آخر آية فيه، k.gk = جوائز نالها قبل وضعه. لمن له تسميع فقط: k.gj = أول جزء، k.gd = اتجاه ما بعده
const frontier=k=>{const kn=known1(k);for(let s=Math.max(1,k.from-1);s>0;s--)for(let a=1;a<=cntA(s);a++)if(!kn(s,a))return[s,a];return null};
const gStep=(k,s)=>{const z=pzOf(k);return(z==='q'&&s>=78?2:z!=='j'&&s>=58?4:8)*37.5};
// المقطع التالي من ترتيب الحفظ بقدر T سطرًا: يقف عند نهاية سورة قريبة، وإلا فعند نهاية صفحة
function gNext([s,a],T){const us=[];let L=0,best=null;for(;s>0;s--,a=1){const a0=a;for(;a<=cntA(s);a++){L+=lines({a:[s,a],b:[s,a]});const e=a===cntA(s);if(e||pageOf([s,a+1])!==pageOf([s,a])){const x=Math.abs(L-T),df=x+(e&&x<=T*.2?0:T*.2);if(!best||df<=best.df)best={df,us:[...us,[s,a0,a]],to:e?[s-1,1]:[s,a+1]};if(L>T*1.25)return best}}us.push([s,a0,cntA(s)])}return best}
const usTo=([s,a],[z,b])=>s===z?[[s,a,b]]:[[s,a,cntA(s)],...R(z+1,s-1).reverse().map(x=>[x,1,cntA(x)]),[z,1,b]];
const gUnits=k=>{const o=[usTo(k.g0,k.g1)],[z,b]=k.g1;let at=b===cntA(z)?[z-1,1]:[z,b+1];while(at[0]>0){const n=gNext(at,gStep(k,at[0]));o.push(n.us);at=n.to}return o};
const gT=us=>us.length>1?'من '+segT(us[0])+' إلى '+segT(us.at(-1)):'سورة '+segT(us[0]);
const gDays=(k,L)=>Math.ceil(Math.ceil(L/(k.av||5))*7/6),gSet=k=>k.ty?!!k.gj:!!k.g1;
const lSeq=(k,j)=>(k.gd===1?j-k.gj:k.gj-j)+(k.gd===1?j<k.gj:j>k.gj?1:0)*60; // ترتيب الأجزاء ابتداءً من أول هدف
const goalNow=k=>gSet(k)?prizes(k).todo[0]:null,goalS=k=>{const p=goalNow(k);return p?`<small>الهدف: ${k.ty?p.l:segT(p.us.at(-1))}</small>`:''};
const goalLine=k=>{const p=goalNow(k);return p?`${p.l}، بقي ${pgT(Math.max(.1,p.L/15))}${k.ty?'':'، نحو '+dayT(gDays(k,p.L))}`:gSet(k)?'اكتملت الأهداف':'لم يُحدَّد بعد'};
const goalTip=()=>date===now()&&S.kids.some(k=>!gSet(k)&&(k.ty||frontier(k)))?'<button class="add" data-a="gl" style="min-height:44px;padding:4px">ضع أول هدف لكل واحد</button>':'';
const goalsBox=()=>box(`<h2>الأهداف</h2><p class="mut">ضع الهدف الأول، والتطبيق يحسب ما بعده. لكل هدف ${riyal(PRIZE)}.</p>${S.kids.map((k,i)=>`<button class="r ${cls(k)}" data-a="gf" data-v="${i}"><span><b style="color:var(--k)">${esc(k.name)}</b><span class="mut">${goalLine(k)}</span></span><span class="n" style="font-size:15px;color:var(--k)">${gSet(k)?'تغيير':'اختيار'}</span></button>`).join('')}<button data-a="x">إغلاق</button>`);
let GF=null;
function goalForm(i){const k=S.kids[i];if(k.ty)GF={k,j:goalNow(k)?.j||k.gj||prizes(k).todo[0]?.j||30,d:k.gd||0};else{const f=frontier(k);if(!f)return goalsBox();const p=goalNow(k),l=p?.us.at(-1),e=l&&(l[0]<f[0]||l[0]===f[0]&&l[2]>=f[1])?[l[0],l[2]]:(u=>[u[0],u[2]])(gNext(f,gStep(k,f[0])).us.at(-1));GF={k,f,e}}goalDraw()}
function goalDraw(){const{k,f,e,j,d}=GF,nm=s=>N(s)+'. '+SURAHS[s-1][0];let b;
  if(k.ty)b=`<div class="two"><label>أول جزء<select id="w3">${opt(R(1,30).reverse(),j,z=>'الجزء '+N(z))}</select></label><label>وبعده<select id="w4">${opt([0,1],d,z=>z?'الأجزاء التالية (نحو ٣٠)':'الأجزاء السابقة (نحو ١)')}</select></label></div>`;
  else{const us=usTo(f,e),L=us.reduce((t,[s,a,b])=>t+lines({a:[s,a],b:[s,b]}),0),to=e[1]===cntA(e[0])?[e[0]-1,1]:[e[0],e[1]+1],n=to[0]>0?gNext(to,gStep(k,to[0])).us:null;
    b=`<p class="mut">وصل إلى ${at(f)}</p><div class="two"><label>الهدف: إلى سورة<select id="w1">${opt(R(1,f[0]).reverse(),e[0],nm)}</select></label><label>إلى آية<select id="w2">${opt(R(e[0]===f[0]?f[1]:1,cntA(e[0])),e[1],N)}</select></label></div><p class="nt" style="margin:0">المقدار: ${pgT(Math.max(.1,L/15))}، نحو ${dayT(gDays(k,L))} بمعدل ${avT(k.av||5).replace(/ \(.*/,'')} في اليوم</p>${n?`<p class="mut">الهدف التالي: ${gT(n)}</p>`:''}`}
  box(`<form id="gg" style="padding:0"><h2>${gSet(k)?'هدف':'أول هدف'} ${esc(k.name)}</h2>${b}<button class="pri">حفظ الهدف</button><button type="button" data-a="gl" style="margin:0">رجوع</button></form>`,k.id)}
document.addEventListener('change',ev=>{const i=ev.target.id,n=+ev.target.value;if(!/^w[1-4]$/.test(i)||!GF)return;if(i==='w1')GF.e=[n,cntA(n)];if(i==='w2')GF.e[1]=n;if(i==='w3')GF.j=n;if(i==='w4')GF.d=n;goalDraw();$(i).focus()});
function saveGoal(){const{k,f,e,j,d}=GF;if(k.ty){k.gj=j;k.gd=d}else{const old=prizes(k).got.map(({l,d})=>({l,d}));if(pzOf(k)==='0')k.pz=pzDef(k);k.gk=old;k.g0=f;k.g1=e}save();render();goalsBox()}
const goalActs={gl:()=>goalsBox(),gf:v=>goalForm(+v)};
const goalOk=(x,day)=>{const ay=z=>Number.isInteger(z?.[0])&&z[0]>0&&z[0]<115&&Number.isInteger(z[1])&&z[1]>0&&z[1]<=cntA(z[0]);return x.kids.every(k=>(!k.g1||ay(k.g1)&&ay(k.g0)&&(k.g1[0]<k.g0[0]||k.g1[0]===k.g0[0]&&k.g1[1]>=k.g0[1]))&&(k.gj===undefined||Number.isInteger(k.gj)&&k.gj>0&&k.gj<31)&&(k.gd===undefined||k.gd===0||k.gd===1)&&(!k.gk||k.gk.every(p=>typeof p.l==='string'&&day(p.d))))};
