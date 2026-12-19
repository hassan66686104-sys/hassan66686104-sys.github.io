import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Ico } from '../components/Icon'
import Logo from '../components/Logo'
import { sfx } from '../lib/sound'
const SCENES=[['teams','الفرق والنقاط'],['timer','المؤقت']]
// Keep display data limited to the two approved scenes.
export function projectorModel(idx){
 return { teams:(idx?.groups||[]).map((g, rosterIndex)=>({id:g.id,name:g.name,rosterIndex,points:Math.max(0,Number(g.points)||0),color:/^#[\da-f]{6}$/i.test(g.color||'')?g.color:'#1f6fc5'})).sort((a,b)=>b.points-a.points) }
}
export default function ProjectorView({model,close,addPoints}){
 const [scene,setScene]=useState('teams'),[controls,setControls]=useState(true),[deadline,setDeadline]=useState(null),[seconds,setSeconds]=useState(0),[sound,setSound]=useState(false);
 const panel=useRef(null), hide=useRef(null), hadFull=useRef(false);
 const show=()=>{setControls(true);clearTimeout(hide.current);hide.current=setTimeout(()=>{if(!panel.current?.querySelector(':focus-visible'))setControls(false)},4800)};
 useEffect(()=>{const root=document.getElementById('root');const before=document.activeElement;const priorInert=root?.inert;if(root)root.inert=true;document.body.classList.add('sc-projector-mode');panel.current?.querySelector('button')?.focus();show();const key=(e)=>{if(e.key==='Escape'){e.stopPropagation();close()}else show()};const full=()=>{if(document.fullscreenElement)hadFull.current=true;else if(hadFull.current)close()};document.addEventListener('keydown',key,true);document.addEventListener('fullscreenchange',full);return()=>{clearTimeout(hide.current);document.body.classList.remove('sc-projector-mode');if(root)root.inert=priorInert;before?.focus?.({preventScroll:true});document.removeEventListener('keydown',key,true);document.removeEventListener('fullscreenchange',full);if(document.fullscreenElement===document.documentElement)document.exitFullscreen?.().catch(()=>{})}},[]);
 useEffect(()=>{if(!deadline)return;const tick=()=>{const remain=Math.max(0,Math.ceil((deadline-Date.now())/1000));setSeconds(remain);if(!remain){setDeadline(null);if(sound)sfx.chime()}};tick();const t=setInterval(tick,250);return()=>clearInterval(t)},[deadline,sound]);
 const btn='rounded-xl bg-white text-[#0b4767] px-4 py-2 font-bold min-h-11 shadow';
 return createPortal(<div ref={panel} role="dialog" aria-modal="true" aria-label="وضع البروجكتر" data-projector className="sc-projector-shell fixed inset-0 z-[999999] flex flex-col bg-[#1f6fc5] text-white" dir="rtl" onPointerMove={show} onTouchStart={show} onFocusCapture={show}>
  <header className="sc-projector-header flex shrink-0 items-center gap-2 sm:gap-3"><span className="hidden min-[350px]:contents"><Logo size={42}/></span><h1 className="text-lg sm:text-4xl font-extrabold flex-1 min-w-0">وضع البروجكتر</h1><button className={btn+' shrink-0 px-3 sm:px-4 whitespace-nowrap'} onClick={close}>خروج من العرض</button></header>
  <div className="sc-projector-scroll flex-1 min-h-0 overflow-auto pt-3 sm:pt-4">
  <nav className={'flex flex-wrap gap-2 mb-5 transition-opacity '+(controls?'':'opacity-0 pointer-events-none')} aria-label="مشاهد العرض">{SCENES.map(([key,label])=><button key={key} className={btn+(scene===key?' ring-4 ring-amber-300':'')} aria-pressed={scene===key} onClick={()=>setScene(key)}>{label}</button>)}</nav>
  {scene==='timer'&&<div className="text-center mt-12"><div className="font-extrabold tabular-nums mb-6" style={{fontSize:'clamp(3.5rem,17vw,12rem)'}}>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</div><div className="flex flex-wrap justify-center gap-3">{[1,3,5,10].map(n=><button key={n} className={btn} onClick={()=>{setSeconds(n*60);setDeadline(Date.now()+n*60000)}}>{n} د</button>)}<button className={btn} onClick={()=>setDeadline(null)}>إيقاف</button><label className="px-2 py-2"><input type="checkbox" checked={sound} onChange={e=>setSound(e.target.checked)}/> صوت انتهاء</label></div></div>}
  {scene==='teams'&&<div data-projector-team-grid className="sc-responsive-team-grid grid gap-4">{model.teams.map((g,i)=><article key={g.id} className="bg-white text-[#0b4767] p-3 rounded-2xl text-center border-t-8" style={{borderColor:g.color}}><p className="text-xl font-bold">{i+1}. {g.name}</p><p className="text-6xl font-extrabold my-3">{g.points}</p><div className="flex gap-2 justify-center" dir="ltr">{[1,5,-1].map(x=><button className="min-h-11 rounded-lg px-4 bg-blue-100 font-bold" key={x} onClick={()=>addPoints(g.id,x)}>{x>0?'+'+x:x}</button>)}</div></article>)}{!model.teams.length&&<p>لا توجد فرق لهذا الصف.</p>}</div>}
  </div>
 </div>,document.body)
}
