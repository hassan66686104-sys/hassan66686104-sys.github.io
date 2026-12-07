import { useState } from 'react'
import { insert, update, rows } from '../lib/store'
import { seatOf, resizeImage, fileToDataURL } from '../lib/utils'
import { Btn, Modal, Field, inputCls, Segmented } from './ui'
import { rememberContacts, normPhone } from '../lib/contacts'
import { readSheet, detectColumns, buildList, downloadTemplate, NONE } from '../lib/studentImport'
import { downloadBlob } from '../lib/utils'
import { toast } from '../lib/store'

// Adds students to the classroom; each one takes the first free seat, and
// rows are added automatically when the classroom is full.
export function addStudents(cls, list) {
  let rowsCount = cls.rows_count
  const current = rows('sc_students').filter((s) => s.classroom_id === cls.id)
  const created = []
  for (const st of list) {
    let seat = seatOf({ ...cls, rows_count: rowsCount }, [...current, ...created])
    if (!seat) { rowsCount += 1; seat = [rowsCount - 1, 0] }
    created.push(insert('sc_students', { classroom_id: cls.id, full_name: st.full_name, student_code: st.student_code || null, photo: st.photo || null, seat_row: seat[0], seat_col: seat[1], info: st.info || {} }))
  }
  if (rowsCount !== cls.rows_count) update('sc_classrooms', cls.id, { rows_count: rowsCount })
  return created
}

// Phones live in the contact card (device storage + the teacher's private account), never in the public site code.
const contactOf = (s) => ({ phones: s.phones || [], ...(s.studentPhone ? { studentPhone: s.studentPhone } : {}) })
export function addWithContacts(cls, list) {
  const clean = list.map((s) => ({ ...s, info: { contact: contactOf(s) } }))
  const made = addStudents(cls, clean)
  rememberContacts(clean.map((s) => ({ student_code: s.student_code, full_name: s.full_name, info: s.info.contact })))
  return made
}

const ROLES = [['name', 'الاسم'], ['studentPhone', 'جوال الطالب'], ['parent1', 'جوال ولي الأمر'], ['parent2', 'جوال ولي الأمر 2'], ['code', 'الرقم المدرسي']]

export default function AddStudentsModal({ open, onClose, cls }) {
  const [mode, setMode] = useState('xlsx')
  const [f, setF] = useState({ full_name: '', student_code: '', studentPhone: '', p1: '', p2: '', photo: null })
  const [bulk, setBulk] = useState('')
  const [sheet, setSheet] = useState(null) // { head, rows, map, fileName }
  const [busy, setBusy] = useState(false)
  const [added, setAdded] = useState(0)
  if (!open || !cls) return null
  const close = () => { setSheet(null); setAdded(0); onClose() }

  const pick = async (file) => {
    if (!file) return
    setBusy(true)
    try {
      const r = await readSheet(file)
      if (!r.rows.length) return toast('الملف فارغ أو لا يحتوي على أسماء', 'error')
      const map = detectColumns(r.head, r.rows)
      setSheet({ ...r, map, fileName: file.name })
    } catch (e) { toast('تعذّرت قراءة الملف. استخدم ملف Excel أو CSV', 'error') } finally { setBusy(false) }
  }
  const list = sheet ? buildList(sheet.rows, sheet.map) : []
  const withParent = list.filter((s) => s.phones.length).length
  const withStudent = list.filter((s) => s.studentPhone).length
  const importNow = () => {
    if (!list.length) return
    addWithContacts(cls, list)
    toast(`تمت إضافة ${list.length} طالب إلى ${cls.name}`, 'success')
    close()
  }
  const saveOne = () => {
    if (!f.full_name.trim()) return toast('اكتب اسم الطالب', 'error')
    const phones = [f.p1, f.p2].map(normPhone).filter(Boolean).map((num, k) => ({ label: k === 0 ? 'ولي الأمر' : 'ولي الأمر 2', num }))
    const made = addStudents(cls, [{ full_name: f.full_name.trim(), student_code: f.student_code.trim(), photo: f.photo, info: { contact: contactOf({ phones, studentPhone: normPhone(f.studentPhone) }) } }])
    rememberContacts([{ student_code: f.student_code.trim(), full_name: f.full_name.trim(), info: contactOf({ phones, studentPhone: normPhone(f.studentPhone) }) }])
    setF({ full_name: '', student_code: '', studentPhone: '', p1: '', p2: '', photo: null })
    setAdded((n) => n + 1)
    toast('تمت إضافة الطالب. يمكنك إضافة التالي', 'success')
  }
  const saveBulk = () => {
    const l = bulk.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => { const [full_name, student_code] = x.split(/[,\t،]/).map((y) => y?.trim()); return { full_name, student_code } })
    if (!l.length) return
    addStudents(cls, l); toast(`تمت إضافة ${l.length} طالب`, 'success'); setBulk(''); close()
  }
  const sel = 'rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm w-full'
  const footer = mode === 'xlsx'
    ? <><Btn onClick={close}>إغلاق</Btn>{sheet && <Btn variant="primary" onClick={importNow} disabled={!list.length}>إضافة {list.length} طالب</Btn>}</>
    : mode === 'one'
      ? <><Btn onClick={close}>{added ? `تم (${added})` : 'إغلاق'}</Btn><Btn variant="primary" onClick={saveOne}>إضافة ومتابعة</Btn></>
      : <><Btn onClick={close}>إغلاق</Btn><Btn variant="primary" onClick={saveBulk}>إضافة الكل</Btn></>
  return (
    <Modal open onClose={close} title={`إضافة طلاب إلى «${cls.name}»`} footer={footer}>
      <div className="mb-4"><Segmented value={mode} onChange={setMode} options={[{ value: 'xlsx', label: 'ملف Excel' }, { value: 'one', label: 'إضافة يدوية' }, { value: 'bulk', label: 'لصق أسماء' }]} /></div>
      {mode === 'xlsx' && (!sheet ? (
        <div className="text-center py-2">
          <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-brand-400 bg-brand-50 py-8 px-4 active:scale-[.99]">
            <div className="text-lg font-extrabold text-brand-800 mb-1">{busy ? 'جارٍ قراءة الملف…' : 'اختر ملف Excel أو CSV'}</div>
            <div className="text-sm text-slate-600 leading-6">سنتعرّف تلقائيًا على عمود الاسم وجوال الطالب وجوال ولي الأمر</div>
            <input type="file" accept=".xlsx,.xls,.csv" className="hidden" disabled={busy} onChange={(e) => { pick(e.target.files[0]); e.target.value = '' }} />
          </label>
          <button type="button" onClick={() => downloadTemplate(downloadBlob)} className="mt-4 text-sm font-bold text-brand-700 underline underline-offset-4">تنزيل قالب Excel جاهز للتعبئة</button>
          <p className="text-xs text-slate-400 mt-3 leading-6">أرقام الجوال تبقى في حسابك الخاص فقط ولا تُنشر في أي مكان.</p>
        </div>
      ) : (
        <div>
          <div className="text-sm text-slate-600 mb-2">الملف: <b>{sheet.fileName}</b> — وجدنا <b>{list.length}</b> طالب ({withParent} برقم ولي أمر، {withStudent} برقم طالب)</div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            {ROLES.map(([k, label]) => (
              <label key={k} className="text-xs text-slate-500">{label}
                <select className={sel} value={sheet.map[k]} onChange={(e) => setSheet({ ...sheet, map: { ...sheet.map, [k]: +e.target.value } })}>
                  <option value={NONE}>— بدون —</option>
                  {sheet.head.map((h, i) => <option key={i} value={i}>{h}</option>)}
                </select>
              </label>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 overflow-hidden text-sm">
            {list.slice(0, 5).map((s, i) => (
              <div key={i} className="flex justify-between gap-2 px-3 py-2 border-b last:border-0 border-slate-100"><span className="font-semibold truncate">{s.full_name}</span><span dir="ltr" className="text-slate-500 text-xs shrink-0">{s.phones[0]?.num || '—'}</span></div>
            ))}
            {list.length > 5 && <div className="px-3 py-1.5 text-xs text-slate-400 text-center">و {list.length - 5} آخرين</div>}
          </div>
          {!list.length && <p className="text-sm text-red-600 mt-2">اختر عمود «الاسم» الصحيح من القائمة أعلاه.</p>}
          <button type="button" onClick={() => setSheet(null)} className="mt-3 text-xs text-slate-500 underline">اختيار ملف آخر</button>
        </div>
      ))}
      {mode === 'one' && (
        <>
          <Field label="اسم الطالب"><input autoFocus className={inputCls} value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="جوال الطالب"><input dir="ltr" inputMode="tel" className={inputCls} value={f.studentPhone} onChange={(e) => setF({ ...f, studentPhone: e.target.value })} /></Field>
            <Field label="جوال ولي الأمر"><input dir="ltr" inputMode="tel" className={inputCls} value={f.p1} onChange={(e) => setF({ ...f, p1: e.target.value })} /></Field>
            <Field label="جوال ولي أمر ثانٍ (اختياري)"><input dir="ltr" inputMode="tel" className={inputCls} value={f.p2} onChange={(e) => setF({ ...f, p2: e.target.value })} /></Field>
            <Field label="الرقم المدرسي (اختياري)"><input className={inputCls} value={f.student_code} onChange={(e) => setF({ ...f, student_code: e.target.value })} /></Field>
          </div>
          <Field label="الصورة (اختياري)">
            <div className="flex items-center gap-3">
              {f.photo && <img src={f.photo} className="w-12 h-12 rounded-full object-cover" alt="" />}
              <input type="file" accept="image/*" className="text-sm" onChange={async (e) => { const file = e.target.files[0]; if (file) setF({ ...f, photo: await resizeImage(await fileToDataURL(file)) }) }} />
            </div>
          </Field>
          <p className="text-xs text-slate-400">يجلس الطالب تلقائيًا في أول مقعد فارغ. أرقام الجوال تبقى في حسابك فقط.</p>
        </>
      )}
      {mode === 'bulk' && (
        <Field label="اكتب اسم كل طالب في سطر" hint="يمكن إضافة الرقم المدرسي بعد فاصلة، أو الصق عمودًا من Excel">
          <textarea autoFocus rows={9} className={inputCls} value={bulk} onChange={(e) => setBulk(e.target.value)} />
        </Field>
      )}
    </Modal>
  )
}
