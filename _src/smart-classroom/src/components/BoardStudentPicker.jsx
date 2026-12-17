import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const colors = ['#174d8d','#216b61','#624488','#854316','#4f547e','#833e62']
export default function BoardStudentPicker({ students, onAward, onClose }) {
  const [picked, setPicked] = useState(null)
  const [error, setError] = useState(false)
  const committed = useRef(false), heading = useRef(null), point = useRef(null)
  const student = students.find(s=>s.id===picked)
  useLayoutEffect(() => { heading.current?.focus({preventScroll:true}) }, [])
  useLayoutEffect(() => { if (student) point.current?.focus({preventScroll:true}) }, [student?.id])
  const commit = () => {
    if (!student || committed.current) return
    committed.current=true
    if (onAward?.(student.id)) onClose()
    else { committed.current=false; setError(true) }
  }
  return createPortal(<section data-board-student-picker role="dialog" aria-label="اختيار طالب للمشاركة" dir="rtl" className="fixed inset-0 z-[110] flex flex-col p-2 sm:p-4" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();onClose()}}}>
    <header className="mx-auto flex w-fit flex-wrap items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-white px-3 py-1 font-extrabold text-blue-950 shadow-lg">
      <h2 ref={heading} tabIndex={-1}>اختر طالبًا للمشاركة</h2><span className="text-sm">{students.length} طالبًا</span><button type="button" className="min-h-11 rounded-lg bg-blue-50 px-2" onClick={onClose}>إغلاق</button>
    </header>
    <div className="min-h-0 flex-1 overflow-auto p-2"><div className="grid min-h-full justify-items-center" style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(105px,24%),1fr))',alignContent:'space-evenly',gap:10}}>
      {students.map((s,i)=><button type="button" key={s.id} data-board-student-circle={s.id} aria-pressed={picked===s.id} className="grid aspect-square w-[min(100%,90px)] place-items-center rounded-full border-2 border-white p-1 text-center text-xs font-extrabold leading-tight text-white shadow-lg sm:text-sm" style={{background:colors[i%colors.length],outline:picked===s.id?'3px solid #f59e0b':undefined}} onClick={()=>{setPicked(s.id);setError(false)}}><span className="line-clamp-3">{s.name}</span></button>)}
    </div></div>
    {student && <div className="mx-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-white px-3 py-1 font-extrabold text-blue-950 shadow-lg">
      <span>{student.name}</span><span className="text-xs sm:text-sm">+١ مشاركة{student.groupName ? ` · +١ لـ${student.groupName}` : ''}</span>
      <button type="button" ref={point} data-board-student-done className="min-h-11 rounded-lg bg-blue-800 px-3 text-white" onClick={commit}>تم</button>
      {error && <p className="w-full text-center text-sm text-red-700" role="alert">الطالب ليس في الفصل الحالي.</p>}
    </div>}
  </section>,document.fullscreenElement || document.body)
}
