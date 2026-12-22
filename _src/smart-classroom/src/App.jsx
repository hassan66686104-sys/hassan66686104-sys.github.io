import { connectCoinSync } from './lib/coinSync'
import { bindCloudGradeColumns } from './lib/quickBalance'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, lazy, Suspense } from 'react'
import { useStore, isDemoMode, exitDemo, signOut, insert, update, remove, rows, toast, undo, undoCount, onHistory } from './lib/store'
import { supabase, clearRecovery, getRecoveryUser, subscribeRecovery } from './lib/supabase'
import { classIndex, arN, AR_STUDENT } from './lib/utils'
import { guardianFrom } from './lib/studentdata'
import { createSampleClass, isDemo } from './lib/sample'
import Timer from './components/Timer'
import Tour from './components/Tour'
import { Ico } from './components/Icon'
import LessonBar, { useLesson } from './components/LessonBar'
import { lessonState, patchLesson, readOwnedTimetable, validTimetable } from './lib/lesson'
import { Btn, Modal, Field, inputCls, Toasts, Empty } from './components/ui'
import { Icon, iconize } from './components/Icon'
import ClassTools from './components/ClassTools'
import { getVol, isMuted, setMuted, setVol, sfx, playHomeClick } from './lib/sound'
const SettingsView = lazy(() => import('./views/SettingsView'))
import ListPicker from './components/ListPicker'
import { usePrefs, setPrefs, tr, FLOORS, CURTAINS, PALETTES } from './lib/prefs'
import Auth from './views/Auth'
import Logo from './components/Logo'
import BootSplash from './components/BootSplash'
import AddStudentsModal from './components/AddStudentsModal'
import { takePendingRoster, takeBadRoster, takePendingPack, takeContactsMerged } from './lib/linkImport'
import { importPack, packMsg, restoreMissingPhotos } from './lib/pack'
import { applyRoster, renameClassesCanonical } from './lib/contacts'
import { ClassesView, TeamsView, useClassMeta } from './views/TeammatesView'
import ClassroomView from './views/ClassroomView'
const StudentDrawer = lazy(() => import('./views/StudentDrawer'))
import Timetable from './components/Timetable'
import ClassReminder from './components/ClassReminder'
import HomeTasks from './components/HomeTasks'
const GradesView = lazy(() => import('./views/GradesView'))
const GroupsView = lazy(() => import('./views/GroupsView'))
const DataView = lazy(() => import('./views/DataView'))
const TaskBoard = lazy(() => import('./views/TaskBoard'))
import DayView from './views/DayView'
import ProjectorView, { projectorModel } from './views/ProjectorView'
import { todayISO } from './lib/utils'
import { planRemoteParticipation } from './lib/remoteParticipation'
import { boardMeta, encodeBoardMeta } from './lib/taskBoard'
import StudentsView from './views/StudentsView'
const DisplayRemote = lazy(() => import('./components/DisplayRemote'))
const displayRemoteEnabled = import.meta.env.VITE_SC_DISPLAY_REMOTE === '1'
const BoardView = lazy(() => import('./views/BoardView'))
const ReportsView = lazy(() => import('./views/ReportsView'))
const SendReportsView = lazy(() => import('./views/SendReportsView'))

const taskBoardEnabled = import.meta.env.VITE_SC_TASK_BOARD === '1'
const GROUPS = [
  { title: 'إدارة الصف', items: [
    { key: 'classes', label: 'الصفحة الرئيسية', icon: '🏠' }, { key: 'classes-list', label: 'الفصول', icon: '🏠' }, { key: 'teams', label: 'الفرق والنقاط', icon: '🏅' },
    { key: 'class', label: 'جلسة الطلاب', icon: '🪑' }, { key: 'wheel', label: 'روليت', icon: '🎡' }, { key: 'contacts', label: 'الطلاب', icon: '👨‍🎓' },] },
  { title: 'التعليم والمتابعة', items: [
    { key: 'grades', label: 'الدرجات', icon: '🧮' },
    ...(taskBoardEnabled ? [{ key: 'tasks', label: 'المهام', icon: '📋' }] : []),
    { key: 'reports', label: 'التقارير', icon: '📊' }] },
  { title: 'النظام', items: [{ key: 'settings', label: 'الإعدادات', icon: '⚙️' }, { key: 'data', label: 'البيانات والنسخ', icon: '💾' }] },
]
const MICON = { tasks: 'clipboard', wheel: 'm_wheel', classes: 'm_home', 'classes-list': 'm_class', teams: 'm_teams', class: 'm_seat', contacts: 'm_stu', grades: 'm_grades', reports: 'm_reports', settings: 'm_set', data: 'm_data' }
const TABS = [...GROUPS.flatMap((g) => g.items), { key: 'groups', label: 'إنشاء فرق', icon: '👥' }] // groups page: reached only from the Teams page

function ClassManager({ classrooms, meta }) {
  const list = [...classrooms].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
  const move = (i, d) => {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const a = list[i], b = list[j]
    list.forEach((c, k) => { if ((c.sort ?? 0) !== k) update('sc_classrooms', c.id, { sort: k }) })
    update('sc_classrooms', a.id, { sort: j }); update('sc_classrooms', b.id, { sort: i })
  }
  return (
    <div className="px-4 pb-3 border-b border-slate-100">
      <div className="text-xs text-slate-500 mb-2">الاسم · الترتيب · اللون</div>
      {list.map((c, i) => (
        <div key={c.id} className="flex items-center gap-2 mb-2">
          <input type="color" value={meta.get(c, i).color.startsWith('#') && meta.get(c, i).color.length === 7 ? meta.get(c, i).color : '#3b82f6'} onChange={(e) => meta.set(c.id, { color: e.target.value })} className="w-9 h-9 rounded-lg border-0 p-0 bg-transparent shrink-0" />
          <input defaultValue={c.name} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c.name) update('sc_classrooms', c.id, { name: v }) }} className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 font-semibold" />
          <button onClick={() => move(i, -1)} disabled={i === 0} className="w-9 h-9 rounded-lg bg-slate-100 disabled:opacity-30">⬆️</button>
          <button onClick={() => move(i, 1)} disabled={i === list.length - 1} className="w-9 h-9 rounded-lg bg-slate-100 disabled:opacity-30">⬇️</button>
        </div>
      ))}
    </div>
  )
}
function PageLook() {
  const [p, set] = usePrefs()
  const Chip = ({ on, onClick, children }) => <button onClick={onClick} className={'px-3 py-1.5 rounded-xl text-sm border-2 ' + (on ? 'border-brand-700 bg-brand-50 text-brand-900 font-bold' : 'border-slate-200')}>{children}</button>
  return (
    <div className="px-4 py-3 border-b border-slate-100 space-y-2">
      <div className="text-xs text-slate-500">🟫 الخلفية / الأرضية</div>
      <div className="flex flex-wrap gap-2">{Object.entries(FLOORS).map(([k, f]) => <Chip key={k} on={p.floor === k} onClick={() => set({ floor: k })}>{f.ar}</Chip>)}</div>
      <div className="text-xs text-slate-500">🎭 الستائر</div>
      <div className="flex flex-wrap gap-2">{Object.entries(CURTAINS).map(([k, c]) => <Chip key={k} on={p.curtains === k} onClick={() => set({ curtains: k })}>{c.ar}</Chip>)}</div>
      <div className="text-xs text-slate-500">🎨 الألوان</div>
      <div className="flex flex-wrap gap-2">{Object.entries(PALETTES).map(([k, pl]) => <Chip key={k} on={p.palette === k} onClick={() => set({ palette: k })}>{pl.ar || k}</Chip>)}</div>
    </div>
  )
}

function ReportsHub({ children, send }) {
  const [sub, setSub] = useState('reports')
  return (
    <div>
      <div className="flex gap-1.5 p-2 sticky top-0 z-20 sticky-under-header" style={{ background: '#1f6fc5', borderBottom: '1px solid #123c73' }}>
        {[['reports', 'm_reports', 'التقارير'], ['send', 'send', 'إرسال التقارير']].map(([k, n, l]) => (
          <button key={k} onClick={() => setSub(k)} className="pressable flex-1 rounded-xl py-2 text-sm font-extrabold" style={sub === k ? { background: '#123c73', color: '#fff' } : { background: 'rgba(255,255,255,.16)', color: '#fff' }} aria-pressed={sub === k}><Ico n={n} /> {l}</button>
        ))}
      </div>
      {sub === 'reports' ? children : <div className="pg-white" style={{ background: '#fff', minHeight: '70vh' }}><Suspense fallback={<Splash small />}>{send}</Suspense></div>}
    </div>
  )
}

function AppInner() {
  const st = useStore()
  const coinOwner = st.demo ? null : st.user?.id || null
  useEffect(() => connectCoinSync(coinOwner), [coinOwner])
  useEffect(() => bindCloudGradeColumns(st.data.sc_grade_columns.values()), [st.data.sc_grade_columns])
  const [tab, setTab] = useState('classes')
  // Calm 'pro' look for teacher pages, bright 'fun' look for screens the class sees (see index.css, Two zones).
  useEffect(() => { document.body.dataset.zone = ['teams', 'class', 'wheel', 'groups', 'board'].includes(tab) ? 'fun' : 'pro' }, [tab])
  const launchChecked = useRef(null)
  const skipTimedLaunch = useRef(!!location.hash)
  const [timedLaunch, setTimedLaunch] = useState(null)
  const [reminderSchedule, setReminderSchedule] = useState(null)
  const [classId, setClassId] = useState(() => localStorage.getItem('sc-class'))
  const [studentId, setStudentId] = useState(null)
  const drawerUsed = useRef(false) // student drawer chunk loads on first open, then stays mounted
  const [addOpen, setAddOpen] = useState(false)
  const [hdrUp, setHdrUp] = useState(() => localStorage.getItem('sc-hdr-up') === '1')
  const [hdrAuto, setHdrAuto] = useState(false)
  const tabRef = useRef(tab); tabRef.current = tab
  useEffect(() => { if (tab !== 'grades') setHdrAuto(false) }, [tab])
  const collapsedHdr = hdrUp || hdrAuto
  const setHdrCollapsed = (next) => { setHdrAuto(false); setHdrUp(next); localStorage.setItem('sc-hdr-up', next ? '1' : '0') }
  const hdrGrab = useRef(null), hdrIgnoreClick = useRef(false)
  const hdrGrabDown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    hdrIgnoreClick.current = false
    hdrGrab.current = { id: e.pointerId, x: e.clientX, y: e.clientY, collapsed: collapsedHdr }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const hdrGrabUp = (e) => {
    const g = hdrGrab.current
    if (!g || g.id !== e.pointerId) return
    hdrGrab.current = null
    const dx = e.clientX - g.x, dy = e.clientY - g.y
    if (Math.hypot(dx, dy) < 9) return
    hdrIgnoreClick.current = true
    if (Math.abs(dy) >= 24 && Math.abs(dy) > Math.abs(dx) * 1.35) {
      if (g.collapsed && dy < 0) setHdrCollapsed(false)
      if (!g.collapsed && dy > 0) setHdrCollapsed(true)
    }
  }

  useEffect(() => {
    let t; const arm = () => { clearTimeout(t); t = setTimeout(() => { if (tabRef.current === 'grades') setHdrAuto(true) }, 7000) }
    const act = (e) => { if (e && e.type === 'pointerdown' && e.clientY >= window.innerHeight - 80 && !e.target.closest?.('.sc-hdr-grab')) setHdrAuto(false); arm() }
    arm(); const ev = ['pointerdown', 'keydown', 'scroll', 'wheel']
    ev.forEach((n) => window.addEventListener(n, act, { passive: true, capture: true }))
    return () => { clearTimeout(t); ev.forEach((n) => window.removeEventListener(n, act, { capture: true })) }
  }, [])
  useEffect(() => { const f = () => setAddOpen(true); window.addEventListener('sc-add-students', f); return () => window.removeEventListener('sc-add-students', f) }, [])
  useEffect(() => {
    const open = () => { const list = [...st.data.sc_classrooms.values()]; const c = list.find((x) => isDemo(x)) || list[0]; if (c) { setClassId(c.id); setTab('teams') } }
    const home = () => { setStudentId(null); setTab('classes') }
    window.addEventListener('sc-tour-open-class', open); window.addEventListener('sc-tour-home', home)
    return () => { window.removeEventListener('sc-tour-open-class', open); window.removeEventListener('sc-tour-home', home) }
  })
  useEffect(() => { const f = () => { setStudentId(null); setTab('classes') }; window.addEventListener('sc-go-home', f); return () => window.removeEventListener('sc-go-home', f) }, [])
  const lastTab = useRef('classes'); const [boardOn, setBoardOn] = useState(false)
  useEffect(() => { if (tab !== 'board') lastTab.current = tab; else setBoardOn(true) }, [tab])
  const toggleBoard = () => setTab(tab === 'board' ? (lastTab.current || 'classes') : 'board')
  const [classModal, setClassModal] = useState(null) // null | 'new' | classroom
  const [gradeIntent, setGradeIntent] = useState(null)
  const [projector, setProjector] = useState(false)
  const openProjector = () => { setProjector(true); try { document.documentElement.requestFullscreen?.().catch(() => {}) } catch {} }
  const changeProjectorTeam = (id, delta) => {
    const g = idx?.groups.find(x => x.id === id)
    if (!g) return
    update('sc_groups', id, { points: Math.max(0, (g.points || 0) + delta) })
    if (delta > 0) {
      const absent = new Set([...st.data.sc_attendance.values()].filter(a => a.day === todayISO() && a.status === 'absent').map(a => a.student_id))
      idx.students.filter(x => x.group_id === id && !absent.has(x.id)).forEach(x => insert('sc_notes', { student_id: x.id, kind: 'participation', body: 'مشاركة صفية (نقاط الفريق)', points: delta }))
    }
  }

  const awardBoardParticipation = (classId, studentId) => {
    if (!idx || !cls || cls.id !== classId) return false
    const student = idx.students.find(s => s.id === studentId)
    if (!student) return false
    const group = idx.groups.find(g => g.id === student.group_id)
    insert('sc_notes', { student_id: student.id, kind: 'participation', body: 'مشاركة صفية', points: 1 })
    if (group) update('sc_groups', group.id, { points: (Number(group.points) || 0) + 1 })
    return true
  }

  const [attendanceIntent, setAttendanceIntent] = useState(false)
  const [taskSeed, setTaskSeed] = useState(null)
  const openColumn = (classId, columnId) => { setClassId(classId); setGradeIntent({ classId, columnId }); setTab('grades') }
  const startColumn = (task) => { setClassId(task.classroom_id); setGradeIntent({ classId: task.classroom_id, task }); setTab('grades') }
  const startTask = (c, column, type) => { setTaskSeed({ classId: c.id, columnId: column.id, title: column.name.split('‖').at(-1), type }); setTab('tasks') }
  const payOffGradeIntent = (col, task) => { const t = st.data.sc_tasks.get(task.id); const m = t && boardMeta(t); if (m && t.classroom_id === col.classroom_id) update('sc_tasks', t.id, { description: encodeBoardMeta({ ...m, columnId: col.id }) }) }
  const [timerOpen, setTimerOpen] = useState(false)
  const [ttOpen, setTtOpen] = useState(false)
  const [pendingAdd, setPendingAdd] = useState(null)
  const [gear, setGear] = useState(false)
  const [lpick, setLpick] = useState(false)
  const randomPick = () => { if (!cls) return; if (tab === 'teams') window.dispatchEvent(new Event('sc-inline-pick')); else setLpick(true) }
  const goDay = (next, intent) => { if (next === 'tasks') setTaskSeed(null); if (intent === 'attendance') setAttendanceIntent(true); setTab(next) }
  const openWheel = () => { if (!cls) return; sessionStorage.setItem('sc-open-wheel', '1'); if (tab === 'teams') window.dispatchEvent(new Event('sc-open-wheel')); else setTab('teams') }
  const actRef = useRef({})
  useEffect(() => { const f = (e) => actRef.current[e.detail]?.(); window.addEventListener('sc-act', f); return () => window.removeEventListener('sc-act', f) }, [])
  const [uc, setUc] = useState(0)
  useEffect(() => {
    if (st.status !== 'ready' || localStorage.getItem('sc-rename-1')) return
    localStorage.setItem('sc-rename-1', '1')
    const r = renameClassesCanonical()
    if (r.length) toast('تمت إعادة تسمية الفصول: ' + r.map((x) => x[1]).join('، '), 'success')
  }, [st.status])
  useEffect(() => onHistory(() => setUc(undoCount())), [])
  useEffect(() => {
    if (st.status !== 'ready') return
    // keep the pack link in the account too, so every device of his gets photos + voices without pasting again
    const ss = rows('sc_students')
    const saved = localStorage.getItem('sc-pack-ref')
    if (saved && ss.length && !ss.some((s) => s.info?.packref)) update('sc_students', ss[0].id, { info: { ...(ss[0].info || {}), packref: saved } })
    if (!saved) {
      const src = ss.find((s) => s.info?.packref)
      if (src) { localStorage.setItem('sc-pack-ref', src.info.packref); import('./lib/voice').then((v) => { const [name, key] = src.info.packref.split('.'); return v.importVoicePack({ name, key }) }).catch(() => {}) }
    }
    if (localStorage.getItem('sc-photo-fix-1') || !localStorage.getItem('sc-pack-ref')) return
    localStorage.setItem('sc-photo-fix-1', '1')
    restoreMissingPhotos(undefined, true).catch(() => {})
  }, [st.status])
  const [tools, setTools] = useState(false)
  const [muted, setMut] = useState(isMuted())
  const lessonCfg = useLesson()
  // iOS can leave the sticky header shifted up after a rotation: re-seat it whenever the screen size changes
  useEffect(() => {
    let tm = []
    const fix = () => {
      const h = document.querySelector('header.sticky')
      if (!h) return
      h.style.position = 'relative'; void h.offsetHeight; h.style.position = ''
      h.style.transform = 'translateZ(0)'; requestAnimationFrame(() => { h.style.transform = '' })
      const y = window.scrollY; window.scrollTo(0, y + 1); window.scrollTo(0, y)
    }
    const later = () => { tm.forEach(clearTimeout); tm = [0, 120, 400, 900].map((d) => setTimeout(fix, d)) }
    window.addEventListener('orientationchange', later); window.addEventListener('resize', later); window.addEventListener('pageshow', later)
    window.visualViewport?.addEventListener('resize', later)
    return () => { tm.forEach(clearTimeout); window.removeEventListener('orientationchange', later); window.removeEventListener('resize', later); window.removeEventListener('pageshow', later); window.visualViewport?.removeEventListener('resize', later) }
  }, [])
  // Reserve dock space without covering the end of scrollable pages and tables.
  const dockRef = useRef(null)
  const demoRef = useRef(null)
  useEffect(() => {
    const dock = dockRef.current, demo = demoRef.current
    if (!dock) return
    const root = document.documentElement.style
    const measure = () => {
      const h = Math.ceil(dock.getBoundingClientRect().height), d = Math.ceil(demo?.getBoundingClientRect().height || 0)
      if (h) { root.setProperty('--sc-dock-height', `${h}px`); root.setProperty('--sc-demo-height', `${d}px`); root.setProperty('--hdr-h', `${h + d}px`) }
    }
    const ro = new ResizeObserver(measure); ro.observe(dock, { box: 'border-box' }); if (demo) ro.observe(demo, { box: 'border-box' }); measure()
    return () => { ro.disconnect(); ['--sc-dock-height', '--sc-demo-height', '--hdr-h'].forEach(k => root.removeProperty(k)) }
  }, [st.status, st.demo])
  const meta = useClassMeta()
  const [menu, setMenu] = useState(false)
  const [remoteMenu,setRemoteMenu] = useState(false)
  const remoteBoard = useRef(null)
  const openedRemote = useRef(false)
  const [clsMenu, setClsMenu] = useState(false) // top-bar class picker dropdown
  const [sbOpen, setSbOpen] = useState(false)
  const toggleMenu = () => { if (window.innerWidth >= 1024) setSbOpen((v) => { return !v }); else setMenu(true) }
  useEffect(() => { const f = (e) => { const k = e.detail; if (k === 'menu') toggleMenu(); else if (k === 'cls') setClsMenu(true); else if (k !== 'tasks' || taskBoardEnabled) setTab(k) }; window.addEventListener('sc-nav', f); return () => window.removeEventListener('sc-nav', f) })
  const [prefs] = usePrefs()
  const L = (x) => tr(prefs.lang, x)
  const LB = (a, e) => (prefs.lang === "en" ? e : a)
  const curTab = TABS.find((t) => t.key === tab)

  useEffect(() => {
    if (st.status !== 'ready') return
    const cm = takeContactsMerged()
    if (cm) toast(cm === 'bad' ? 'تعذّر نقل الأرقام، حاول من جديد من الرابط القديم' : `تم نقل أرقام أولياء الأمور: ${cm} بطاقة`, cm === 'bad' ? 'error' : 'success')
    if (takeBadRoster()) toast('رابط الاستيراد ناقص أو تالف (ربما قصّه واتساب). استخدم مربع اللصق في البيانات والنسخ', 'error')
    const pk = takePendingPack()
    if (pk) { skipTimedLaunch.current = true; toast('جارٍ استيراد البيانات والصور…'); importPack(pk).then((r) => { toast(packMsg(r), 'success'); setTab('contacts') }).catch((e) => toast('تعذّر الاستيراد: ' + e.message, 'error')); return }
    const list = takePendingRoster()
    if (!list) return
    skipTimedLaunch.current = true
    const r = applyRoster(list)
    toast(`تم الاستيراد: ${list.length} طالب (${r.added} جديد، ${r.updated} محدّث)، ${r.classes} فصل جديد`, 'success')
    setTab('contacts')
  }, [st.status])
  useEffect(() => { localStorage.setItem('sc-tab', tab) }, [tab])
  useEffect(() => { if (classId) localStorage.setItem('sc-class', classId) }, [classId])

  const classrooms = useMemo(() => [...st.data.sc_classrooms.values()].sort((a, b) => a.sort - b.sort || a.created_at.localeCompare(b.created_at)), [st.data.sc_classrooms])
  const cls = st.data.sc_classrooms.get(classId) || classrooms[0]
  const followProjection = snap => {
    if(!snap || st.demo || !st.user || st.status!=='ready' || st.online===false)return {verified:false}
    if(snap.page==='home'||snap.page==='class-list')return {verified:true,classrooms:classrooms.filter(c=>c.owner_id===st.user.id)}
    if(snap.page==='board'&&!snap.classId)return {verified:true,boardVisible:tab==='board'}
    if(!['class','teams','grades','board'].includes(snap.page))return {verified:false}
    const exact=st.data.sc_classrooms.get(snap.classId)
    if(!exact||exact.owner_id!==st.user.id)return {verified:false}
    if(snap.page==='board')return {verified:true,boardVisible:tab==='board'&&cls?.id===exact.id,cls:exact}
    const data=classIndex(st.data,exact.id)
    return {verified:true,cls:exact,students:data.students,groups:data.groups,columns:data.columns,grades:data.grades}
  }
  const applyFollowBoard = snap => {
    if(snap.page!=='board'){if(tab!=='classes')setTab('classes');return}
    if(!followProjection(snap).verified)return
    if(snap.classId&&cls?.id!==snap.classId)setClassId(snap.classId)
    if(tab!=='board')setTab('board')
  }
  const remoteViewAction = snap => {
    if (st.demo || !st.user || st.status!=='ready' || st.online===false) return 'offline'
    if (remoteMenu || menu || gear || studentId || classModal || addOpen || clsMenu || ttOpen || projector || lpick || gradeIntent || tools || document.querySelector('[data-sc-private-modal]')) return 'busy'
    if (snap.page==='timer') {
      const exact=st.data.sc_classrooms.get(classId)
      if(!exact||exact.owner_id!==st.user.id)return 'missing'
      if (['grades','contacts','reports','settings','data'].includes(tab)) setTab('classes')
      setTimerOpen(true);return 'ok'
    }
    if(snap.page!=='home'&&!followProjection(snap).verified)return 'missing'
    setTimerOpen(false);setTab('classes');return 'ok'
  }
  const addRemoteParticipation = review => {
    if(st.demo || !st.user || !st.online || st.status!=='ready') return 'offline'
    const cls=st.data.sc_classrooms.get(review.classId)
    if(!cls || cls.name!==review.className) return 'changed'
    const list=classIndex(st.data,cls.id)
    const target=(review.kind==='student'?list.students:list.groups).find(x=>x.id===review.id)
    if(!target || (target.full_name||target.name)!==review.name) return 'changed'
    const absent=new Set([...st.data.sc_attendance.values()].filter(a=>a.day===todayISO()&&a.status==='absent').map(a=>a.student_id))
    const plan=planRemoteParticipation({...review,...list,absent})
    if(!plan) return 'changed'
    if(plan.group) update('sc_groups',plan.group.id,{points:(Number(plan.group.points)||0)+1})
    for(const student_id of plan.studentIds) insert('sc_notes',{student_id,kind:'participation',body:plan.note,points:1})
    return 'queued'
  }
  const remoteDismissDraw = () => {
    if(lpick) {
      if(!document.querySelector('[data-list-random-result]'))return 'none'
      setLpick(false);return 'ok'
    }
    const scope={handled:false}
    window.dispatchEvent(new CustomEvent('sc-dismiss-remote-draw',{detail:scope}))
    return scope.handled?'ok':'none'
  }
  const remoteAction = async command => {
    if (command === 'volume_up' || command === 'volume_down') {
      setVol(Math.round((getVol() + (command === 'volume_up' ? .1 : -.1))*100)/100)
      return 'ok'
    }
    if (remoteMenu || projector || classModal || studentId || addOpen || (lpick&&command!=='whiteboard')) return 'busy'
    if (command==='whiteboard' && lpick) setLpick(false)
    if (command === 'pick') {
      if (!idx?.students.length) return 'no_students'
      setLpick(true)
      return 'ok'
    }
    if (command === 'whiteboard' && tab !== 'board') {
      setTab('board')
      const deadline = performance.now()+2500
      while (!remoteBoard.current && performance.now()<deadline && !document.hidden) await new Promise(r=>setTimeout(r,45))
    }
    return remoteBoard.current?.(command) || (command==='whiteboard'?'busy':'no_slides')
  }
  const launchInputs = useRef(null)
  launchInputs.current = { classrooms, user: st.user, lessonCfg, online: st.online }
  const launchOwner = st.user?.id
  const hasLaunchClasses = classrooms.length > 0
  useEffect(() => {
    const owner = launchOwner
    if (st.status !== 'ready' || st.demo || !owner || !hasLaunchClasses || launchChecked.current === owner) return
    launchChecked.current = owner
    let cancelled = false
    const go = timetable => {
      if (cancelled || !validTimetable(timetable)) return
      setReminderSchedule({ owner, timetable })
      if (skipTimedLaunch.current || tabRef.current !== 'classes') return
      const { lessonCfg, classrooms } = launchInputs.current
      const active = lessonState(lessonCfg, new Date(), timetable)?.period
      if (!active?.cls) return
      const matches = classrooms.filter(c => c.name.trim() === active.cls)
      if (matches.length !== 1) return
      setTimedLaunch({ owner, classId: matches[0].id, timetable })
      setClassId(matches[0].id)
      setTab('teams')
    }
    const saved = readOwnedTimetable(owner) || launchInputs.current.user?.user_metadata?.timetable
    if (validTimetable(saved)) go(saved)
    else if (launchInputs.current.online !== false) supabase.auth.getUser().then(({ data }) => { if (data?.user?.id === owner) go(data.user.user_metadata?.timetable) }).catch(() => {})
    return () => { cancelled = true }
  }, [st.status, st.demo, launchOwner, hasLaunchClasses])
  const launchTimetable = tab === 'teams' && timedLaunch?.owner === st.user?.id && timedLaunch?.classId === cls?.id ? timedLaunch.timetable : null

  useEffect(() => { if (pendingAdd && cls && cls.id === pendingAdd) { setPendingAdd(null); setTab("class"); setAddOpen(true) } }, [pendingAdd, cls])
  const idx = useMemo(() => (cls ? classIndex(st.data, cls.id) : null), [st.data, cls])

  // Guardian name is filled once for every student that has none (never overwrites a typed or cleared value)
  useEffect(() => {
    if (st.status !== 'ready' || !idx) return
    let n = 0, skip = 0
    for (const s of idx.students) {
      if (s.info?.guardian || s.info?.guardianSet) continue
      const g = guardianFrom(s.full_name)
      if (!g) { skip++; continue }
      update('sc_students', s.id, { info: { ...(s.info || {}), guardian: g, guardianSet: true } }); n++
    }
    if (n) toast(`تمت تعبئة اسم ولي الأمر لـ ${n} طالب` + (skip ? ` (${skip} بلا اسم عربي كامل)` : ''), 'success')
  }, [st.status, cls?.id, idx?.students.length])

  if (st.status === 'loading' || st.status === 'syncing') return <span className="sc-boot-status" role="status">جارٍ فتح الفصل الذكي…</span>
  if (st.status === 'signed-out') return (<><Auth /><Toasts toasts={st.toasts} /></>)
  const props = { cls, idx, data: st.data, openStudent: setStudentId, setTab }

  actRef.current = { timer: () => setTimerOpen(true), mute: () => { setMuted(!muted); setMut(!muted); if (muted) sfx.chime() }, edit: () => cls && setClassModal(cls), new: () => setClassModal('new'), menu: () => setMenu(true) }
  return (
    <div className="sc-app-shell min-h-full flex flex-col">
      {st.demo && (
        <div ref={demoRef} className="sc-demo-strip no-print fixed inset-x-0 z-[60] flex items-center justify-between gap-2 px-3 py-2.5 text-white shadow-2xl" style={{ background: 'linear-gradient(135deg,#1f6fc5,#123c73)' }}>
          <div className="text-xs sm:text-sm font-bold leading-snug">وضع تجريبي: بيانات وهمية ولا يُحفظ شيء.</div>
          <button onClick={exitDemo} className="pressable shrink-0 rounded-xl bg-white text-[#1f6fc5] font-extrabold px-4 py-2 text-sm" style={{ cursor: 'pointer', minHeight: 40 }}>إنشاء حساب / دخول</button>
        </div>
      )}
      <header ref={dockRef} data-tab={tab} className={'sc-app-dock z-30 no-print text-white' + (collapsedHdr ? ' hdr-up' : '')}>
        <nav onClickCapture={tab === 'classes' ? playHomeClick : undefined} id="sc-top-nav" className="sc-hdr-scroll" aria-label={LB("التنقل السفلي", "Bottom navigation")}>
        <div className="sc-nav-row">
          <button onClick={toggleMenu} data-lb={LB("القائمة","Menu")} aria-label="القائمة" aria-expanded={menu} className="glossy pressable w-9 h-9 sm:w-11 sm:h-11 shrink-0 rounded-xl sm:rounded-2xl bg-slate-100 text-slate-700 text-2xl grid place-items-center"><Ico n="menu" size="26" /></button>
          {tab !== 'classes' && <button onClick={() => setTab('classes')} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center bg-white text-[#1f6fc5]" data-lb={LB("الرئيسية","Home")} aria-label="الرئيسية" title="الرئيسية"><Ico n="m_home" size="1.25rem" /></button>}
          {tab !== 'classes' && <>
            <button onClick={() => setClsMenu(true)} data-lb={LB("الفصل","Class")} aria-label="اختيار الفصل" title={cls?.name || 'اختيار الفصل'} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center bg-white text-[#1f6fc5]"><Ico n="m_class" size="1.25rem" /></button>
            <button onClick={() => setTab('grades')} data-lb={LB("الدرجات","Grades")} aria-label="الدرجات" title="الدرجات" className={'pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center ' + (tab === 'grades' ? 'bg-white text-[#1f6fc5]' : 'bg-white text-[#1f6fc5]')}><Ico n="m_grades" size="1.25rem" /></button>
            <button onClick={() => setTab('class')} data-lb={LB("الجلسة","Session")} aria-label="جلسة الطلاب" title="جلسة الطلاب" className={'pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center ' + (tab === 'class' ? 'bg-white text-[#1f6fc5]' : 'bg-white text-[#1f6fc5]')}><Ico n="m_seat" size="1.25rem" /></button>
            <button onClick={() => setTab('teams')} data-lb={LB("الفرق","Teams")} aria-label="الفرق والنقاط" title="الفرق والنقاط" className={'pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center ' + (tab === 'teams' ? 'bg-white text-[#1f6fc5]' : 'bg-white text-[#1f6fc5]')}><Ico n="m_teams" size="1.25rem" /></button>
          </>}
          {tab === 'classes' && <button onClick={() => setTtOpen(true)} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center bg-white text-[#1f6fc5]" style={{ cursor: 'pointer' }} data-lb={LB("الجدول","Timetable")} aria-label="جدول الحصص"><Ico n="calendar" size="26" /></button>}
          {tab !== 'classes' && <button onClick={randomPick} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl text-xl grid place-items-center bg-white text-[#1f6fc5]" data-lb={LB("قرعة","Random")} aria-label="اختيار عشوائي"><Ico n="dice" size="1.25rem" /></button>}
          {cls && <button onClick={openProjector} aria-label={LB("وضع البروجكتر", "Projector mode")} data-lb={LB("عرض", "Present")} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center bg-white text-[#1f6fc5]"><Ico n="eye" size="1.25rem"/></button>}
          <button onClick={toggleBoard} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center bg-white text-[#1f6fc5]" data-lb={LB("السبورة","Board")} aria-label="السبورة"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M7 9l3 3 4-4 3 3M12 16v4M8 20h8" /></svg></button>
          {tab !== 'classes' && <button onClick={() => { if (!cls) return; if (tab === 'teams') window.dispatchEvent(new Event('sc-open-multi')); else { sessionStorage.setItem('sc-open-multi', '1'); setTab('teams') } }} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl grid place-items-center bg-white text-[#1f6fc5]" data-lb={LB("التحدي","Speed")} aria-label="تحدي السرعة"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z" /></svg></button>}
          {tab !== 'classes' && <button onClick={() => setTimerOpen(true)} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl text-xl grid place-items-center bg-white text-[#1f6fc5]" data-lb={LB("المؤقت","Timer")} aria-label="المؤقت"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 3h5M12 3v3"/></svg></button>}
          {tab === 'classes' && <button onClick={() => patchLesson({ show: !lessonCfg.show })} className={'pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl text-xl grid place-items-center ' + (lessonCfg.show ? 'bg-amber-300' : 'bg-white text-[#1f6fc5]')} data-lb={LB("الوقت","Time")} aria-label="شريط وقت الحصة" aria-pressed={lessonCfg.show}><Ico n="clock" size="26" /></button>}
          {(
            <button onClick={() => ((tab === 'teams' || tab === 'class') && cls ? window.dispatchEvent(new Event('sc-open-tools')) : setGear(true))} className="pressable w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl text-xl grid place-items-center bg-white text-[#1f6fc5]" data-lb={(tab === 'teams' || tab === 'class') && cls ? L("الأدوات","Tools") : L("الإعدادات","Settings")} aria-label="الأدوات"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.5 3.5a5 5 0 0 0-6.4 6.4L3.7 20.3a1.4 1.4 0 0 0 2 2l10.4-10.4a5 5 0 0 0 6.4-6.4l-3.3 3.3-2-2z"/></svg></button>
          )}
        </div>
        </nav>
        <div className="sc-hdr-grip-row">
          <button type="button" className="sc-hdr-grab" aria-expanded={!collapsedHdr} aria-controls="sc-top-nav"
            onPointerDown={hdrGrabDown} onPointerUp={hdrGrabUp} onPointerCancel={() => { hdrGrab.current = null }}
            onClick={(e) => { if (e.detail !== 0 && hdrIgnoreClick.current) { hdrIgnoreClick.current = false; return }; setHdrCollapsed(!collapsedHdr) }}>
            <span className="sc-hdr-grab-label">{collapsedHdr ? LB('إظهار الشريط','Show toolbar') : LB('إخفاء الشريط','Hide toolbar')}</span>
          </button>
        </div>
        <LessonBar owner={st.demo ? null : launchOwner} launchTimetable={launchTimetable} timetable={reminderSchedule?.owner === launchOwner ? reminderSchedule?.timetable : null} />
      </header>
      {clsMenu && (
        <div className="fixed inset-0 z-[75] no-print" onClick={() => setClsMenu(null)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="pop-white pop-in absolute right-2 left-2 sm:right-4 sm:left-auto sm:w-80 rounded-3xl p-3 shadow-2xl" style={{ bottom: 'calc(var(--hdr-h, 56px) + 8px)', maxHeight: 'min(70dvh, calc(100dvh - var(--hdr-h, 56px) - var(--sc-normal-top-inset, 0px) - 20px))', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2 px-1">
              <div className="font-extrabold text-brand-900">الصفوف</div>
              <button onClick={() => setClsMenu(false)} aria-label="إغلاق" className="w-8 h-8 rounded-full grid place-items-center font-bold pressable" style={{ background: '#e1eef5', color: '#1a5499' }}>✕</button>
            </div>
            <div className="space-y-2">
              {classrooms.map((c) => { const cur = c.id === cls?.id; const n = [...st.data.sc_students.values()].filter((s) => s.classroom_id === c.id).length; return (
                <button key={c.id} data-clsrow onClick={() => { setClassId(c.id); setClsMenu(false) }} className="pressable w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-start shadow-sm" style={{ background: cur ? '#dbe9f8' : '#eef5fd', border: '1.5px solid #1f6fc5' }}>
                  <span className="grid place-items-center rounded-full bg-white shadow shrink-0" style={{ width: 40, height: 40, color: '#1f6fc5' }}><Ico n="m_class" size="1.4rem" /></span>
                  <span className="flex-1 min-w-0"><span className="block font-extrabold text-brand-900 truncate">{c.name}</span><span className="block text-xs text-slate-500">{arN(n, AR_STUDENT)}</span></span>
                  {cur && <span className="font-black shrink-0" style={{ color: '#1f6fc5' }}>✓</span>}
                  <span role="button" tabIndex={0} aria-label="إعدادات الفصل" onClick={(e) => { e.stopPropagation(); setClsMenu(false); setClassModal(c) }} className="w-8 h-8 rounded-full grid place-items-center text-sm pressable shrink-0" style={{ background: '#fff', color: '#1a5499' }}>✎</span>
                </button>
              ) })}
              {!classrooms.some(isDemo) && (
                <button onClick={() => { const c = createSampleClass(); setClassId(c.id); setTab('teams'); setClsMenu(false); toast('تم إنشاء الصف التجريبي', 'success') }} className="pressable w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-start" style={{ border: '2px dashed #1f6fc5', color: '#1f6fc5', background: '#fff' }}>
                  <span className="grid place-items-center rounded-full shrink-0 font-black" style={{ width: 40, height: 40, background: '#dbe9f8' }}>+</span>
                  <span className="font-extrabold">صف تجريبي (إنشاء وفتح)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 min-h-0">
        {!st.demo && launchOwner && <ClassReminder key={launchOwner} owner={launchOwner} cfg={lessonCfg} timetable={reminderSchedule?.owner === launchOwner ? reminderSchedule.timetable : null} />}
        {!st.demo && launchOwner && <HomeTasks key={`home-tasks:${launchOwner}`} placement="alerts" owner={launchOwner} lang={prefs.lang} home={tab === "classes"} />}
        {!cls && !['data', 'classes', 'classes-list', 'settings', 'board', 'tasks'].includes(tab) ? (
          <Empty icon="🏫" title="ابدأ بإنشاء فصلك الأول">
            <p className="mb-4">أنشئ فصلًا ثم أضف طلابك أو استوردهم من Excel، أو جرّب البيانات التجريبية من صفحة الإعدادات.</p>
            <div className="flex gap-2 justify-center">
              <Btn variant="primary" onClick={() => setClassModal('new')}>＋ إنشاء فصل</Btn>
              <Btn onClick={() => setTab('data')}>🧪 بيانات تجريبية</Btn>
            </div>
          </Empty>
        ) : (
          <>
            {boardOn && <div style={{ display: tab === 'board' ? 'block' : 'none' }}><Suspense fallback={<Splash small />}><BoardView remoteBoard={openedRemote.current ? remoteBoard : undefined} key={st.user?.id || 'anon-board'} storageOwner={st.demo ? null : st.user?.id} active={tab === 'board'} quickModel={{classId: cls?.id, className: cls?.name, teams: projectorModel(idx).teams, students: (idx?.students || []).map(({id,full_name,group_id}) => ({id, name: full_name, groupName: idx.groups.find(g => g.id === group_id)?.name}))}} changeTeam={changeProjectorTeam} awardParticipation={awardBoardParticipation} onBack={() => setTab(lastTab.current || 'classes')} backLabel={({ classes: 'الرئيسية', teams: 'الفرق', grades: 'الدرجات', class: 'الجلسة', reports: 'التقارير', contacts: 'الطلاب', settings: 'الإعدادات', data: 'البيانات' })[lastTab.current]} /></Suspense></div>}
            {tab === 'classes-list' && <ClassesView classrooms={classrooms} data={st.data} classId={cls?.id} setClassId={setClassId} setTab={setTab} onNew={() => setClassModal('new')} onEdit={setClassModal} meta={meta} />}
            {tab === 'classes' && <DayView {...props} lang={prefs.lang} owner={st.user?.id} demo={st.demo} timetable={reminderSchedule?.owner === launchOwner ? reminderSchedule?.timetable : null} threshold={prefs.dayDrop || 15} taskBoardEnabled={taskBoardEnabled} go={goDay} choose={() => setClsMenu(true)} openColumn={openColumn} onNew={() => setClassModal('new')} homeTasks={!st.demo && launchOwner && <HomeTasks key={`home-tasks-table:${launchOwner}`} placement="table" owner={launchOwner} lang={prefs.lang} home />} />}
            {tab === 'teams' && cls && <TeamsView {...props} classrooms={classrooms} meta={meta} owner={st.user?.id} demo={st.demo} />}
            {tab === 'class' && <ClassroomView {...props} attendanceIntent={attendanceIntent} clearAttendanceIntent={() => setAttendanceIntent(false)} />}
            {tab === 'contacts' && cls && <StudentsView {...props} />}
            {tab === 'grades' && <Suspense fallback={<Splash small />}><GradesView {...props} gradeIntent={gradeIntent} clearIntent={() => setGradeIntent(null)} onTask={taskBoardEnabled ? startTask : undefined} onLinkTask={taskBoardEnabled ? payOffGradeIntent : undefined} /></Suspense>}
            {tab === 'tasks' && taskBoardEnabled && <Suspense fallback={<Splash small />}><TaskBoard {...props} key={taskSeed?.columnId || 'tasks'} classrooms={classrooms} openColumn={openColumn} startColumn={startColumn} taskSeed={taskSeed} /></Suspense>}
            {tab === 'groups' && <Suspense fallback={<Splash small />}><GroupsView {...props} onExit={() => setTab('teams')} /></Suspense>}
            {tab === 'reports' && <ReportsHub send={cls ? <SendReportsView {...props} /> : null}><Suspense fallback={<Splash small />}><ReportsView {...props} classrooms={classrooms} /></Suspense></ReportsHub>}
            {tab === 'settings' && <Suspense fallback={<Splash small />}><SettingsView setTab={setTab} cls={cls} idx={idx} /></Suspense>}
            {tab === 'data' && <Suspense fallback={<Splash small />}><DataView {...props} classrooms={classrooms} setClassId={setClassId} /></Suspense>}
          </>
        )}
      </main>

      {(
        <div className={(menu ? '' : sbOpen ? 'hidden lg:block ' : 'hidden ') + 'sc-drawer-shell fixed inset-x-0 z-[70] lg:z-[61] no-print'} style={{ cursor: 'pointer', touchAction: 'manipulation' }} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setMenu(false); setSbOpen(false) }}>
          <div data-scrim="1" className="absolute inset-0 bg-slate-900/25 lg:hidden" />
          <aside style={{ background: '#fff', paddingBottom: 12 }} className="absolute top-0 bottom-0 right-0 w-[64%] max-w-[300px] min-w-[240px] lg:w-72 lg:top-0 text-slate-800 shadow-2xl lg:shadow-none lg:border-l lg:border-slate-200 overflow-y-auto menu-slide" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 pb-3 text-white relative" style={{ background: '#1f6fc5', paddingTop: 'max(env(safe-area-inset-top), 14px)' }}>
              <button onClick={() => setMenu(false)} aria-label="إغلاق" className="lg:hidden absolute top-2 left-3 w-8 h-8 rounded-full grid place-items-center text-base font-bold bg-white/20 active:bg-white/30">✕</button>
              <div className="flex items-center gap-2 pe-10 lg:pe-0 min-w-0"><div className="text-lg font-extrabold whitespace-nowrap">{prefs.lang === 'en' ? 'Smart Classroom' : 'الفصل الذكي'}</div>
              {cls && <div className="text-sm font-extrabold bg-white/20 rounded-lg px-2 py-0.5 truncate max-w-[40%]">{cls.name}</div>}</div>
              <div className="text-xs text-white font-bold mt-0.5 truncate" dir="ltr" style={{ textAlign: 'right' }}>{st.user?.email}</div>
            </div>
            {GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => !['classes-list', 'teams', 'class', 'grades', 'reports'].includes(i.key)) })).filter((g) => g.items.length).map((g) => (
              <div key={g.title} className="pt-3 pb-1">
                <div className="px-5 pb-1.5 text-xs font-extrabold text-brand-700">{L(g.title)}</div>
                {g.items.map((t) => (
                  <button key={t.key} data-drawer-key={t.key} onClick={() => { if (t.key === 'wheel') openWheel(); else { if (t.key === 'tasks') setTaskSeed(null); window.dispatchEvent(new Event('sc-close-wheel')); setTab(t.key) } setMenu(false) }}
                    className={`w-full flex items-center gap-4 px-5 py-2.5 text-start text-lg ${tab === t.key ? 'bg-brand-50 text-brand-900 font-extrabold border-e-4 border-brand-600' : 'text-slate-800 font-semibold active:bg-slate-100'}`}>
                    <span aria-hidden="true" className="sc-drawer-icon w-11 h-11 rounded-2xl grid place-items-center shrink-0 text-2xl" style={{ background: tab === t.key ? '#cfe6ee' : '#e8f1f4', color: '#1f6fc5' }}><Ico n={MICON[t.key]} size="1.5rem" /></span>{L(t.label)}</button>
                ))}
              </div>
            ))}
            <div className="border-t border-slate-200 mt-1 py-2">
              {displayRemoteEnabled&&st.user&&!st.demo&&<button data-remote-open onClick={()=>{openedRemote.current=true;setMenu(false);setSbOpen(false);setRemoteMenu(true)}} className="w-full flex items-center gap-4 px-5 py-2.5 text-start text-lg font-semibold text-blue-800"><span aria-hidden="true" className="sc-drawer-icon grid h-11 w-11 place-items-center rounded-2xl bg-blue-700 text-white"><Ico n="volume" size="1.35rem"/></span>ريموت الفصل</button>}
              <button onClick={() => { setMenu(false); window.dispatchEvent(new Event('sc-tour')) }} className="w-full flex items-center gap-4 px-5 py-2.5 text-start text-lg font-semibold" style={{ color: '#1f6fc5' }}><span aria-hidden="true" className="sc-drawer-icon w-11 h-11 rounded-2xl grid place-items-center shrink-0" style={{ background: '#1f6fc5', color: '#fff' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" /></svg></span>دليل الاستخدام</button>
              <button data-no-i18n onClick={() => { setMenu(false); setPrefs({ lang: prefs.lang === 'en' ? 'ar' : 'en' }) }} className="w-full flex items-center gap-4 px-5 py-2.5 text-start text-lg font-semibold" style={{ color: '#1f6fc5' }}><span aria-hidden="true" className="sc-drawer-icon w-11 h-11 rounded-2xl grid place-items-center shrink-0 text-base font-black" style={{ background: '#146b81', color: '#fff' }}>{prefs.lang === 'en' ? 'ع' : 'EN'}</span>{prefs.lang === 'en' ? 'العربية' : 'English'}</button>
              <button onClick={signOut} className="w-full flex items-center gap-4 px-5 py-2.5 text-start text-lg font-semibold text-red-600"><span aria-hidden="true" className="sc-drawer-icon w-11 h-11 rounded-2xl grid place-items-center shrink-0 text-2xl" style={{ background: '#b91c1c', color: '#fff' }}><Ico n="m_out" size="1.5rem" /></span>{L('خروج')}</button>
            </div>
          </aside>
        </div>
      )}
      {displayRemoteEnabled&&st.user&&!st.demo&&openedRemote.current&&<Suspense fallback={null}><DisplayRemote key={st.user.id} menu={remoteMenu} onMenu={setRemoteMenu} execute={remoteAction} dismissDraw={remoteDismissDraw} liveSurface={import.meta.env.VITE_SC_REMOTE_LIVE_SURFACE==='1'} laserEnabled={import.meta.env.VITE_SC_REMOTE_LASER==='1'} mouseEnabled={import.meta.env.VITE_SC_REMOTE_SLIDE_MOUSE==='1'} expandedMouse={import.meta.env.VITE_SC_REMOTE_APP_MOUSE==='1'} followEnabled={import.meta.env.VITE_SC_REMOTE_FOLLOW==='1'} qrEnabled={import.meta.env.VITE_SC_REMOTE_QR==='1'} directViewsEnabled={import.meta.env.VITE_SC_REMOTE_DIRECT_VIEWS==='1'} onViewAction={remoteViewAction} directClasses={classrooms.filter(c=>c.owner_id===st.user.id)} navigation={{tab,classId:cls?.id,selectedClassId:classId,blocked:Boolean(remoteMenu||menu||gear||studentId||classModal||addOpen||ttOpen||projector||lpick||clsMenu||gradeIntent)}} loadProjection={followProjection} applyBoard={applyFollowBoard} leaveToHome={()=>{setStudentId(null);setTab('classes')}} points={import.meta.env.VITE_SC_REMOTE_PARTICIPATION==='1'?{classrooms,roster:id=>classIndex(st.data,id),award:addRemoteParticipation}:null}/></Suspense>}
      <Timetable key={st.demo ? "demo" : st.user?.id || "signed-out"} owner={st.demo ? null : st.user?.id} open={ttOpen} onClose={() => setTtOpen(false)} classNames={classrooms.map((c) => c.name)} />
      {(studentId || drawerUsed.current) && (drawerUsed.current = true) && <Suspense fallback={null}><StudentDrawer studentId={studentId} onClose={() => setStudentId(null)} onNavigate={setStudentId} data={st.data} classrooms={classrooms} /></Suspense>}
      <AddStudentsModal open={addOpen} onClose={() => setAddOpen(false)} cls={cls} />
      <ClassroomModal value={classModal} onClose={() => setClassModal(null)} onCreated={(id) => { setClassId(id); setTab('class'); setPendingAdd(id) }} onAddStudents={(id) => { setClassId(id); setPendingAdd(id) }} classrooms={classrooms} meta={meta} />
      {gear && (
        <div className="fixed inset-0 z-[70] bg-black/50 flex items-end justify-center no-print" onClick={() => setGear(false)}>
          <div className="bg-white rounded-t-3xl w-full sm:max-w-md max-h-[88dvh] overflow-y-auto" style={{ paddingBottom: "env(safe-area-inset-bottom)" }} onClick={(e) => e.stopPropagation()}>
            <div className="px-5 pt-4 pb-2 font-extrabold text-slate-800 text-center">⚙️ {(TABS.find((x) => x.key === tab) || {}).label || 'الصفحة'}</div>
            <div data-no-i18n className="flex items-center gap-3 px-5 py-4 border-b border-slate-100"><span className="font-extrabold text-base flex-1" style={{ color: '#1a5499' }}>{prefs.lang === 'en' ? 'Language' : 'اللغة'}</span>{[['ar', 'العربية'], ['en', 'English']].map(([k2, n2]) => <button key={k2} onClick={() => { setGear(false); if (prefs.lang !== k2) setPrefs({ lang: k2 }) }} className="pressable rounded-full px-4 py-1.5 text-sm font-extrabold" style={prefs.lang === k2 ? { background: '#1f6fc5', color: '#fff' } : { background: '#e1eef5', color: '#1a5499' }}>{n2}</button>)}</div>
            {tab === 'classes' && <button onClick={() => { setGear(false); setTimeout(() => window.dispatchEvent(new Event('sc-lesson-edit')), 50) }} className="w-full flex items-center gap-4 px-5 py-4 text-start border-b border-slate-100 text-base font-semibold"><span className="text-2xl w-9 text-center"><Ico n="hourglass" size="1.5rem" /></span>إعدادات شريط وقت الحصة</button>}
            {tab === 'classes' && <ClassManager classrooms={classrooms} meta={meta} />}
            {tab === 'classes' && <button onClick={() => { localStorage.setItem('sc-clspos', '{}'); window.dispatchEvent(new Event('sc-clspos-reset')); setGear(false) }} className="w-full flex items-center gap-4 px-5 py-4 text-start border-b border-slate-100 text-base font-semibold"><span className="text-2xl w-9 text-center">↺</span>إعادة ترتيب بطاقات الصفحة الرئيسية</button>}
            {/* wheel look options moved into the wheel settings panel */}
            {tab === 'contacts' && cls && <button onClick={() => { setGear(false); setTimeout(() => window.dispatchEvent(new Event('sc-students-vcf')), 50) }} className="w-full flex items-center gap-4 px-5 py-4 text-start border-b border-slate-100 text-base font-semibold"><span className="text-2xl w-9 text-center">📲</span>حفظ الأرقام</button>}
            {tab === 'grades' && cls && [['＋', 'إضافة عمود تقييم', 'newcol'], ['📕', 'تصدير PDF', 'pdf'], ['📗', 'تصدير Excel', 'excel'], ['🔍', 'بحث عن طالب', 'search']].map(([ic, tx, k]) => (
              <button key={k} onClick={() => { setGear(false); setTimeout(() => window.dispatchEvent(new CustomEvent('sc-grades', { detail: k })), 50) }} className="w-full flex items-center gap-4 px-5 py-4 text-start border-b border-slate-100 text-base font-semibold"><span className="text-2xl w-9 text-center">{ic}</span>{tx}</button>
            ))}
            {[[<Ico key="d" n="dice" size="1.5rem" />, 'اختيار طالب عشوائي', () => { setGear(false); randomPick() }], ['⏱️', 'المؤقت', () => { setGear(false); setTimerOpen(true) }], ['↩️', 'تراجع عن آخر إجراء' + (uc ? ` (${uc})` : ''), () => { undo(); setGear(false) }], ['🖼️', 'استعادة الصور المفقودة', () => { setGear(false); restoreMissingPhotos().catch((e) => toast('تعذّر: ' + e.message, 'error')) }], [muted ? '🔇' : '🔊', 'الصوت', () => { setMuted(!muted); setMut(!muted); if (muted) sfx.chime(); setGear(false) }], ...(cls ? [['✏️', 'تعديل الفصل', () => { setGear(false); setClassModal(cls) }]] : []), ['➕', 'فصل جديد', () => { setGear(false); setClassModal('new') }], ['⚙️', 'الإعدادات', () => { setGear(false); setTab('settings') }], ['💾', 'البيانات والنسخ الاحتياطي', () => { setGear(false); setTab('data') }], ['☰', 'القائمة (كل الصفحات)', () => { setGear(false); setMenu(true) }]].map(([ic, tx, f]) => (
              <button key={tx} onClick={f} className="w-full flex items-center gap-4 px-5 py-4 text-start border-b border-slate-100 text-base font-semibold"><span className="text-2xl w-9 text-center">{ic}</span>{tx}</button>
            ))}
            <div className="px-5 py-3 flex items-center gap-3 text-sm text-slate-500"><SyncBadge pending={st.pending} online={st.online} /> حالة المزامنة</div>
            <button className="w-full py-3 text-slate-500 text-sm" onClick={() => setGear(false)}>إغلاق</button>
          </div>
        </div>
      )}
      {lpick && idx && <ListPicker students={idx.students} onClose={() => setLpick(false)} />}
      {cls && timerOpen && (
        <div data-sc-class-timer className="fixed inset-0 z-[70] grid place-items-center p-4 bg-black/55 backdrop-blur-sm no-print" onClick={() => setTimerOpen(false)}>
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl p-4 pop-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3"><button onClick={() => setTimerOpen(false)} className="w-9 h-9 rounded-full bg-slate-100 text-lg">✕</button><div className="font-bold text-lg">⏱️ المؤقت · {cls.name}</div></div>
            <Timer cls={cls} big />
          </div>
        </div>
      )}
      {cls && <ClassTools open={tools} onClose={() => setTools(false)} cls={cls} idx={idx} data={st.data} />}
      {projector && cls && <ProjectorView model={projectorModel(idx)} close={() => setProjector(false)} addPoints={changeProjectorTeam} />}
      <Tour />
      <Toasts toasts={st.toasts} />
    </div>
  )
}

function HeaderSync({ pending, online }) {
  const [recent, setRecent] = useState(false)
  const was = useRef(false)
  const busy = !online || pending > 0
  useEffect(() => { if (was.current && !busy) { setRecent(true); const t = setTimeout(() => setRecent(false), 3000); was.current = busy; return () => clearTimeout(t) } was.current = busy }, [busy])
  if (!online) return <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-full bg-amber-400 text-amber-950 whitespace-nowrap" title="يعمل بدون إنترنت، يُحفظ تلقائيًا عند عودة الاتصال">📴 بدون إنترنت{pending ? ` · ${pending}` : ''}</span>
  if (pending) return <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-full bg-sky-300 text-sky-950 whitespace-nowrap">🔄 مزامنة…</span>
  if (recent) return <span className="shrink-0 text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-400 text-emerald-950 whitespace-nowrap">✓ تمت المزامنة</span>
  return null
}
function SyncBadge({ pending, online }) {
  if (!online) return <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-800 whitespace-nowrap" title="سيتم الحفظ تلقائيًا عند عودة الاتصال">⚠️ غير متصل{pending ? ` (${pending})` : ''}</span>
  if (pending) return <span className="text-xs px-2 py-1 rounded-full bg-sky-100 text-sky-700 whitespace-nowrap">⏳ حفظ...</span>
  return <span className="text-xs px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 whitespace-nowrap" title="كل التعديلات محفوظة ومتزامنة">✓ <span className="hidden sm:inline">محفوظ</span></span>
}

function Splash({ text = 'جارٍ التحميل...', small }) {
  return (
    <div className={`${small ? 'py-20' : 'h-full'} grid place-items-center text-slate-500`}>
      <div className="text-center"><div className="mb-3 flex justify-center animate-bounce"><Logo size={64} /></div>{text}</div>
    </div>
  )
}

function ClassroomModal({ value, onClose, onCreated, onAddStudents, classrooms, meta }) {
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
    const count = rows('sc_students').filter(s => s.classroom_id === value.id).length
    if (!confirm(`حذف الفصل «${value.name}» نهائيًا؟ عدد الطلاب المتأثرين: ${count}. ستُحذف بياناتهم والمهام والدرجات.`)) return
    remove('sc_classrooms', value.id)
    onClose()
  }
  return (
    <Modal open onClose={onClose} title={isNew ? 'فصل جديد' : 'إعدادات الفصل'}
      footer={<>{!isNew && <Btn variant="danger" onClick={del}>حذف الفصل</Btn>}{!isNew && <Btn onClick={() => { const id = value.id; onClose(); onAddStudents && onAddStudents(id) }} className="ml-auto">إضافة طلاب</Btn>}<Btn onClick={onClose}>إلغاء</Btn><Btn variant="primary" onClick={save}>{isNew ? 'التالي: إضافة الطلاب' : 'حفظ'}</Btn></>}>
      {isNew && <div className="flex items-center gap-2 mb-4 text-xs font-bold"><span className="px-3 py-1 rounded-full text-white" style={{ background: '#1f6fc5' }}>١ الفصل</span><span className="text-slate-400">←</span><span className="px-3 py-1 rounded-full bg-slate-100 text-slate-500">٢ الطلاب والصور والأرقام</span></div>}
      <Field label="اسم الفصل"><input autoFocus className={inputCls} value={f.name || ''} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="مثال: السابع - 3" /></Field>
      <Field label="المادة (اختياري)"><input className={inputCls} value={f.subject || ''} onChange={(e) => setF({ ...f, subject: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="عدد الصفوف"><input type="number" min="1" className={inputCls} value={f.rows_count ?? ''} onChange={(e) => setF({ ...f, rows_count: e.target.value })} /></Field>
        <Field label="المقاعد في كل صف" hint="الافتراضي 16"><input type="number" min="1" className={inputCls} value={f.seats_per_row ?? ''} onChange={(e) => setF({ ...f, seats_per_row: e.target.value })} /></Field>
      </div>
      {!isNew && meta && <Field label="حجم بطاقة الفصل في الرئيسية"><div className="flex gap-2">{[['s', 'صغير'], ['m', 'وسط'], ['l', 'كبير']].map(([v, l]) => { const cur = (meta.get(value, 0).size || 's'); return <button key={v} type="button" onClick={() => meta.set(value.id, { size: v })} className="flex-1 rounded-lg py-2 text-sm border-2" style={cur === v ? { borderColor: '#1f6fc5', background: '#e8f0fc', fontWeight: 800, color: '#1f6fc5' } : { borderColor: '#e2e8f0', color: '#475569' }}>{l}</button> })}</div></Field>}
    </Modal>
  )
}

function RecoveryScreen({ user }) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const save = async (event) => {
    event.preventDefault()
    if (busy) return
    if (password.length < 6) return setError('كلمة المرور يجب ألا تقل عن 6 أحرف.')
    if (password !== confirmation) return setError('كلمتا المرور غير متطابقتين.')
    setBusy(true); setError('')
    try {
      const { data, error: sessionError } = await supabase.auth.getUser()
      if (sessionError || data.user?.id !== user.id || data.user.email !== user.email) {
        setError('تعذّر التحقق من رابط الاستعادة. اطلب رابطًا جديدًا من صفحة الدخول.')
        return
      }
      const { error: saveError } = await supabase.auth.updateUser({ password })
      if (saveError) {
        setError(saveError.code === 'weak_password' ? 'اختر كلمة مرور أقوى.' : saveError.code === 'same_password' ? 'اختر كلمة مختلفة عن كلمة المرور الحالية.' : 'تعذّر حفظ كلمة المرور. حاول مرة أخرى أو اطلب رابطًا جديدًا.')
        return
      }
      setPassword(''); setConfirmation(''); setSaved(true)
    } catch { setError('تعذّر الاتصال بالخادم. حاول مرة أخرى.') }
    finally { setBusy(false) }
  }
  return <main className="min-h-[100dvh] grid place-items-center bg-slate-100 p-4" dir="rtl">
    <section className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-xl">
      <div className="mb-3 flex justify-center"><Logo size={58} /></div>
      <h1 className="mb-2 text-xl font-bold text-slate-800">تعيين كلمة مرور جديدة</h1>
      {saved ? <>
        <p role="status" className="mb-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">تم حفظ كلمة المرور للحساب الحالي. يمكنك الدخول لاحقًا ببريدك وكلمة المرور الجديدة.</p>
        <Btn variant="primary" onClick={clearRecovery}>متابعة إلى الفصل الذكي</Btn>
      </> : <form onSubmit={save} className="space-y-3">
        <p className="text-sm text-slate-600">عيّن كلمة مرور لحسابك الحالي دون إنشاء حساب جديد.</p>
        <label className="block text-sm font-bold text-slate-700">البريد الإلكتروني
          <input type="email" className={inputCls + ' mt-1'} dir="ltr" autoComplete="username" value={user.email || ''} readOnly />
        </label>
        <label className="block text-sm font-bold text-slate-700">كلمة المرور الجديدة
          <input type="password" className={inputCls + ' mt-1'} dir="ltr" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} minLength={6} required disabled={busy} />
        </label>
        <label className="block text-sm font-bold text-slate-700">تأكيد كلمة المرور الجديدة
          <input type="password" className={inputCls + ' mt-1'} dir="ltr" autoComplete="new-password" value={confirmation} onChange={(e) => { setConfirmation(e.target.value); setError('') }} minLength={6} required disabled={busy} />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Btn type="submit" variant="primary" disabled={busy}>{busy ? 'جارٍ الحفظ…' : 'حفظ كلمة المرور'}</Btn>
      </form>}
    </section>
  </main>
}

export default function App() {
  const recoveryUser = useSyncExternalStore(subscribeRecovery, getRecoveryUser)
  if (recoveryUser) return <><BootSplash recovery /><RecoveryScreen key={recoveryUser.id} user={recoveryUser} /></>
  return <><BootSplash /><AppInner /></>
}
