import { Ico } from '../components/Icon'
import QuickCoin from '../components/QuickCoin'
import { useMemo, useState, useEffect } from 'react'
import { Avatar, inputCls, Empty, Card } from '../components/ui'
import { update, toast } from '../lib/store'
import { phonesOf, waLink, showNum, normPhone, infoOf, exportParentsVcf } from '../lib/contacts'
import { LEVELS, levelOf, levelMeta, goodOf, badOf } from '../lib/studentdata'
import { byName, dn, showLevels, arN, AR_STUDENT } from '../lib/utils'
import ParentMessage from '../components/ParentMessage'

const BG = '#1f6fc5'

export default function StudentsView({ cls, idx, openStudent }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  useEffect(() => { const f = async () => { try { const n = await exportParentsVcf(cls, idx.students); n ? toast(`جاهز: ${n} رقم. اختر «جهات الاتصال» لحفظ الكل`, 'success') : toast('لا توجد أرقام', 'error') } catch (e) { toast('تعذّر: ' + (e.message || e), 'error') } }; window.addEventListener('sc-students-vcf', f); return () => window.removeEventListener('sc-students-vcf', f) }, [cls, idx.students])
  const list = useMemo(() => idx.students.filter((s) => !q || s.full_name.includes(q)).sort(byName), [idx.students, q])
  const cur = sel ? idx.students.find((s) => s.id === sel) : null
  return (
    <div className="pg-white min-h-[calc(100dvh-4.2rem)] p-3 sm:p-5" style={{ background: '#fff' }}>
      <div className="max-w-6xl mx-auto">
        <div className="sc-students-head flex items-center gap-3 mb-3 flex-wrap" style={{ color: '#0c2a44' }}>
          <h2 className="flex items-center gap-2 font-extrabold text-xl"><Ico n="cap" size="22" /> الطلاب · {cls.name}</h2>
          <span className="text-sm text-slate-500">{arN(idx.students.length, AR_STUDENT)}</span>
          
          <input className={inputCls + ' max-w-xs ms-auto'} style={{ background: '#f3f8fb', border: '1px solid #b9cbd9', color: '#0c2a44' }} aria-label="بحث بالاسم" placeholder="بحث بالاسم…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {!idx.students.length && <Empty icon={<Ico n="cap" size="2.5rem" />} title="لا يوجد طلاب في هذا الفصل"><button onClick={() => window.dispatchEvent(new Event('sc-add-students'))} className="rounded-xl bg-brand-700 text-white font-bold px-5 py-3">＋ إضافة طلاب</button></Empty>}
        {q && !list.length && !!idx.students.length && <Empty icon={<Ico n="search" size="2.5rem" />} title="لا يوجد طالب بهذا الاسم" />}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => {
            const lm = levelMeta(levelOf(s, idx)); const SL = showLevels()
            return (
              <div key={s.id} className="stu-card sc-students-card rounded-xl overflow-hidden" style={{ '--student-accent': SL ? lm.color : '#d8e5f1' }}>
                <div className="flex items-center gap-2 px-2.5 py-1.5">
                  <button onClick={() => openStudent(s.id)} className="flex items-center gap-2.5 flex-1 min-w-0 text-start pressable">
                    <Avatar student={s} size={42} className="ring-2 ring-blue-100" />
                    <span className="flex-1 min-w-0">
                      <span className="block font-extrabold truncate" style={{ color: '#0c2a44' }}>{dn(s.full_name)}</span>
                      {SL && lm.v > 0 && <span className="inline-block mt-0.5 text-[11px] font-bold text-white rounded-full px-2 leading-5" style={{ background: lm.color }}>{lm.icon} {lm.label}</span>}
                      
                    </span>
                  </button>
                  <QuickCoin student={s} compact />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Sec({ embed, title, children }) {
  if (embed) return <Card title={title}><div className="px-3 pb-2 pt-0">{children}</div></Card>
  return <section className="rounded-2xl p-3 glass-sec"><div className="font-bold text-white mb-2">{title}</div>{children}</section>
}

export function Sheet({ s, idx, onClose, openStudent, embed }) {
  const [pmOpen, setPmOpen] = useState(false)
  const info = infoOf(s) || {}
  const ph = phonesOf(s)
  const mates = idx.students.filter((x) => x.id !== s.id).sort(byName)
  const patchInfo = (id, patch) => { const t = idx.students.find((x) => x.id === id); update('sc_students', id, { info: { ...(t?.info || {}), ...patch } }) }
  // compatibility is symmetric: marking B for A also marks A for B
  const toggle = (kind, other) => {
    const opp = kind === 'good' ? 'bad' : 'good'
    const has = (kind === 'good' ? goodOf(s) : badOf(s)).includes(other.id)
    const add = (arr, id) => (arr.includes(id) ? arr : [...arr, id])
    const del = (arr, id) => arr.filter((x) => x !== id)
    const get = (st, k) => (k === 'good' ? goodOf(st) : badOf(st))
    patchInfo(s.id, { [kind]: has ? del(get(s, kind), other.id) : add(get(s, kind), other.id), [opp]: del(get(s, opp), other.id) })
    patchInfo(other.id, { [kind]: has ? del(get(other, kind), s.id) : add(get(other, kind), s.id), [opp]: del(get(other, opp), s.id) })
  }
  const lv = levelOf(s, idx)
  const chips = (kind, color) => (
    <div className="flex flex-wrap gap-1.5">
      {mates.map((m) => {
        const on = (kind === 'good' ? goodOf(s) : badOf(s)).includes(m.id)
        const other = (kind === 'good' ? badOf(s) : goodOf(s)).includes(m.id)
        return <button key={m.id} onClick={() => toggle(kind, m)} className={'rounded-full px-3 py-1.5 text-sm font-semibold border-2 transition active:scale-95 ' + (on ? 'text-white' : other ? 'bg-slate-100 text-slate-400 border-slate-200' : 'bg-white text-slate-700 border-slate-200')} style={on ? { background: color, borderColor: color } : undefined}>{m.full_name.split(/\s+/).slice(0, 2).join(' ')}</button>
      })}
    </div>
  )
  const body = (
        <div className={(embed ? "p-3 space-y-2" : "p-4 space-y-4") + " rounded-t-3xl"}>
          <Sec embed={embed} title={<><Ico n="users" /> ولي الأمر</>}>
            <input className={inputCls + ' mb-2'} placeholder="اسم ولي الأمر (اختياري)" defaultValue={s.info?.guardian || ''} key={'g' + s.id} onBlur={(e) => e.target.value.trim() !== (s.info?.guardian || '') && patchInfo(s.id, { guardian: e.target.value.trim(), guardianSet: true })} />
            {ph.length ? <div className="space-y-1.5">{ph.map((p, i) => (
              <div key={i} className="flex gap-1.5">
                <a href={waLink(p.num)} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-lg py-1.5 px-2.5 text-white text-sm font-bold flex items-center gap-2" style={{ background: '#16a34a' }}><Ico n="chat" /> <span>{p.label}</span><span dir="ltr" className="opacity-90 text-xs ms-auto">{showNum(p.num)}</span></a>
                <a href={`tel:+${normPhone(p.num)}`} aria-label="اتصال بولي الأمر" className="rounded-lg px-3 grid place-items-center bg-white border border-emerald-200 text-base"><Ico n="phone" /></a>
              </div>))}</div> : <div className="text-sm text-slate-400">لا توجد أرقام. استوردها من ملف المدرسة (الإعدادات ← البيانات).</div>}
            <button onClick={() => setPmOpen(true)} className="mt-2 w-full rounded-lg py-2.5 text-sm font-extrabold text-white" style={{ background: '#1f6fc5', touchAction: 'manipulation' }}>رسالة لولي الأمر</button>
            {pmOpen && <ParentMessage student={s} onClose={() => setPmOpen(false)} />}
            {(info.email || info.bdate || info.parentQid) && <div className="mt-2 text-sm text-slate-600 space-y-1">{info.bdate && <div><Ico n="calendar" /> {info.bdate}</div>}{info.email && <div dir="ltr" className="text-start"><Ico n="send" /> {info.email}</div>}{info.parentQid && <div><Ico n="clipboard" /> هوية الولي: <span dir="ltr">{info.parentQid}</span></div>}</div>}
          </Sec>
          {embed ? <Sec embed title={<><Ico n="chart" /> المستوى <span className="text-xs font-normal text-slate-400">({LEVELS.find((l) => l.v === lv)?.label || 'تلقائي'}{!s.info?.lvl ? '، تلقائي من الدرجات' : ''})</span></>}><details><summary className="text-sm font-bold text-brand-700 cursor-pointer">عرض / تعديل</summary><div className="mt-2"><div className="grid grid-cols-4 gap-1.5">{LEVELS.map((l) => (
              <button key={l.v} onClick={() => patchInfo(s.id, { lvl: s.info?.lvl === l.v ? null : l.v })} className={'rounded-xl py-2 text-xs font-bold border-2 active:scale-95 ' + (lv === l.v ? 'text-white' : 'bg-white text-slate-600 border-slate-200')} style={lv === l.v ? { background: l.color, borderColor: l.color } : undefined}><div className="text-xl">{l.icon}</div>{l.label}</button>))}</div></div></details></Sec>
          : showLevels() && <Sec title={<><Ico n="chart" /> المستوى {!s.info?.lvl && <span className="text-xs font-normal text-slate-400">(تلقائي من الدرجات حتى تختار)</span>}</>}>
            <div className="grid grid-cols-4 gap-1.5">{LEVELS.map((l) => (
              <button key={l.v} onClick={() => patchInfo(s.id, { lvl: s.info?.lvl === l.v ? null : l.v })} className={'rounded-xl py-2 text-xs font-bold border-2 active:scale-95 ' + (lv === l.v ? 'text-white' : 'bg-white text-slate-600 border-slate-200')} style={lv === l.v ? { background: l.color, borderColor: l.color } : undefined}><div className="text-xl">{l.icon}</div>{l.label}</button>))}</div>
          </Sec>}
          {embed ? <Sec embed title={<><Ico n="users" /> ينسجم مع <span className="text-xs font-normal text-slate-400">({goodOf(s).length})</span></>}><details><summary className="text-sm font-bold text-brand-700 cursor-pointer">عرض / تعديل</summary><div className="mt-2">{chips('good', '#16a34a')}</div></details></Sec>
          : <details className="rounded-2xl p-3 glass-sec">
            <summary className="font-bold text-emerald-200 cursor-pointer"><Ico n="users" /> ينسجم مع <span className="text-xs font-normal opacity-80">({goodOf(s).length})</span></summary><div className="mt-2">{chips('good', '#16a34a')}</div>
          </details>}
          {embed ? <Sec embed title={<><Ico n="alert" /> لا ينسجم مع <span className="text-xs font-normal text-slate-400">({badOf(s).length})</span></>}><details><summary className="text-sm font-bold text-brand-700 cursor-pointer">عرض / تعديل</summary><div className="mt-2">{chips('bad', '#dc2626')}</div></details></Sec>
          : <details className="rounded-2xl p-3 glass-sec">
            <summary className="font-bold text-rose-200 cursor-pointer"><Ico n="alert" /> لا ينسجم مع <span className="text-xs font-normal opacity-80">({badOf(s).length})</span></summary><div className="mt-2">{chips('bad', '#dc2626')}</div>
          </details>}
          {openStudent && <button onClick={() => { onClose(); openStudent(s.id) }} className="glossy pressable w-full py-3 rounded-2xl text-white font-bold" style={{ background: '#1f6fc5' }}><Ico n="file" /> فتح الملف الكامل</button>}
        </div>
  )
  if (embed) return body
  return (
    <div className="fixed inset-0 z-[120] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="drawer-body dw-white w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto pop-in" style={{ background: '#fff' }} onClick={(e) => e.stopPropagation()}>
        <div className="text-white p-4 flex items-center gap-3 rounded-t-3xl" style={{ background: BG, borderBottom:'1px solid rgba(255,255,255,.35)' }}>
          <Avatar student={s} size={64} className="ring-4 ring-white/80" />
          <div className="flex-1 min-w-0"><div className="font-extrabold text-xl leading-tight flex items-center gap-2">{dn(s.full_name)}<QuickCoin student={s} /></div><div className="text-sm opacity-90">{info.nameEn || ''}</div></div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-white/20 text-lg">✕</button>
        </div>
        {body}
      </div>
    </div>
  )
}
