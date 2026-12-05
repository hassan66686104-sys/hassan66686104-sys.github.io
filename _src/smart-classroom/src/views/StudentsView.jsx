import { useMemo, useState } from 'react'
import { Avatar, inputCls, Empty } from '../components/ui'
import { update, toast } from '../lib/store'
import { phonesOf, waLink, showNum, normPhone, infoOf, exportParentsVcf } from '../lib/contacts'
import { LEVELS, levelOf, levelMeta, goodOf, badOf } from '../lib/studentdata'
import { byName, dn } from '../lib/utils'

const BG = 'radial-gradient(circle at 20% 0%,#1fa59a,#0f7381 55%,#0b4d66)'

export default function StudentsView({ cls, idx, openStudent }) {
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(null)
  const list = useMemo(() => idx.students.filter((s) => !q || s.full_name.includes(q)).sort(byName), [idx.students, q])
  const cur = sel ? idx.students.find((s) => s.id === sel) : null
  return (
    <div className="min-h-[calc(100dvh-4.2rem)] p-3 sm:p-5" style={{ background: BG }}>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-3 flex-wrap text-white">
          <div className="font-extrabold text-xl">👨‍🎓 الطلاب · {cls.name}</div>
          <span className="text-sm text-white/80">{idx.students.length} طالب</span>
          {idx.students.some((s) => phonesOf(s).length) && <button onClick={async () => { try { const n = await exportParentsVcf(cls, idx.students); n ? toast(`جاهز: ${n} رقم. اختر «جهات الاتصال» لحفظ الكل`, 'success') : toast('لا توجد أرقام', 'error') } catch (e) { toast('تعذّر: ' + (e.message || e), 'error') } }} className="glossy pressable rounded-xl bg-emerald-600 text-white text-sm font-bold px-3 py-2 shadow">📇 حفظ الأرقام</button>}
          <input className={inputCls + ' max-w-xs ms-auto glass-input'} placeholder="بحث بالاسم…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {!idx.students.length && <Empty icon="👨‍🎓" title="لا يوجد طلاب في هذا الفصل" />}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((s) => {
            const lm = levelMeta(levelOf(s, idx)); const ph = phonesOf(s)
            return (
              <div key={s.id} className="rounded-2xl overflow-hidden" style={{ background: 'linear-gradient(160deg,rgba(255,255,255,.22),rgba(255,255,255,.08))', backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', border: '1.5px solid ' + lm.color, boxShadow: '0 6px 18px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.35)' }}>
                <div className="flex items-center gap-3 p-3">
                  <button onClick={() => setSel(s.id)} className="flex items-center gap-3 flex-1 min-w-0 text-start pressable">
                    <Avatar student={s} size={52} className="ring-2" />
                    <span className="flex-1 min-w-0">
                      <span className="block font-bold text-white truncate">{dn(s.full_name)}</span>
                      <span className="inline-block mt-1 text-xs font-bold text-white rounded-full px-2 py-0.5" style={{ background: lm.color }}>{lm.icon} {lm.label}</span>
                      {(goodOf(s).length > 0 || badOf(s).length > 0) && <span className="ms-1 text-xs text-white/80">💚{goodOf(s).length} ⛔{badOf(s).length}</span>}
                    </span>
                  </button>
                  <span className="flex flex-col items-center gap-1.5 shrink-0">
                    <button onClick={() => openStudent(s.id)} aria-label="الملف" className="rounded-full px-3 py-1 text-xs font-bold text-white pressable" style={{ background: 'rgba(255,255,255,.2)', border: '1px solid rgba(255,255,255,.4)' }}>📂 الملف</button>
                    {ph.length ? <a href={waLink(ph[0].num)} target="_blank" rel="noopener noreferrer" aria-label="واتساب الولي" className="w-9 h-9 rounded-full grid place-items-center text-lg glossy pressable" style={{ background: '#16a34a', boxShadow: '0 2px 8px rgba(0,0,0,.3)' }}>💬</a>
                      : <span className="text-[10px] text-white/60">لا رقم</span>}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      {cur && <Sheet s={cur} idx={idx} onClose={() => setSel(null)} openStudent={openStudent} />}
    </div>
  )
}

function Sheet({ s, idx, onClose, openStudent }) {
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
  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div className="w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl max-h-[92vh] overflow-y-auto pop-in" style={{ background: BG }} onClick={(e) => e.stopPropagation()}>
        <div className="text-white p-4 flex items-center gap-3 rounded-t-3xl" style={{ background:'rgba(255,255,255,.16)',backdropFilter:'blur(14px)',WebkitBackdropFilter:'blur(14px)',borderBottom:'1px solid rgba(255,255,255,.35)',boxShadow:'inset 0 1px 0 rgba(255,255,255,.5)' }}>
          <Avatar student={s} size={64} className="ring-4 ring-white/80" />
          <div className="flex-1 min-w-0"><div className="font-extrabold text-xl leading-tight">{dn(s.full_name)}</div><div className="text-sm opacity-90">{info.nameEn || ''}</div></div>
          <button onClick={onClose} className="w-9 h-9 rounded-full bg-white/20 text-lg">✕</button>
        </div>
        <div className="p-4 space-y-4 rounded-t-3xl">
          <section className="rounded-2xl p-3 glass-sec">
            <div className="font-bold text-white mb-2">👨‍👦 ولي الأمر</div>
            <input className={inputCls + ' mb-2'} placeholder="اسم ولي الأمر (اختياري)" defaultValue={s.info?.guardian || ''} key={'g' + s.id} onBlur={(e) => e.target.value !== (s.info?.guardian || '') && patchInfo(s.id, { guardian: e.target.value.trim() })} />
            {ph.length ? <div className="space-y-1.5">{ph.map((p, i) => (
              <div key={i} className="flex gap-1.5">
                <a href={waLink(p.num)} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl py-2.5 px-3 text-white font-bold flex items-center gap-2 glossy" style={{ background: '#16a34a' }}>💬 <span>{p.label}</span><span dir="ltr" className="opacity-90 text-sm ms-auto">{showNum(p.num)}</span></a>
                <a href={`tel:+${normPhone(p.num)}`} className="rounded-xl px-4 grid place-items-center bg-white border-2 border-emerald-200 text-xl">📞</a>
              </div>))}</div> : <div className="text-sm text-slate-400">لا توجد أرقام. استوردها من ملف المدرسة (الإعدادات ← البيانات).</div>}
            {(info.email || info.bdate || info.parentQid) && <div className="mt-2 text-xs text-slate-500 space-y-0.5">{info.bdate && <div>🎂 {info.bdate}</div>}{info.email && <div dir="ltr" className="text-start">✉️ {info.email}</div>}{info.parentQid && <div>🪪 هوية الولي: <span dir="ltr">{info.parentQid}</span></div>}</div>}
          </section>
          <section className="rounded-2xl p-3 glass-sec">
            <div className="font-bold text-white mb-2">📊 المستوى {!s.info?.lvl && <span className="text-xs font-normal text-slate-400">(تلقائي من الدرجات حتى تختار)</span>}</div>
            <div className="grid grid-cols-4 gap-1.5">{LEVELS.map((l) => (
              <button key={l.v} onClick={() => patchInfo(s.id, { lvl: s.info?.lvl === l.v ? null : l.v })} className={'rounded-xl py-2 text-xs font-bold border-2 active:scale-95 ' + (lv === l.v ? 'text-white' : 'bg-white text-slate-600 border-slate-200')} style={lv === l.v ? { background: l.color, borderColor: l.color } : undefined}><div className="text-xl">{l.icon}</div>{l.label}</button>))}</div>
          </section>
          <section className="rounded-2xl p-3 glass-sec">
            <div className="font-bold text-emerald-200 mb-2">💚 ينسجم مع</div>{chips('good', '#16a34a')}
          </section>
          <section className="rounded-2xl p-3 glass-sec">
            <div className="font-bold text-rose-200 mb-2">⛔ لا ينسجم مع</div>{chips('bad', '#dc2626')}
          </section>
          <button onClick={() => { onClose(); openStudent(s.id) }} className="glossy pressable w-full py-3 rounded-2xl text-white font-bold" style={{ background: '#0f7381' }}>📂 فتح الملف الكامل</button>
        </div>
      </div>
    </div>
  )
}
