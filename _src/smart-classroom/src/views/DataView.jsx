import { Ico } from '../components/Icon'
import { useState } from 'react'
import { supabase, checkSecurityAccount } from '../lib/supabase'
import { TABLES, rows, getState, isDemoMode, reload, toast, bulkInsert, update } from '../lib/store'
import { exportStudentsExcel, readStudentsFile, exportGradesExcel } from '../lib/exporters'
import { buildContactsLink } from '../lib/linkImport'
import { createSampleClass, deleteSampleClass, isDemo } from '../lib/sample'
import { downloadBlob, todayISO, fmtDateTime, jewel, arN, AR_STUDENT, AR_POINT } from '../lib/utils'
import { addStudents } from '../components/AddStudentsModal'
import { Btn, inputCls, Modal } from '../components/ui'
import { readRosterFile, applyRoster, exportContacts } from '../lib/contacts'
import { decodeRoster, toRosterList } from '../lib/linkImport'
import { findDuplicates, mergeDuplicates } from '../lib/dedupe'
import { parsePackRef, importPack, packMsg } from '../lib/pack'
import IndicatorManager from '../components/IndicatorManager'

const TABLE_NAMES = { sc_classrooms: 'فصل', sc_students: 'طالب', sc_groups: 'مجموعة', sc_tasks: 'مهمة', sc_task_assignments: 'حالة مهمة', sc_grade_columns: 'عمود تقييم', sc_grades: 'درجة', sc_notes: 'ملاحظة', sc_attendance: 'حضور' }
const ACTIONS = { insert: 'إضافة', update: 'تعديل', delete: 'حذف' }

export default function DataView({ cls, idx, data, classrooms, setClassId }) {
  const account = getState().user
  const [displayMatch, setDisplayMatch] = useState(null)
  const shownAccount = displayMatch && account?.id === displayMatch.id && account.email === displayMatch.original
    ? { ...account, email: displayMatch.verified }
    : account
  const [preview, setPreview] = useState(null)
  const [showInd, setShowInd] = useState(false)
  const [audit, setAudit] = useState(null)
  const [busy, setBusy] = useState(false)
  const [openKey, setOpenKey] = useState('import')
  const [roster, setRoster] = useState(null)
  const onRoster = async (file) => {
    if (!file) return
    try { const l = await readRosterFile(file); if (!l.length) return toast('لم أجد طلابًا في الملف', 'error'); setRoster(l) } catch (e) { toast('تعذّر قراءة الملف: ' + e.message, 'error') }
  }
  const [code, setCode] = useState('')
  const pasteRoster = async () => {
    const pr = parsePackRef(code)
    if (pr) { try { const r = await importPack(pr); setCode(''); return toast(packMsg(r), 'success') } catch (e) { return toast('تعذّر الاستيراد: ' + e.message, 'error') } }
    const json = await decodeRoster(code)
    if (!json) return toast('الرابط أو الرمز غير صالح', 'error')
    const list = toRosterList(json); const r = applyRoster(list); setCode('')
    toast(`تم الاستيراد: ${arN(list.length, AR_STUDENT)} (${r.added} جديد، ${r.updated} محدّث)، ${r.classes} فصل جديد`, 'success')
  }
  const cleanDupes = () => {
    const f = findDuplicates()
    const n = f.reduce((a, g) => a + g.safe.length, 0), b = f.reduce((a, g) => a + g.blocked.length, 0)
    if (!f.length) return toast('لا توجد أسماء مكررة', 'success')
    const names = f.slice(0, 8).map((g) => g.keep.full_name).join('، ')
    if (!n) return toast(`وُجد ${b} مكرر لكن لديهم درجات أو حضور، لم أحذف شيئًا (${names})`, 'error')
    if (!confirm(`وُجد ${n} طالب مكرر بدون أي درجات أو حضور أو ملاحظات: ${names}. سأحذف المكرر وأبقي النسخة الأكمل وأنقل الصورة والمقعد إن لزم.${b ? ` (و${b} آخرين لديهم بيانات: لن أمسهم)` : ''} متابعة؟`)) return
    const r = mergeDuplicates(f)
    toast(`تم حذف ${r.removed} مكرر${r.left ? `، وبقي ${r.left} لديهم بيانات` : ''}`, 'success')
  }
  const confirmRoster = () => { const r = applyRoster(roster); toast(`تم: ${r.added} طالب جديد، ${r.updated} تحديث، ${r.classes} فصل جديد`, 'success'); setRoster(null) }
  const indicators = [...data.sc_indicators.values()].sort((a, b) => a.sort - b.sort)

  const onImport = async (file) => {
    if (!file) return
    try {
      const list = await readStudentsFile(file)
      if (!list.length) return toast('لم يتم العثور على أسماء في الملف', 'error')
      setPreview(list)
    } catch (e) { toast('تعذّر قراءة الملف: ' + e.message, 'error') }
  }
  const confirmImport = () => {
    const existing = new Set(idx.students.map((s) => s.full_name.trim()))
    const fresh = preview.filter((p) => !existing.has(p.full_name))
    addStudentsBulk(cls, fresh)
    toast(`تم استيراد ${fresh.length} طالب${preview.length - fresh.length ? ` (تجاهل ${preview.length - fresh.length} مكرر)` : ''}`, 'success')
    setPreview(null)
  }

  const backup = () => {
    const out = { app: 'smart-classroom', version: 1, exported_at: new Date().toISOString(), tables: Object.fromEntries(TABLES.map((t) => [t, rows(t)])) }
    downloadBlob(new Blob([JSON.stringify(out)], { type: 'application/json' }), `نسخة-احتياطية-الفصل-الذكي-${todayISO()}.json`)
    toast('تم تنزيل النسخة الاحتياطية', 'success')
  }
  const restore = async (file) => {
    if (!file) return
    let json
    try { json = JSON.parse(await file.text()) } catch { return toast('ملف غير صالح', 'error') }
    if (json.app !== 'smart-classroom' || !json.tables) return toast('هذا ليس ملف نسخة احتياطية للفصل الذكي', 'error')
    const n = (json.tables.sc_students || []).length
    if (!confirm(`استعادة ${(json.tables.sc_classrooms || []).length} فصل و${n} طالب؟ سيتم دمجها مع بياناتك الحالية (السجلات المتطابقة تُستبدل بنسخة الملف).`)) return
    setBusy(true)
    const uid = getState().user.id
    try {
      for (const t of TABLES) {
        const list = (json.tables[t] || []).map((r) => ({ ...r, owner_id: uid }))
        for (let i = 0; i < list.length; i += 400) {
          const { error } = await supabase.from(t).upsert(list.slice(i, i + 400), { onConflict: 'id' })
          if (error) throw error
        }
      }
      await reload()
      toast('تمت الاستعادة بنجاح', 'success')
    } catch (e) { toast('فشلت الاستعادة: ' + e.message, 'error') } finally { setBusy(false) }
  }
  const loadAudit = async () => {
    const { data: a, error } = await supabase.from('sc_audit').select('*').order('created_at', { ascending: false }).limit(300)
    if (error) return toast(error.message, 'error')
    setAudit(a)
  }
  const sampleClass = classrooms.find(isDemo)
  const sampleCount = sampleClass ? [...data.sc_students.values()].filter(s => s.classroom_id === sampleClass.id).length : 0
  const sample = () => {
    if (sampleClass) {
      if (!confirm(`إعادة ضبط «${sampleClass.name}»؟ عدد الطلاب المتأثرين: ${sampleCount}. سيُحذف هذا الصف التجريبي وتعديلاته ويُنشأ صف بديل. الفصول الأخرى لا تتأثر.`)) return
      if (!deleteSampleClass(sampleClass.id)) return toast('لم يُحذف الصف: تعذّر التحقق منه', 'error')
    }
    const c = createSampleClass()
    setClassId(c.id)
    toast('تم إنشاء الصف التجريبي. يمكنك إعادة ضبطه أو حذفه من هنا', 'success')
  }
  const delDemo = () => {
    if (!sampleClass || !confirm(`حذف «${sampleClass.name}» وكل بياناته؟ عدد الطلاب المتأثرين: ${sampleCount}. الفصول الأخرى لا تتأثر.`)) return
    if (!deleteSampleClass(sampleClass.id)) return toast('لم يُحذف الصف: تعذّر التحقق منه', 'error')
    const rest = rows('sc_classrooms').find((c) => !isDemo(c))
    if (rest) setClassId(rest.id)
    toast('تم حذف الصف التجريبي', 'success')
  }
  const NEW_SITE = 'https://smartclassroom.online/'
  const onOldLink = /github\.io$/.test(location.hostname)
  const moveContacts = () => {
    const { link, count } = buildContactsLink(NEW_SITE)
    if (!count) return toast('لا توجد أرقام أولياء أمور محفوظة على هذا الجهاز', 'error')
    if (confirm(`سيتم نقل ${count} بطاقة (أرقام أولياء الأمور) إلى الرابط الجديد. متابعة؟`)) location.href = link
  }

  const gb = 'glossy pressable inline-flex items-center gap-1.5 rounded-xl text-white text-sm font-bold px-3.5 py-2 shadow'
  return (
    <div className="pg-white min-h-[calc(100vh-7rem)] p-3 sm:p-5" style={{ background: '#fff' }}>
      <div className="max-w-2xl mx-auto space-y-2.5">
        <h2 className="sc-data-title"><Ico n="db" size="22" /> البيانات والنسخ الاحتياطي</h2>
        <Section icon="download" color="#1f6fc5" k="import" openKey={openKey} setOpenKey={setOpenKey} title="استيراد الطلاب من Excel" desc={`ملف فيه «الاسم» و«الرقم» — يُضافون إلى ${cls?.name || 'الفصل'}`}>
          {cls ? (
            <label className="inline-flex"><span className={gb + ' cursor-pointer'} style={{ background: jewel('#1f6fc5') }}><Ico n="folder" /> اختيار ملف…</span><input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { onImport(e.target.files[0]); e.target.value = '' }} /></label>
          ) : <p className="text-sm text-slate-500">أنشئ فصلًا أولًا.</p>}
        </Section>

        <Section icon="book" color="#8e44ad" k="roster" openKey={openKey} setOpenKey={setOpenKey} title="استيراد قائمة المدرسة" desc="فصول وأسماء وهواتف — الأرقام تُحفظ على هذا الجهاز فقط">
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex"><span className={gb + ' cursor-pointer'} style={{ background: jewel('#8e44ad') }}><Ico n="folder" /> اختيار ملف القائمة…</span><input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => { onRoster(e.target.files[0]); e.target.value = '' }} /></label>
            <button className={gb} style={{ background: jewel('#1f6fc5') }} onClick={() => exportContacts(classrooms, data)}><Ico n="download" /> نسخة من الأرقام</button>
          </div>
          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="text-xs text-slate-400 mb-2">أو الصق رابط الاستيراد الخاص هنا:</p>
            <textarea dir="ltr" rows={2} value={code} onChange={(e) => setCode(e.target.value)} className={inputCls} placeholder="https://…#roster=…" />
            <button className={gb + ' mt-2 disabled:opacity-50'} style={{ background: jewel('#f39c12') }} onClick={pasteRoster} disabled={!code.trim()}>استيراد من الرابط</button>
          </div>
        </Section>

        <Section icon="sparkles" color="#f39c12" k="dupes" openKey={openKey} setOpenKey={setOpenKey} title="تنظيف الأسماء المكررة" desc="يحذف فقط المكرر بلا درجات أو حضور، ويسأل قبل الحذف">
          <button className={gb} style={{ background: jewel('#f39c12') }} onClick={cleanDupes}><Ico n="sparkles" /> فحص وتنظيف المكررات</button>
        </Section>

        <Section icon="upload" color="#27ae60" k="export" openKey={openKey} setOpenKey={setOpenKey} title="تصدير البيانات" desc="قوائم الطلاب والدرجات بصيغة Excel">
          <div className="flex flex-wrap gap-2">
            <button className={gb} style={{ background: jewel('#27ae60') }} onClick={() => exportStudentsExcel(classrooms, data)}><Ico n="table" /> قوائم الطلاب (كل الفصول)</button>
            {cls && <button className={gb} style={{ background: jewel('#1f6fc5') }} onClick={() => exportGradesExcel(cls, idx, idx.students)}><Ico n="table" /> درجات {cls.name}</button>}
          </div>
        </Section>

        <Section icon="db" color="#1f6fc5" k="backup" openKey={openKey} setOpenKey={setOpenKey} title="النسخ الاحتياطي والاستعادة" desc="حفظ تلقائي في السحابة، ونسخة كاملة عند الطلب">
          <div className="flex flex-wrap gap-2">
            <button className={gb} style={{ background: jewel('#1f6fc5') }} onClick={backup}><Ico n="download" /> تنزيل نسخة احتياطية</button>
            <label className="inline-flex"><span className={gb + ' cursor-pointer ' + (busy ? 'opacity-50' : '')} style={{ background: jewel('#5b6fd6') }}><Ico n={busy ? 'hourglass' : 'upload'} /> {busy ? 'جارٍ الاستعادة…' : 'استعادة من ملف'}</span><input type="file" accept=".json" className="hidden" disabled={busy} onChange={(e) => { restore(e.target.files[0]); e.target.value = '' }} /></label>
            <button className={gb} style={{ background: jewel('#64748b') }} onClick={() => reload().then((ok) => ok && toast('تمت المزامنة', 'success'))}><Ico n="refresh" /> مزامنة الآن</button>
          </div>
        </Section>

        <Section icon="alert" color="#ef5f5a" k="ind" openKey={openKey} setOpenKey={setOpenKey} title="المؤشرات" desc={indicators.map((i) => i.name).join(' · ') || 'لا توجد مؤشرات'}>
          <div className="flex flex-wrap gap-1.5 mb-3">{indicators.map((i) => <span key={i.id} className="text-sm px-2 py-1 rounded-full" style={{ background: i.color + '18', color: i.color }}>{i.emoji} {i.name}</span>)}</div>
          <button className={gb} style={{ background: jewel('#ef5f5a') }} onClick={() => setShowInd(true)}><Ico n="w_gear" /> إدارة المؤشرات</button>
        </Section>

        <Section icon="flask" color="#5b6fd6" k="sample" openKey={openKey} setOpenKey={setOpenKey} title="بيانات تجريبية" desc="فصل تجريبي منفصل لتجربة الميزات، لا يمس فصولك">
          <button className={gb} style={{ background: jewel('#5b6fd6') }} onClick={sample}><Ico n="flask" /> {sampleClass ? 'إعادة ضبط الصف التجريبي' : 'إنشاء صف تجريبي'}</button>
          {sampleClass && <button className={gb + ' mr-2'} style={{ background: jewel('#ef5f5a') }} onClick={delDemo}><Ico n="trash" /> حذف الصف التجريبي</button>}
          <div className="text-xs text-slate-500 mt-2 leading-6">يحتوي: طلاب، فرق، درجات (تدريبات، واجبات، اختبار، مشروع، سلوك)، حضور، ملاحظات، مهام، أولياء أمور بأرقام وهمية (لا ترسل لأحد)، وطلاب VIP للشهادات.</div>
        </Section>

        {onOldLink && (
          <Section icon="globe" color="#1f6fc5" k="move" openKey={openKey} setOpenKey={setOpenKey} title="الانتقال إلى الرابط الجديد" desc="smartclassroom.online، انقل أرقام أولياء الأمور بضغطة">
            <p className="text-xs text-slate-500 mb-2 leading-6">أرقام أولياء الأمور محفوظة على جهازك فقط، فلا تنتقل وحدها مع الرابط الجديد. اضغط الزر لنقلها، ثم سجّل دخولك هناك بنفس الحساب وستجد فصولك وطلابك كما هي.</p>
            <button className={gb} style={{ background: jewel('#1f6fc5') }} onClick={moveContacts}><Ico n="send" /> نقل الأرقام وفتح الرابط الجديد</button>
          </Section>
        )}

        <Section icon="clipboard" color="#0ea5e9" k="audit" openKey={openKey} setOpenKey={setOpenKey} title="سجل التعديلات" desc="سجل تلقائي لكل إضافة وتعديل وحذف">
          <button className={gb} style={{ background: jewel('#0ea5e9') }} onClick={loadAudit}>عرض آخر 300 تعديل</button>
        </Section>

        {!isDemoMode() && shownAccount?.email && (
          <Section icon="user" color="#334155" k="account" openKey={openKey} setOpenKey={setOpenKey} title="الحساب والأمان" desc={shownAccount.email}>
            <PasswordSettings key={shownAccount.id + ':' + shownAccount.email} user={shownAccount} buttonClass={gb} />
            <EmailSettings key={shownAccount.id} user={shownAccount} buttonClass={gb} onVerifiedDisplay={(verified) => {
              const current = getState().user
              if (current?.id === shownAccount.id && current.email === shownAccount.email) {
                setDisplayMatch({ id: current.id, original: current.email, verified })
                return true
              }
              return false
            }} />
          </Section>
        )}
      </div>

      <IndicatorManager open={showInd} onClose={() => setShowInd(false)} indicators={indicators} />
      <Modal open={!!preview} onClose={() => setPreview(null)} title={`معاينة الاستيراد (${preview?.length || 0})`} footer={<><Btn onClick={() => setPreview(null)}>إلغاء</Btn><Btn variant="primary" onClick={confirmImport}>استيراد</Btn></>}>
        <div className="max-h-80 overflow-y-auto text-sm divide-y">{preview?.map((p, i) => <div key={i} className="py-1.5 flex justify-between"><span>{p.full_name}</span><span className="text-slate-400">{p.student_code}</span></div>)}</div>
      </Modal>
      <Modal open={!!roster} onClose={() => setRoster(null)} title="معاينة قائمة المدرسة" footer={<><Btn onClick={() => setRoster(null)}>إلغاء</Btn><Btn variant="primary" onClick={confirmRoster}>استيراد</Btn></>}>
        <div className="text-sm space-y-1">{[...new Set((roster || []).map((r) => r.cls))].map((c) => { const l = roster.filter((r) => r.cls === c); return <div key={c} className="flex justify-between border-b py-1.5"><b>{c}</b><span>{l.length} طالب · {l.filter((r) => r.info.phones.length).length} لديهم أرقام</span></div> })}</div>
      </Modal>
      <Modal open={!!audit} onClose={() => setAudit(null)} title="سجل التعديلات" wide>
        <div className="text-sm divide-y">
          {audit?.map((a) => (
            <div key={a.id} className="py-2 flex gap-3">
              <span className={`text-xs px-2 py-0.5 rounded-full h-fit ${a.action === 'delete' ? 'bg-red-50 text-red-600' : a.action === 'insert' ? 'bg-emerald-50 text-emerald-700' : 'bg-sky-50 text-sky-700'}`}>{ACTIONS[a.action]}</span>
              <div className="flex-1 min-w-0"><div>{TABLE_NAMES[a.table_name] || a.table_name}: <span className="text-slate-600">{describe(a, data)}</span></div><div className="text-xs text-slate-400">{fmtDateTime(a.created_at)}</div></div>
            </div>
          ))}
          {audit && !audit.length && <div className="text-slate-400 py-6 text-center">لا يوجد سجل بعد</div>}
        </div>
      </Modal>
    </div>
  )
}

const SECURITY_CHECK_MESSAGES = {
  network: 'تعذّر الاتصال بخادم تسجيل الدخول.',
  missing: 'لا توجد جلسة دخول صالحة على الخادم. قد تكون الفصول الظاهرة محفوظة على الجهاز.',
  rejected: 'الخادم لم يقبل جلسة الدخول.',
  malformed: 'لم تصل معلومات الحساب كاملة من الخادم.',
  identity: 'معرّف الحساب على الخادم مختلف عن الحساب الظاهر هنا.',
  email: 'الحساب نفسه، لكن البريد المسجّل على الخادم مختلف عن البريد الظاهر هنا.',
}

function PasswordSettings({ user, buttonClass }) {
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const toggle = (value) => {
    setOpen(value); setPassword(''); setConfirmPassword(''); setError('')
  }
  const save = async (event) => {
    event.preventDefault()
    if (busy) return
    if (password.length < 6) return setError('كلمة المرور يجب ألا تقل عن 6 أحرف.')
    if (password !== confirmPassword) return setError('كلمتا المرور غير متطابقتين.')
    setBusy(true); setError('')
    try {
      const problem = await checkSecurityAccount(user)
      if (problem) { setError(SECURITY_CHECK_MESSAGES[problem] + ' لم تتغيّر كلمة المرور.'); return }
      const { error: saveError } = await supabase.auth.updateUser({ password })
      if (saveError) {
        setError(saveError.code === 'weak_password' ? 'اختر كلمة مرور أقوى.' : saveError.code === 'same_password' ? 'اختر كلمة مختلفة عن كلمة المرور الحالية.' : 'تعذّر حفظ كلمة المرور. تأكّد من اتصالك وأعد المحاولة. إذا طلب الموقع التحقق مرة أخرى، ادخل بحساب Google نفسه.')
        return
      }
      toggle(false)
      toast('تم حفظ كلمة المرور. يمكنك الدخول بالبريد نفسه وكلمة المرور الجديدة.', 'success')
    } catch {
      setError('تعذّر الاتصال بالخادم. حاول مرة أخرى.')
    } finally {
      setBusy(false)
    }
  }
  return (<>
    <p className="text-sm text-slate-600 mb-3">عيّن كلمة مرور لحسابك الحالي للدخول بالبريد الإلكتروني. لا تحتاج إلى حساب جديد.</p>
    {!open ? <button type="button" className={buttonClass} style={{ background: jewel('#334155') }} onClick={() => toggle(true)}><Ico n="key" /> تعيين أو تغيير كلمة المرور</button> : (
      <form onSubmit={save} className="space-y-3 max-w-sm" aria-label="تعيين كلمة مرور للحساب الحالي">
        <label className="block text-sm font-bold text-slate-700">البريد الإلكتروني
          <input className={inputCls + ' mt-1'} type="email" dir="ltr" autoComplete="username" value={user.email} readOnly />
        </label>
        <label className="block text-sm font-bold text-slate-700">كلمة المرور الجديدة
          <input className={inputCls + ' mt-1'} type="password" dir="ltr" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} required minLength={6} disabled={busy} />
        </label>
        <label className="block text-sm font-bold text-slate-700">تأكيد كلمة المرور الجديدة
          <input className={inputCls + ' mt-1'} type="password" dir="ltr" autoComplete="new-password" value={confirmPassword} onChange={(e) => { setConfirmPassword(e.target.value); setError('') }} required minLength={6} disabled={busy} />
        </label>
        <p className="text-xs text-slate-600">استخدم كلمة قوية لا تستعملها في أي حساب آخر.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex gap-2"><Btn type="submit" variant="primary" disabled={busy}>{busy ? 'جارٍ الحفظ…' : 'حفظ كلمة المرور'}</Btn><Btn type="button" disabled={busy} onClick={() => toggle(false)}>إلغاء</Btn></div>
      </form>
    )}
  </>)
}

function EmailSettings({ user, buttonClass, onVerifiedDisplay }) {
  const [open, setOpen] = useState(false)
  const [email, setEmail] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [requested, setRequested] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [finding, setFinding] = useState('')
  const nextEmail = email.trim().toLowerCase()
  const go = async (event) => {
    event.preventDefault()
    if (busy || requested) return
    if (nextEmail === user.email.toLowerCase()) return setError('اكتب بريدًا مختلفًا عن بريدك الحالي.')
    setBusy(true); setError(''); setFinding('')
    try {
      const problem = await checkSecurityAccount(user, nextEmail)
      if (problem === 'email-target' || problem === 'email-other') {
        setConfirming(false)
        const refreshed = problem === 'email-target' && !confirming && onVerifiedDisplay(nextEmail)
        setFinding(refreshed ? 'display-updated' : problem)
        return
      }
      if (problem) { setError(SECURITY_CHECK_MESSAGES[problem] + ' لم يُرسل طلب تغيير البريد.'); return }
      if (!confirming) { setConfirming(true); return }
      const { error: sendError } = await supabase.auth.updateUser({ email: nextEmail }, {
        emailRedirectTo: location.origin + location.pathname,
      })
      if (sendError) {
        setError(sendError.code === 'email_address_not_authorized' ? 'لم يسمح مزوّد البريد بإرسال رسالة التأكيد. بريد الدخول الحالي لم يتغيّر.' : sendError.code === 'over_email_send_rate_limit' || sendError.code === 'over_request_rate_limit' ? 'طلبات التأكيد كثيرة الآن. انتظر قبل المحاولة مجددًا. بريد الدخول الحالي لم يتغيّر.' : 'تعذّر تقديم طلب تغيير البريد. تحقّق من الاتصال أو اطلب المساعدة. لا تسجّل الخروج.')
        return
      }
      setRequested(true)
    } catch { setError(confirming ? 'تعذّر الاتصال بالخادم. لا تسجّل الخروج. تحقّق أولًا من بريدك قبل تكرار الطلب.' : 'تعذّر الاتصال بخادم تسجيل الدخول. لم يُرسل طلب تغيير البريد.') }
    finally { setBusy(false) }
  }
  const close = () => { setOpen(false); setEmail(''); setConfirming(false); setRequested(false); setError(''); setFinding('') }
  return <div className="mt-4 border-t border-slate-100 pt-3">
    {!open ? <button type="button" className={buttonClass} style={{ background: jewel('#1f6fc5') }} onClick={() => setOpen(true)}><Ico n="user" /> تغيير البريد</button> : (
      <form onSubmit={go} className="space-y-3 max-w-sm" aria-label="تغيير بريد الدخول">
        <h3 className="font-bold text-slate-800">تغيير بريد الدخول</h3>
        <p className="text-sm text-slate-600">يبقى الحساب وفصوله كما هي. افتح البريد الجديد، وقد يُطلب منك تأكيد البريد الحالي أيضًا.</p>
        <label className="block text-sm font-bold text-slate-700">البريد الحالي
          <input className={inputCls + ' mt-1'} type="email" dir="ltr" value={user.email} readOnly />
        </label>
        <label className="block text-sm font-bold text-slate-700">البريد الجديد
          <input className={inputCls + ' mt-1'} type="email" dir="ltr" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setConfirming(false); setError(''); setFinding('') }} required readOnly={confirming || requested} />
        </label>
        {confirming && !requested && <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-slate-700">هل تريد طلب تأكيد تغيير بريد الدخول؟ لا تسجّل الخروج حتى يظهر البريد الجديد في الحساب وتجرب الدخول به.</p>}
        {requested && <p role="status" className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-slate-700">قُدّم الطلب. هذا لا يؤكد إرسال البريد أو تغييره. راجع الوارد والبريد غير المرغوب فيه في العنوانين. بعد التأكيد، حدّث صفحة «الحساب والأمان» دون تسجيل الخروج. إذا بقي العنوان القديم، لم يكتمل التغيير.</p>}
        {finding && <p role="status" className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-slate-700">{finding === 'display-updated'
          ? 'البريد الذي أدخلته مسجّل بالفعل لهذا الحساب. حدّثنا عرضه هنا فقط. لم نغيّر حسابك أو نرسل رسالة. لا تسجّل الخروج.'
          : finding === 'email-target'
          ? 'البريد الذي أدخلته هو بريد هذا الحساب المسجّل على الخادم بالفعل. لم يُرسل طلب تغيير. لا تسجّل الخروج؛ البريد الظاهر في هذه الصفحة لم يتحدّث بعد.'
          : 'البريد الذي أدخلته لا يطابق البريد المسجّل لهذا الحساب على الخادم. لم يُرسل طلب تغيير. اترك الجلسة مفتوحة.'}</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <div className="flex gap-2">
          {!requested && <Btn type="submit" variant="primary" disabled={busy}>{busy ? (confirming ? 'جارٍ تقديم الطلب…' : 'جارٍ فحص الجلسة…') : confirming ? 'طلب إرسال التأكيد' : 'فحص الجلسة ومراجعة التغيير'}</Btn>}
          <Btn type="button" disabled={busy} onClick={close}>{requested ? 'إغلاق' : 'إلغاء'}</Btn>
        </div>
      </form>
    )}
  </div>
}

function Section({ icon, color, title, desc, k, openKey, setOpenKey, children }) {
  const open = openKey === k
  return (
    <div className="sc-settings-panel rounded-2xl overflow-hidden">
      <button aria-expanded={open} onClick={() => setOpenKey(open ? null : k)} className="w-full flex items-center gap-3 px-3.5 py-2.5 text-start">
        <span className="glossy w-10 h-10 grid place-items-center rounded-xl text-xl text-white shrink-0" style={{ background: jewel(color) }}><Ico n={icon} size="21" /></span>
        <span className="flex-1 min-w-0">
          <span className="font-bold text-slate-800 block leading-tight">{title}</span>
          <span className="text-xs text-slate-600 block break-words" dir="auto">{desc}</span>
        </span>
        <span className={`text-brand-800 text-lg transition-transform ${open ? 'rotate-180' : ''}`}><Ico n="chevron" className="-rotate-90" /></span>
      </button>
      {open && <div className="px-3.5 pb-3.5 pt-2.5 border-t border-slate-100">{children}</div>}
    </div>
  )
}

function describe(a, data) {
  const d = a.data || {}
  const st = (id) => data.sc_students.get(id)?.full_name || 'طالب'
  switch (a.table_name) {
    case 'sc_students': return d.full_name
    case 'sc_classrooms': return d.name
    case 'sc_groups': return `${d.name} (${arN(d.points, AR_POINT)})`
    case 'sc_tasks': return d.title
    case 'sc_grade_columns': return `${d.name} من ${d.max_score}`
    case 'sc_grades': return `${st(d.student_id)} ← ${d.score ?? '—'} (${data.sc_grade_columns.get(d.column_id)?.name || ''})`
    case 'sc_task_assignments': return `${st(d.student_id)} ← ${d.status}${d.score != null ? ' · ' + d.score : ''}`
    case 'sc_notes': return `${st(d.student_id)}: ${d.body || ''}`
    case 'sc_attendance': return `${st(d.student_id)} ${d.day}: ${d.status}`
    default: return ''
  }
}

// bulk add students into free seats (fast path for imports)
function addStudentsBulk(cls, list) {
  if (list.length <= 20) return addStudents(cls, list)
  const current = rows('sc_students').filter((s) => s.classroom_id === cls.id)
  const taken = new Set(current.filter((s) => s.seat_row != null).map((s) => s.seat_row + ':' + s.seat_col))
  const free = []
  let r = 0
  while (free.length < list.length) {
    for (let c = 0; c < cls.seats_per_row && free.length < list.length; c++) if (!taken.has(r + ':' + c)) free.push([r, c])
    r++
  }
  const rowsNeeded = Math.max(cls.rows_count, free[free.length - 1][0] + 1)
  bulkInsert('sc_students', list.map((s, i) => ({ classroom_id: cls.id, full_name: s.full_name, student_code: s.student_code || null, seat_row: free[i][0], seat_col: free[i][1], info: {} })))
  if (rowsNeeded !== cls.rows_count) update('sc_classrooms', cls.id, { rows_count: rowsNeeded })
}
