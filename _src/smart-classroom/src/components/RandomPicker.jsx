import { useEffect, useMemo, useRef, useState } from 'react'
import { Modal, Btn, Avatar } from './ui'
import { sfx } from '../lib/sound'
import { todayISO } from '../lib/utils'

// Random pick of a student or a group with a spinning animation and sounds.
// Already-picked items are skipped until everyone has been picked (then it starts over). Absent students are skipped.
export default function RandomPicker({ open, onClose, cls, idx, data }) {
  const [mode, setMode] = useState('student')
  const [shown, setShown] = useState(null)
  const [winner, setWinner] = useState(null)
  const [spinning, setSpinning] = useState(false)
  const [done, setDone] = useState({ student: new Set(), group: new Set() })
  const [onlyGroup, setOnlyGroup] = useState('')
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => { if (!open) { clearTimeout(timer.current); setSpinning(false); setWinner(null); setShown(null) } }, [open])

  const absent = useMemo(() => {
    const day = todayISO(), set = new Set()
    for (const a of data.sc_attendance.values()) if (a.day === day && a.status === 'absent') set.add(a.student_id)
    return set
  }, [data, open])
  const pool = useMemo(() => {
    if (mode === 'group') return idx.groups.map((g) => ({ id: g.id, g, label: g.name, color: g.color }))
    return idx.students.filter((s) => !absent.has(s.id) && (!onlyGroup || s.group_id === onlyGroup)).map((s) => ({ id: s.id, s, label: s.full_name, color: '#286c67' }))
  }, [mode, idx, absent, onlyGroup])
  const used = done[mode]
  const left = pool.filter((p) => !used.has(p.id))

  const spin = () => {
    if (spinning || !pool.length) return
    let cand = left
    if (!cand.length) { cand = pool; setDone((d) => ({ ...d, [mode]: new Set() })) }
    const pick = cand[Math.floor(Math.random() * cand.length)]
    setWinner(null); setSpinning(true)
    sfx.whoosh()
    const steps = 28 + Math.floor(Math.random() * 6)
    let i = 0
    const next = () => {
      i++
      if (i >= steps) {
        setShown(pick); setWinner(pick); setSpinning(false)
        setDone((d) => ({ ...d, [mode]: new Set([...(cand === pool ? [] : d[mode]), pick.id]) }))
        sfx.fanfare(); if (mode === 'student') speakName(pick.label); return
      }
      setShown(pool[Math.floor(Math.random() * pool.length)])
      sfx.tick(i)
      timer.current = setTimeout(next, 55 + Math.pow(i / steps, 3) * 330)
    }
    next()
  }
  const reset = () => setDone({ student: new Set(), group: new Set() })
  if (!open) return null
  const cur = shown
  return (
    <Modal open onClose={onClose} title="🎲 اختيار عشوائي"
      footer={<><Btn onClick={reset} disabled={spinning}>إعادة التصفير</Btn><Btn onClick={onClose}>إغلاق</Btn></>}>
      <div className="flex gap-2 mb-3">
        {[['student', '🧑‍🎓 طالب'], ['group', '👥 مجموعة']].map(([k, l]) => (
          <button key={k} disabled={spinning} onClick={() => { setMode(k); setShown(null); setWinner(null) }}
            className={`flex-1 py-1.5 rounded-lg text-sm border ${mode === k ? 'bg-brand-600 text-white border-brand-600' : 'bg-white border-slate-200 text-slate-600'}`}>{l}</button>
        ))}
      </div>
      {mode === 'student' && idx.groups.length > 0 && (
        <select className="w-full mb-3 rounded-lg border border-slate-200 px-2 py-1.5 text-sm" value={onlyGroup} onChange={(e) => { setOnlyGroup(e.target.value); setShown(null); setWinner(null) }}>
          <option value="">من كل الفصل</option>
          {idx.groups.map((g) => <option key={g.id} value={g.id}>من {g.name} فقط</option>)}
        </select>
      )}
      <div className={`rounded-2xl border-2 py-10 px-4 text-center min-h-[170px] grid place-items-center transition ${winner ? 'scale-105' : ''}`}
        style={{ borderColor: cur ? cur.color : '#e2e8f0', background: cur ? cur.color + '12' : '#f8fafc' }}>
        {!cur ? <div className="text-slate-400">{pool.length ? 'اضغط «ابدأ» لاختيار عشوائي' : mode === 'group' ? 'لا توجد مجموعات' : 'لا يوجد طلاب (الغائبون مستثنون)'}</div> : (
          <div>
            {cur.s && <div className="flex justify-center mb-2"><Avatar student={cur.s} size={winner ? 64 : 44} /></div>}
            <div className={`font-bold ${winner ? 'text-3xl' : 'text-2xl'}`} style={{ color: cur.color }}>{cur.label}</div>
            {winner && cur.g && <div className="text-sm text-slate-500 mt-1">{idx.students.filter((s) => s.group_id === cur.id).map((s) => s.full_name.split(' ')[0]).join(' • ')}</div>}
            {winner && <div className="text-2xl mt-2">🎉</div>}
          </div>
        )}
      </div>
      <div className="text-xs text-slate-400 mt-2 text-center">تبقّى {left.length} من {pool.length} (لا يتكرر الاسم حتى يُختار الجميع){mode === 'student' && absent.size ? ` • الغائبون اليوم مستثنون (${absent.size})` : ''}</div>
      <Btn variant="primary" size="lg" className="w-full mt-3" onClick={spin} disabled={spinning || !pool.length}>{spinning ? '...' : winner ? '🎲 اختيار آخر' : '🎲 ابدأ'}</Btn>
    </Modal>
  )
}
