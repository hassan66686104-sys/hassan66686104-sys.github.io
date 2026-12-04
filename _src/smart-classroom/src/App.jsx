import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { useStore, signOut, insert, update, remove, rows } from './lib/store'
import { supabase } from './lib/supabase'
import { classIndex } from './lib/utils'
import { Btn, Modal, Field, inputCls, Toasts, Empty } from './components/ui'
import RandomPicker from './components/RandomPicker'
import ClassTools from './components/ClassTools'
import { isMuted, setMuted, sfx } from './lib/sound'
import Auth from './views/Auth'
import { ClassesView, TeamsView, useClassMeta } from './views/TeammatesView'
import ClassroomView from './views/ClassroomView'
import StudentDrawer from './views/StudentDrawer'
import LiveView from './views/LiveView'
import TasksView from './views/TasksView'
import GradesView from './views/GradesView'
import GroupsView from './views/GroupsView'
import DataView from './views/DataView'
const ReportsView = lazy(() => import('./views/ReportsView'))

const TABS = [
  { key: 'classes', label: 'الفصول', icon: '🏠' },
  { key: 'teams', label: 'الفرق', icon: '🏅' },
  { key: 'class', label: 'الفصل', icon: '🪑' },
  { key: 'live', label: 'المراقبة المباشرة', icon: '📡' },
  { key: 'tasks', label: 'المهام', icon: '📋' },
  { key: 'grades', label: 'الدرجات', icon: '🧮' },
  { key: 'groups', label: 'المجموعات', icon: '👥' },
  { key: 'reports', label: 'التقارير', icon: '📊' },
  { key: 'data', label: 'الإعدادات والبيانات', icon: '⚙️' },
]

export default function App() {
  const st = useStore()
  const [tab, setTab] = useState(() => { if (!localStorage.getItem('sc-v4')) { localStorage.setItem('sc-v4', '1'); return 'classes' } return localStorage.getItem('sc-tab') || 'classes' })
  const [classId, setClassId] = useState(() => localStorage.getItem('sc-class'))
  const [studentId, setStudentId] = useState(null)
  const [classModal, setClassModal] = useState(null) // null | 'new' | classroom
  const [recovery, setRecovery] = useState(false)
  const [picker, setPicker] = useState(false)
  const [tools, setTools] = useState(false)
  const [muted, setMut] = useState(isMuted())
  const meta = useClassMeta()

  useEffect(() => { localStorage.setItem('sc-tab', tab) }, [tab])
  useEffect(() => { if (classId) localStorage.setItem('sc-class', classId) }, [classId])
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === 'PASSWORD_RECOVERY') setRecovery(true) })
    return () => data.subscription.unsubscribe()
  }, [])

  const classrooms = useMemo(() => [...st.data.sc_classrooms.values()].sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at)), [st.data.sc_classrooms])
  const cls = st.data.sc_classrooms.get(classId) || classrooms[0]
  const idx = useMemo(() => (cls ? classIndex(st.data, cls.id) : null), [st.data, cls])

  if (st.status === 'loading') return <Splash />
  if (st.status === 'signed-out') return (<><Auth /><Toasts toasts={st.toasts} /></>)
  if (st.status === 'syncing') return <Splash text="جارٍ تحميل بيانات فصولك..." />

  const props = { cls, idx, data: st.data, openStudent: setStudentId, setTab }

  return (
    <div className="min-h-full flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
        <div className="flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-2.5">
          <div className="font-bold text-brand-700 text-lg whitespace-nowrap">🏫 <span className="hidden sm:inline">الفصل الذكي</span></div>
          <div className="flex items-center gap-1.5 min-w-0">
            <select className={inputCls + ' !py-1.5 font-semibold max-w-[46vw] sm:max-w-xs'} value={cls?.id || ''} onChange={(e) => setClassId(e.target.value)}>
              {classrooms.length === 0 && <option value="">لا توجد فصول</option>}
              {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}{c.subject ? ` – ${c.subject}` : ''}</option>)}
            </select>
            {cls && <Btn size="sm" variant="ghost" onClick={() => setClassModal(cls)} title="إعدادات الفصل">✏️</Btn>}
            <Btn size="sm" variant="primary" onClick={() => setClassModal('new')} title="فصل جديد">＋<span className="hidden md:inline">فصل</span></Btn>
          </div>
          <div className="flex-1" />
          {cls && <Btn size="sm" onClick={() => setTools(true)} title="أدوات الصف: عجلة، ضجيج، هدوء، نقاط، استطلاع">🧰<span className="hidden sm:inline">أدوات</span></Btn>}
          {cls && <Btn size="sm" variant="primary" onClick={() => setPicker(true)} title="اختيار عشوائي لطالب أو مجموعة">🎲<span className="hidden sm:inline">اختيار عشوائي</span></Btn>}
          <Btn size="sm" variant="ghost" onClick={() => { setMuted(!muted); setMut(!muted); if (muted) sfx.chime() }} title={muted ? 'تشغيل الأصوات' : 'كتم الأصوات'}>{muted ? '🔇' : '🔊'}</Btn>
          <SyncBadge pending={st.pending} online={st.online} />
          <div className="hidden md:block text-xs text-slate-500 max-w-[180px] truncate" dir="ltr">{st.user?.email}</div>
          <Btn size="sm" variant="ghost" onClick={signOut} title="تسجيل الخروج">⎋<span className="hidden sm:inline">خروج</span></Btn>
        </div>
        <nav className="flex gap-1 px-2 sm:px-4 overflow-x-auto scroll-thin">
          {TABS.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-3 py-2 text-sm whitespace-nowrap border-b-2 transition ${tab === t.key ? 'border-brand-600 text-brand-700 font-semibold' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              <span className="ml-1">{t.icon}</span>{t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="flex-1 min-h-0">
        {!cls && tab !== 'data' && tab !== 'classes' ? (
          <Empty icon="🏫" title="ابدأ بإنشاء فصلك الأول">
            <p className="mb-4">أنشئ فصلًا ثم أضف طلابك أو استوردهم من Excel، أو جرّب البيانات التجريبية من صفحة الإعدادات.</p>
            <div className="flex gap-2 justify-center">
              <Btn variant="primary" onClick={() => setClassModal('new')}>＋ إنشاء فصل</Btn>
              <Btn onClick={() => setTab('data')}>🧪 بيانات تجريبية</Btn>
            </div>
          </Empty>
        ) : (
          <>
            {tab === 'classes' && <ClassesView classrooms={classrooms} data={st.data} classId={cls?.id} setClassId={setClassId} setTab={setTab} onNew={() => setClassModal('new')} onEdit={setClassModal} meta={meta} />}
            {tab === 'teams' && cls && <TeamsView {...props} classrooms={classrooms} meta={meta} />}
            {tab === 'class' && <ClassroomView {...props} />}
            {tab === 'live' && <LiveView {...props} />}
            {tab === 'tasks' && <TasksView {...props} />}
            {tab === 'grades' && <GradesView {...props} />}
            {tab === 'groups' && <GroupsView {...props} />}
            {tab === 'reports' && <Suspense fallback={<Splash small />}><ReportsView {...props} classrooms={classrooms} /></Suspense>}
            {tab === 'data' && <DataView {...props} classrooms={classrooms} setClassId={setClassId} />}
          </>
        )}
      </main>

      <StudentDrawer studentId={studentId} onClose={() => setStudentId(null)} data={st.data} classrooms={classrooms} />
      <ClassroomModal value={classModal} onClose={() => setClassModal(null)} onCreated={(id) => { setClassId(id); setTab('class') }} classrooms={classrooms} />
      {cls && <RandomPicker open={picker} onClose={() => setPicker(false)} cls={cls} idx={idx} data={st.data} />}
      {cls && <ClassTools open={tools} onClose={() => setTools(false)} cls={cls} idx={idx} data={st.data} />}
      <RecoveryModal open={recovery} onClose={() => setRecovery(false)} />
      <Toasts toasts={st.toasts} />
    </div>
  )
}

function SyncBadge({ pending, online }) {
  if (!online) return <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-800 whitespace-nowrap" title="سيتم الحفظ تلقائيًا عند عودة الاتصال">⚠️ غير متصل{pending ? ` (${pending})` : ''}</span>
  if (pending) return <span className="text-xs px-2 py-1 rounded-full bg-sky-100 text-sky-700 whitespace-nowrap">⏳ حفظ...</span>
  return <span className="text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 whitespace-nowrap" title="كل التعديلات محفوظة ومتزامنة">✓ <span className="hidden sm:inline">محفوظ</span></span>
}

function Splash({ text = 'جارٍ التحميل...', small }) {
  return (
    <div className={`${small ? 'py-20' : 'h-full'} grid place-items-center text-slate-500`}>
      <div className="text-center"><div className="text-4xl mb-3 animate-bounce">🏫</div>{text}</div>
    </div>
  )
}

function ClassroomModal({ value, onClose, onCreated, classrooms }) {
  const isNew = value === 'new'
  const [f, setF] = useState({})
  useEffect(() => {
    if (!value) return
    setF(isNew ? { name: '', subject: '', rows_count: 2, seats_per_row: 16 } : { name: value.name, subject: value.subject || '', rows_count: value.rows_count, seats_per_row: value.seats_per_row })
  }, [value])
  if (!value) return null
  const save = () => {
    if (!f.name.trim()) return
    const v = { name: f.name.trim(), subject: f.subject.trim() || null, rows_count: Math.max(1, Math.min(200, +f.rows_count || 1)), seats_per_row: Math.max(1, Math.min(60, +f.seats_per_row || 16)) }
    if (isNew) {
      const c = insert('sc_classrooms', { ...v, row_labels: [], sort: classrooms.length })
      onCreated(c.id)
    } else {
      update('sc_classrooms', value.id, v)
      // students sitting outside the new grid lose their seat (they appear in the waiting area)
      for (const s of rows('sc_students')) if (s.classroom_id === value.id && s.seat_row != null && (s.seat_row >= v.rows_count || s.seat_col >= v.seats_per_row)) update('sc_students', s.id, { seat_row: null, seat_col: null })
    }
    onClose()
  }
  const del = () => {
    if (!confirm(`حذف الفصل «${value.name}» وكل طلابه ومهامه ودرجاته نهائيًا؟`)) return
    if (prompt('للتأكيد اكتب اسم الفصل') !== value.name) return
    remove('sc_classrooms', value.id)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={isNew ? 'فصل جديد' : 'إعدادات الفصل'}
      footer={<>{!isNew && <Btn variant="danger" onClick={del} className="ml-auto">حذف الفصل</Btn>}<Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={save}>حفظ</Btn></>}>
      <Field label="اسم الفصل"><input autoFocus className={inputCls} value={f.name || ''} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="مثال: السابع - 3" /></Field>
      <Field label="المادة (اختياري)"><input className={inputCls} value={f.subject || ''} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="عدد الصفوف"><input type="number" min="1" className={inputCls} value={f.rows_count ?? ''} onChange={(e) => setF({ ...f, rows_count: e.target.value })} /></Field>
        <Field label="المقاعد في كل صف" hint="الافتراضي 16"><input type="number" min="1" className={inputCls} value={f.seats_per_row ?? ''} onChange={(e) => setF({ ...f, seats_per_row: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

function RecoveryModal({ open, onClose }) {
  const [pw, setPw] = useState('')
  if (!open) return null
  const save = async () => {
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) alert(error.message); else { alert('تم تغيير كلمة المرور'); onClose() }
  }
  return (
    <Modal open onClose={onClose} title="تعيين كلمة مرور جديدة" footer={<Btn variant="primary" onClick={save} disabled={pw.length < 6}>حفظ</Btn>}>
      <input type="password" dir="ltr" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="كلمة المرور الجديدة" />
    </Modal>
  )
}
