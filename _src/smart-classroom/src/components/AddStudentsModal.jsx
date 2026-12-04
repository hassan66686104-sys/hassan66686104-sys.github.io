import { useState } from 'react'
import { insert, update, rows } from '../lib/store'
import { seatOf, resizeImage, fileToDataURL } from '../lib/utils'
import { Btn, Modal, Field, inputCls, Segmented } from './ui'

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

export default function AddStudentsModal({ open, onClose, cls }) {
  const [mode, setMode] = useState('one')
  const [f, setF] = useState({ full_name: '', student_code: '', photo: null })
  const [bulk, setBulk] = useState('')
  if (!open) return null
  const save = () => {
    if (mode === 'one') {
      if (!f.full_name.trim()) return
      addStudents(cls, [{ ...f, full_name: f.full_name.trim(), student_code: f.student_code.trim() }])
      setF({ full_name: '', student_code: '', photo: null })
    } else {
      const list = bulk.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
        const [full_name, student_code] = l.split(/[,\t،]/).map((x) => x?.trim())
        return { full_name, student_code }
      })
      if (!list.length) return
      addStudents(cls, list)
      setBulk('')
      onClose()
    }
  }
  return (
    <Modal open onClose={onClose} title="إضافة طلاب" footer={<><Btn onClick={onClose}>إغلاق</Btn><Btn variant="primary" onClick={save}>{mode === 'one' ? 'إضافة ومتابعة' : 'إضافة الكل'}</Btn></>}>
      <div className="mb-4"><Segmented value={mode} onChange={setMode} options={[{ value: 'one', label: 'طالب واحد' }, { value: 'bulk', label: 'قائمة أسماء' }]} /></div>
      {mode === 'one' ? (
        <>
          <Field label="الاسم الكامل"><input autoFocus className={inputCls} value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} /></Field>
          <Field label="الرقم / المعرّف المدرسي (اختياري)"><input className={inputCls} value={f.student_code} onChange={(e) => setF({ ...f, student_code: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && save()} /></Field>
          <Field label="الصورة (اختياري)">
            <div className="flex items-center gap-3">
              {f.photo && <img src={f.photo} className="w-12 h-12 rounded-full object-cover" alt="" />}
              <input type="file" accept="image/*" capture="user" className="text-sm" onChange={async (e) => { const file = e.target.files[0]; if (file) setF({ ...f, photo: await resizeImage(await fileToDataURL(file)) }) }} />
            </div>
          </Field>
          <p className="text-xs text-slate-400">يجلس الطالب تلقائيًا في أول مقعد فارغ، ويُضاف صف جديد عند امتلاء الفصل.</p>
        </>
      ) : (
        <Field label="اكتب اسم كل طالب في سطر" hint="يمكن إضافة الرقم بعد فاصلة: محمد أحمد، 1024 — أو الصق عمودين من Excel">
          <textarea autoFocus rows={10} className={inputCls} value={bulk} onChange={(e) => setBulk(e.target.value)} />
        </Field>
      )}
    </Modal>
  )
}
