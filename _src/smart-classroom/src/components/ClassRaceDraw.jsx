import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { createRaceSound } from '../lib/raceSound'
import { shortStudentName as nameOf } from '../lib/shortStudentName'
import './classRaceDraw.css'

function shuffled(list) {
  const a = [...list]
  for (let i=a.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]] }
  return a
}
const colors = ['#1b4ba3','#b62c36','#136b53','#6636a9','#8d4117','#086677']
function CarArt() {
  return <svg data-race-car-art aria-hidden="true" className="sc-race-car-art" viewBox="0 0 180 40" preserveAspectRatio="none">
    <path d="M4 24 8 18l29-2L60 5q6-3 14-3h38q12 0 22 9l11 8 22 3q10 2 10 9v3H4q-3-5 0-10Z" fill="currentColor" stroke="#f1f7ff" strokeWidth="1.5"/>
    <path d="m50 16 15-9h19v9Zm40-9h21q11 0 22 10l-43-1Z" fill="#bfe5f7" stroke="#16273d" strokeWidth="1.55"/>
    <path d="M12 20h23m103 0 28 5" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4"/>
    <path d="M3 28h10m151 0h12" stroke="#f8d48a" strokeWidth="4"/>
    <path d="M9 34h162" stroke="#101c27" strokeWidth="2"/>
  </svg>
}
export default function ClassRaceDraw({ students, onClose }) {
  const roster=[...new Map(students.filter(s=>s?.id).map(s=>[s.id,s])).values()]
  const [run,setRun]=useState(null), [winners,setWinners]=useState([]), [done,setDone]=useState(false), [muted,setMuted]=useState(false), [soundOK,setSoundOK]=useState(true)
  const serial=useRef(0), nodes=useRef(new Map()), frame=useRef(0), close=useRef(null), ownsFull=useRef(false), alive=useRef(false), sound=useRef(null)
  useEffect(()=>{alive.current=true;close.current?.focus({preventScroll:true});return()=>{
    alive.current=false;cancelAnimationFrame(frame.current);sound.current?.close();sound.current=null
    if(ownsFull.current && document.fullscreenElement===document.documentElement) document.exitFullscreen?.().catch(()=>{})
  }},[])
  const start=()=>{
    if(!roster.length || (run&&!done)) return
    if(!document.fullscreenElement) document.documentElement.requestFullscreen?.().then(()=>{
      if(alive.current) ownsFull.current=true
      else if(document.fullscreenElement===document.documentElement) document.exitFullscreen?.().catch(()=>{})
    }).catch(()=>{})
    if (!muted || sound.current) {
      try {
        sound.current ||= createRaceSound()
        if (!sound.current) setSoundOK(false)
        sound.current?.mute(muted)
        sound.current?.start()
      } catch {setSoundOK(false)}
    }
    const results=shuffled(roster).map((s,i)=>({s,time:i<3?6650+i*380:7980+2500*(i-3)/Math.max(1,roster.length-4),curve:.64+Math.random()*1.03}))
    setWinners([]);setDone(false);setRun({id:++serial.current,roster,results})
    close.current?.focus({preventScroll:true})
  }
  const toggleSound=()=>{
    const next=!muted
    setMuted(next)
    try {
      if(!next && run&&!done && !sound.current) {
        sound.current = createRaceSound()
        if(!sound.current) setSoundOK(false)
        sound.current?.start()
      }
      sound.current?.mute(next)
    } catch {setSoundOK(false)}
  }
  useEffect(()=>{
    if(!run) return
    let startTime=null, lastWinners=0
    const tick=t=>{
      startTime ??= t
      const elapsed=t-startTime
      let crossed=0
      for (const {s,time,curve} of run.results) {
        const age=Math.min(elapsed/time,1)
        const progress=Math.pow(age,curve)
        const el=nodes.current.get(s.id)
        if(el) {
          el.style.setProperty('--race-progress',String(progress))
          el.dataset.crossed=age===1?'true':'false'
        }
        if(age===1) crossed++
      }
      const podium=Math.min(3,crossed)
      if(podium!==lastWinners) {
        for(let i=lastWinners;i<podium;i++) sound.current?.cheer(i)
        lastWinners=podium
        setWinners(run.results.slice(0,podium).map(x=>x.s))
      }
      if(crossed<run.results.length) frame.current=requestAnimationFrame(tick)
      else {sound.current?.finish();setDone(true)}
    }
    frame.current=requestAnimationFrame(tick)
    return()=>cancelAnimationFrame(frame.current)
  },[run])
  const runners=run?.roster||roster
  return createPortal(<section data-class-race role="dialog" aria-modal="true" aria-label="سباق سيارات الفصل" dir="rtl" className="sc-class-race fixed inset-0 z-[110] flex flex-col" onKeyDown={e=>{if(e.key==='Escape' && !document.fullscreenElement){e.stopPropagation();onClose()}}}>
    <header className="sc-race-head flex flex-wrap items-center justify-between gap-2 p-2 sm:px-4">
      <div><h2 className="text-lg font-black sm:text-2xl">سباق سيارات الفصل</h2><p className="text-xs font-bold sm:text-sm">{runners.length} متسابقًا · أول ثلاثة يعبرون خط النهاية</p></div>
      <div className="flex flex-wrap gap-2"><button type="button" data-race-sound aria-label={muted?'شغّل صوت السباق':'اكتم صوت السباق'} title={soundOK?undefined:'الصوت غير متاح في هذا المتصفح'} disabled={!soundOK} className="min-h-11 rounded-xl border border-blue-200 px-3 font-bold" onClick={toggleSound}>{soundOK?(muted?'الصوت مكتوم':'الصوت يعمل'):'الصوت غير متاح'}</button><button type="button" data-start-race disabled={!roster.length||Boolean(run&&!done)} className="min-h-11 rounded-xl bg-amber-300 px-3 font-black text-slate-950 disabled:opacity-60" onClick={start}>{done?'سباق جديد':run?'السباق جارٍ':'ابدأ السباق'}</button><button type="button" ref={close} className="min-h-11 rounded-xl border border-blue-200 bg-white px-3 font-bold text-blue-950" onClick={onClose}>رجوع</button></div>
    </header>
    <div className="sc-race-podium" aria-live="polite">{winners.length ? <ol data-race-winners aria-label="الفائزون بالسباق">{winners.map((s,i)=><li key={s.id} data-winner-id={s.id}><strong>{i+1}</strong> {nameOf(s)}</li>)}</ol> : <span>{run?'بانتظار عبور خط النهاية':'كل اسم على سيارته'}</span>}</div>
    <div className="sc-race-scroll min-h-0 flex-1 overflow-auto" dir="ltr">
      <div className="sc-race-circuit" key={run?.id||0} style={{'--race-lanes':Math.max(1,runners.length)}}>
        <div className="sc-race-finish" aria-hidden="true"><span dir="rtl">النهاية</span></div>
        {runners.map((s,i)=><div key={s.id} data-race-runner={s.id} className="sc-race-lane">
          <div className="sc-race-car" ref={el=>{if(el)nodes.current.set(s.id,el);else nodes.current.delete(s.id)}} style={{'--car-color':colors[i%colors.length]}} title={nameOf(s)}>
            <CarArt/><span dir="rtl" data-car-name>{nameOf(s)}</span><i aria-hidden="true"/><i aria-hidden="true"/>
          </div>
        </div>)}
      </div>
    </div>
  </section>,document.body)
}
