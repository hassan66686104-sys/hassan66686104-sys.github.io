import { Ico } from './Icon'
import { useEffect, useRef, useState } from 'react'
import { Modal } from './ui'
import { toast } from '../lib/store'
import { addAttachment, removeAttachment, cellAttachments, attachState, onAttach, loadAttachments, compressImage, signedUrl, startRecording } from '../lib/attach'

const SETUP = 'ميزة المرفقات تحتاج تفعيل التخزين في حسابك (تنفيذ ملف SQL مرة واحدة في Supabase). لم يتم التفعيل بعد.'

export function useAttachTick() {
  const [, f] = useState(0)
  useEffect(() => onAttach(() => f((n) => n + 1)), [])
  useEffect(() => { if (attachState().ready === null) loadAttachments() }, [])
  return attachState()
}

function Item({ r, onDel }) {
  const [url, setUrl] = useState(null)
  useEffect(() => { let on = true; if (r.path) signedUrl(r.path).then((u) => on && setUrl(u)).catch(() => {}); return () => { on = false } }, [r.path])
  return (
    <div className="rounded-xl border border-slate-200 p-2 flex items-start gap-2">
      <div className="flex-1 min-w-0">
        {r.kind === 'photo' && (url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} className="max-h-44 rounded-lg" alt="" /></a> : <div className="text-xs text-slate-400">…</div>)}
        {r.kind === 'audio' && (url ? <audio controls src={url} className="w-full" /> : <div className="text-xs text-slate-400">…</div>)}
        {r.kind === 'note' && <div className="text-sm whitespace-pre-wrap">{r.note}</div>}
        <div className="text-[10px] text-slate-400 mt-1">{new Date(r.created_at).toLocaleString('ar')}</div>
      </div>
      <button aria-label="حذف المرفق" onClick={onDel} className="pressable w-8 h-8 rounded-lg bg-red-50 text-red-600"><Ico n="trash" /></button>
    </div>
  )
}

export default function CellAttach({ cell, onClose }) {
  const st = useAttachTick()
  const [busy, setBusy] = useState(false), [rec, setRec] = useState(null), [note, setNote] = useState(''), [showNote, setShowNote] = useState(false)
  const cam = useRef(null), lib = useRef(null), aud = useRef(null)
  if (!cell) return null
  const { col, stu } = cell
  const list = cellAttachments(col.id, stu.id)
  const run = async (fn) => { setBusy(true); try { await fn() } catch (e) { toast('تعذّر: ' + e.message, 'error') } finally { setBusy(false) } }
  const add = (kind, blob, nt) => run(() => addAttachment({ colId: col.id, stuId: stu.id, kind, blob, note: nt }))
  const pickImg = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) run(async () => add('photo', await compressImage(f))) }
  const pickAud = (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) add('audio', f) }
  const toggleRec = () => run(async () => {
    if (rec) { const b = await rec.stop(); setRec(null); await addAttachment({ colId: col.id, stuId: stu.id, kind: 'audio', blob: b }) }
    else setRec(await startRecording())
  })
  const btn = 'pressable rounded-xl border-2 border-brand-200 bg-brand-50 text-brand-900 font-bold text-sm min-h-16 px-1 py-2 flex flex-col justify-center items-center gap-1'
  return (
    <Modal open onClose={() => { rec?.stop(); onClose() }} title={<><Ico n="clip" /> {stu.full_name} · {col.name}</>}>
      {st.ready === false ? <div className="text-sm text-amber-800 bg-amber-50 rounded-xl p-3">{SETUP}<div className="text-[11px] text-slate-400 mt-1" dir="ltr">{st.err}</div></div> : (
        <div className="space-y-3">
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            <button className={btn} disabled={busy} onClick={() => cam.current.click()}><Ico n="camera" size="22" />كاميرا</button>
            <button className={btn} disabled={busy} onClick={() => lib.current.click()}><Ico n="image" size="22" />صورة</button>
            <button className={btn + (rec ? ' !bg-red-100 !border-red-400 !text-red-700' : '')} disabled={busy && !rec} onClick={toggleRec}><Ico n={rec ? 'stop' : 'mic'} size="22" />{rec ? 'إيقاف' : 'تسجيل'}</button>
            <button className={btn} disabled={busy} onClick={() => aud.current.click()}><Ico n="volume" size="22" />ملف صوت</button>
            <button className={btn} disabled={busy} onClick={() => setShowNote(!showNote)}><Ico n="file" size="22" />ملاحظة</button>
          </div>
          <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={pickImg} />
          <input ref={lib} type="file" accept="image/*" hidden onChange={pickImg} />
          <input ref={aud} type="file" accept="audio/*" hidden onChange={pickAud} />
          {showNote && (
            <div className="space-y-2">
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full rounded-xl border-2 border-slate-200 p-2 text-sm" placeholder="اكتب ملاحظة…" />
              <button disabled={!note.trim() || busy} onClick={async () => { await add('note', null, note.trim()); setNote(''); setShowNote(false) }} className="pressable px-4 py-2 rounded-xl bg-brand-700 text-white font-bold text-sm">حفظ الملاحظة</button>
            </div>
          )}
          {busy && <div className="text-xs text-slate-500"><Ico n="hourglass" /> جارٍ الحفظ…</div>}
          {!list.length && st.ready && <div className="text-center text-slate-400 text-sm py-3">لا توجد مرفقات لهذه الخانة</div>}
          <div className="space-y-2">{list.map((r) => <Item key={r.id} r={r} onDel={() => { if (confirm('حذف هذا المرفق؟')) run(() => removeAttachment(r)) }} />)}</div>
        </div>
      )}
    </Modal>
  )
}
