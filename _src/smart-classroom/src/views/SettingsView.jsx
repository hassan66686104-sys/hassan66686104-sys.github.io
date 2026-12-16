import CoinSyncSettings from '../components/CoinSyncSettings'
import { Ico } from '../components/Icon'
import { useState, useEffect } from 'react'
import { nameMode, showLevels } from '../lib/utils'
import { voiceCount, voiceTest } from '../lib/voice'
import { isMuted, speakName, setMuted, getVol, setVol, sfx } from '../lib/sound'
import { usePrefs } from '../lib/prefs'
import RoulettesView from './RoulettesView'
import QRCode from 'qrcode'

const Row = ({ icon, title, children }) => (
  <div className="px-4 py-3.5">
    <div className="flex items-center gap-3 mb-2"><span className="text-2xl w-8 text-center">{icon}</span><span className="font-semibold text-base">{title}</span></div>
    <div className="flex flex-wrap gap-2 ps-11">{children}</div>
  </div>
)
const Chip = ({ on, onClick, children, style }) => (
  <button onClick={onClick} style={style} className={`px-3.5 py-2 rounded-xl text-sm border-2 transition ${on ? 'border-brand-700 bg-brand-50 text-brand-900 font-bold' : 'border-slate-200 bg-white text-slate-600'}`}>{children}</button>
)
const Switch = ({ on, onChange }) => (
  <button onClick={() => onChange(!on)} className={`w-14 h-8 rounded-full p-1 transition ${on ? 'bg-brand-700' : 'bg-slate-300'}`} role="switch" aria-checked={on}><span className={`block w-6 h-6 rounded-full bg-white shadow transition-transform ${on ? '-translate-x-6' : ''}`} /></button>
)

function VoiceCard() {
  const [n, setN] = useState(null), [msg, setMsg] = useState('')
  useEffect(() => { voiceCount().then(setN) }, [])
  const test = async () => {
    setMsg('...')
    if (isMuted()) return setMsg('الأصوات مكتومة: اضغط زر الصوت في أعلى الصفحة لتشغيلها')
    const r = await voiceTest()
    setMsg(r.ok ? (r.err === 'intro-only' ? 'يعمل (لا توجد أسماء محمّلة بعد)' : 'سمعت الصوت؟ إن لم تسمع: أوقف زر الرنين الجانبي (الصامت) وارفع الصوت') : 'لم يعمل الصوت (' + (r.err || '?') + '). اضغط الزر مرة أخرى بعد لمس الشاشة، وأوقف وضع الصامت')
    if (!r.ok) speakName('تجربة')
  }
  return (
    <div>
      <div className="ps-0 space-y-2">
        <div className="text-sm text-slate-600">{n === null ? '…' : n ? `الأسماء المحمّلة على هذا الجهاز: ${n}` : 'لا توجد أسماء محمّلة: افتح رابط الاستيراد (الصور والأسماء) مرة أخرى'}</div>
        <button onClick={test} className="px-4 py-2 rounded-xl bg-brand-700 text-white font-bold text-sm"><Ico n="volume" /> تجربة الصوت</button>
        {msg && <div className="text-sm">{msg}</div>}
        <div className="text-xs text-slate-400">على الآيفون: يجب أن يكون زر الرنين الجانبي غير صامت.</div>
      </div>
    </div>
  )
}

const Card = ({ icon, color, title, children, open: o0 = true }) => {
  const [open, setOpen] = useState(o0)
  return (
    <div className="sc-settings-panel rounded-2xl overflow-hidden">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center gap-3 px-3 py-3 text-start" style={{ background: 'rgba(255,255,255,.1)' }}>
        <span className="w-10 h-10 rounded-xl grid place-items-center text-2xl text-white shadow" style={{ background: `linear-gradient(160deg,${color},${color}bb)`, boxShadow: 'inset 0 2px 0 rgba(255,255,255,.45), 0 3px 6px rgba(0,0,0,.2)' }}>{icon}</span>
        <span className="flex-1 font-extrabold text-slate-800">{title}</span>
        <span className={`text-xl text-slate-400 transition-transform ${open ? '-rotate-90' : ''}`}><Ico n="chevron" /></span>
      </button>
      {open && <div className="border-t border-slate-100 px-1 py-1">{children}</div>}
    </div>
  )
}

const SHARE_URL = 'https://smartclassroom.online/'
function ShareCard() {
  const [qr, setQr] = useState('')
  const [done, setDone] = useState('')
  const text = 'الفصل الذكي: تطبيق للمعلم لإدارة الفصل والطلاب والدرجات'
  useEffect(() => { QRCode.toDataURL(SHARE_URL, { width: 520, margin: 1, color: { dark: '#123c73', light: '#ffffff' } }).then(setQr).catch(() => {}) }, [])
  const flash = (m) => { setDone(m); setTimeout(() => setDone(''), 2200) }
  const share = async () => {
    try { if (navigator.share) { await navigator.share({ title: 'الفصل الذكي', text, url: SHARE_URL }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    window.open('https://wa.me/?text=' + encodeURIComponent(text + '\n' + SHARE_URL), '_blank')
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(SHARE_URL); flash('تم نسخ الرابط') }
    catch (e) { const t = document.createElement('textarea'); t.value = SHARE_URL; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); flash('تم نسخ الرابط') } catch (e2) {} t.remove() }
  }
  const btn = 'flex-1 min-h-[44px] rounded-xl px-3 py-2 font-extrabold text-white text-sm flex items-center justify-center gap-2 active:scale-95'
  return (
    <div className="px-3 py-3 space-y-3 text-center text-slate-700">
      <div className="text-sm opacity-90">امسح الرمز بكاميرا الجوال لفتح التطبيق، أو أرسل الرابط لأي شخص.</div>
      {qr && <img src={qr} alt="QR" className="mx-auto rounded-2xl bg-white p-2" style={{ width: 200, height: 200 }} />}
      <div dir="ltr" className="text-xs font-bold select-all break-all opacity-90">{SHARE_URL}</div>
      <div className="flex gap-2">
        <button onClick={share} className={btn} style={{ background: '#16a34a' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>
          مشاركة (واتساب، رسائل، وغيرها)
        </button>
        <button onClick={copy} className={btn} style={{ background: '#1f6fc5', maxWidth: '38%' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>
          نسخ الرابط
        </button>
      </div>
      <div className="flex gap-2">
        <a href={'sms:?&body=' + encodeURIComponent(text + ' ' + SHARE_URL)} className={btn} style={{ background: '#3b82f6' }}>رسالة نصية SMS</a>
        <a href={'https://wa.me/?text=' + encodeURIComponent(text + '\n' + SHARE_URL)} target="_blank" rel="noreferrer" className={btn} style={{ background: '#16a34a' }}>واتساب</a>
      </div>
      {done && <div className="text-sm font-extrabold" style={{ color: '#166534' }}>{done}</div>}
    </div>
  )
}

function SoundCard() {
  const [on, setOn] = useState(!isMuted()), [vol, setV] = useState(getVol())
  return (
    <div className="px-3 py-3 space-y-3" style={{ color: '#0c2a44' }}>
      <button onClick={() => { const n = !on; setOn(n); setMuted(!n); if (n) sfx.chime() }} className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-start" style={{ background: on ? '#e1eef5' : '#f1f5f9' }}>
        <span className="text-2xl"><Ico n={on ? "volume" : "mute"} /></span><span className="flex-1 font-extrabold">الأصوات</span>
        <span className="relative inline-block w-12 h-7 rounded-full transition" style={{ background: on ? '#1f6fc5' : '#cbd5e1' }}><span className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow transition-all" style={{ right: on ? 2 : 22 }} /></span>
      </button>
      {on && <div className="flex items-center gap-3"><span className="text-sm font-bold"><Ico n="volume" /></span><input type="range" min="0" max="1" step="0.05" value={vol} onChange={(e) => { const v = +e.target.value; setV(v); setVol(v) }} onPointerUp={() => sfx.chime()} className="flex-1 accent-brand-600" /><span className="text-sm font-bold"><Ico n="volume" /></span></div>}
    </div>
  )
}
export default function SettingsView({ setTab, cls, idx }) {
  const [zv, setZv] = useState(() => parseFloat(localStorage.getItem('sc-gzoom')) || 1)
  const [p, set] = usePrefs(); const [themeV, setThemeV] = useState(localStorage.getItem('sc-theme') !== 'classic'); const en = p.lang === 'en'; const T = (a, b) => (en ? b : a)
  return (
    <div className="pg-white min-h-full" style={{ background: '#fff' }}>
      <div className="max-w-xl mx-auto p-3 sm:p-5 space-y-3">
        <div className="text-center font-extrabold text-lg" style={{ color: "#1a5499" }}><Ico n="w_gear" /> {T('الإعدادات', 'Settings')}</div>
        <Card icon={<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>} color="#16a34a" title={T('مشاركة التطبيق', 'Share the app')} open={false}><ShareCard /></Card>
        <Card icon={<Ico n="refresh" />} color="#1f6fc5" title={T('مزامنة رصيد العملات', 'Coin balance sync')} open={false}><CoinSyncSettings /></Card>
        <Card icon={<Ico n="sliders" />} color="#1f6fc5" title={T('الأصوات والمستوى', 'Sounds & volume')}><SoundCard /></Card>
        <Card icon={<Ico n="volume" />} color="#1f6fc5" title={T('صوت اختيار الطالب', 'Student voice')}><div className="px-3 py-2"><VoiceCard /></div></Card>
        <Card icon={<Ico n="chart" />} color="#0d5a73" title={T('تنبيهات لوحة اليوم', 'Today alerts')}>
          <label className="flex items-center justify-between gap-3 px-4 py-3 text-sm">فرق تراجع الأداء (نقاط مئوية)<select className="rounded-lg border px-2 py-1" value={p.dayDrop || 15} onChange={e=>set({dayDrop:Number(e.target.value)})}>{[5,10,15,20,25,30].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
        </Card>
        <nav className="flex flex-wrap gap-4 px-3 py-2 text-brand-800 font-bold text-sm"><a href="./privacy.html">سياسة الخصوصية</a><a href="./help.html">التواصل والمساعدة</a><a href="./about.html">عن الفصل الذكي</a></nav>
        <Card icon={<Ico n="user" />} color="#8b5cf6" title={T('عرض أسماء الطلاب', 'Student names')}>
          <Row icon="" title="">
            <Chip on={nameMode() === 'short'} onClick={() => { localStorage.setItem('sc-namemode', 'short'); location.reload() }}>{T('الاسم المختصر (الأول والأخير)', 'Short name (first and last)')}</Chip>
            <Chip on={nameMode() === 'full'} onClick={() => { localStorage.setItem('sc-namemode', 'full'); location.reload() }}>{T('الاسم الكامل', 'Full name')}</Chip>
          </Row>
          <p className="px-4 pb-3 text-sm text-slate-700">{T('الاسم المختصر يُخفي الأسماء الوسطى فقط، ويبقي الاسم الأخير. لا يغيّر الاسم المسجّل.', 'The short name hides middle names only and keeps the last name. It does not change the saved name.')}</p>
        </Card>
        <Card icon={<Ico n="chart" />} color="#3b82d6" title={T('إظهار مستوى الطلاب وتصنيفهم', 'Show student levels')}>
          <Row icon="" title="">
            <Chip on={!showLevels()} onClick={() => { localStorage.setItem('sc-showlevels', '0'); location.reload() }}>{T('مخفي (خاص)', 'Hidden')}</Chip>
            <Chip on={showLevels()} onClick={() => { localStorage.setItem('sc-showlevels', '1'); location.reload() }}>{T('ظاهر', 'Shown')}</Chip>
          </Row>
          <div className="px-4 pb-3 text-xs text-slate-500">{T('عند الإخفاء: لا تظهر الشارات ولا الألوان ولا النسب بجانب الطلاب في الطلاب والجلسة وملف الطالب.', 'When hidden, level badges, colors and percents are not shown next to students.')}</div>
        </Card>
        <Card icon={<Ico n="star" />} color="#f59e0b" title={T('اسم الدور الإضافي في المجموعات', 'Extra group role name')}>
          <div className="px-4 py-3">
            <input className="w-full border border-slate-200 rounded-lg px-3 py-2" placeholder="الباحث" defaultValue={localStorage.getItem('sc-role-extra') || ''} onBlur={(e) => { localStorage.setItem('sc-role-extra', e.target.value.trim()); location.reload() }} />
            <div className="text-xs text-slate-500 mt-1">{T('الأدوار: قائد، متحدث، كاتب، + هذا الدور. الترتيب داخل المجموعة بنفس الترتيب.', 'Roles: leader, speaker, writer + this one.')}</div>
          </div>
        </Card>
        <Card icon={<Ico n="search" />} color="#1f6fc5" title={T('تكبير جدول الدرجات', 'Grades zoom')}>
          <div className="px-4 py-3 flex items-center gap-3">
            <input type="range" min="0.6" max={window.innerWidth < 640 ? 1.5 : 2} step="0.05" defaultValue={parseFloat(localStorage.getItem('sc-gzoom')) || 1} onChange={(e) => { localStorage.setItem('sc-gzoom', e.target.value); setZv(+e.target.value) }} className="flex-1 accent-brand-700" />
            <span className="font-bold w-12 text-center">{Math.round(zv * 100)}%</span>
            <button className="rounded-lg px-3 py-1.5 text-sm font-bold" style={{ background: '#e1eef5', color: '#1a5499' }} onClick={() => { localStorage.setItem('sc-gzoom', '1'); location.reload() }}>100%</button>
          </div>
          <div className="px-4 pb-3 text-xs text-slate-500">{T('يمكنك أيضًا التكبير بإصبعين على الجدول.', 'You can also pinch the table.')}</div>
        </Card>
        <Card icon={<Ico n="palette" />} color="#8b5cf6" title={T('نظام الألوان', 'Color theme')}>
          <Row icon="" title="">
            <Chip on={!themeV} onClick={() => { localStorage.setItem('sc-theme', 'classic'); document.body.classList.remove('th-vivid'); setThemeV(false) }}>{T('كلاسيكي', 'Classic')}</Chip>
            <Chip on={themeV} onClick={() => { localStorage.setItem('sc-theme', 'vivid'); document.body.classList.add('th-vivid'); setThemeV(true) }}>{T('حيوي', 'Vivid')}</Chip>
          </Row>
        </Card>
        <Card icon={<Ico n="chat" />} color="#3b82f6" title={T('اللغة', 'Language')}>
          <Row icon="" title="">
            <Chip on={p.lang === 'ar'} onClick={() => set({ lang: 'ar' })}>العربية</Chip>
            <Chip on={p.lang === 'en'} onClick={() => set({ lang: 'en' })}>English</Chip>
          </Row>
        </Card>
        <Card icon={<Ico n="m_wheel" />} color="#e11d48" title={T('الروليت (إنشاء وتعديل واختيار)', 'Roulettes')}>
          <div className="px-3 pt-2 text-xs text-slate-500">{T('أنشئ روليت أو عدّله، وشغّله بعجلة 1 أو عجلة 2. زر النرد في الأعلى للاختيار العشوائي السريع.', 'Create, edit and run roulettes. The header dice is the quick random pick.')}</div>
          {cls ? <RoulettesView cls={cls} idx={idx} embedded /> : <div className="p-4 text-sm text-slate-400 text-center">{T('اختر فصلًا لتظهر قوائم الطلاب والفرق', 'Pick a class')}</div>}
        </Card>
        <div className="rounded-2xl bg-brand-50 text-brand-900 text-sm px-3 py-2 text-center"><Ico n="m_wheel" /> {T('إعدادات العجلة (الأرضية، الستائر، الشارة، الألوان) أصبحت داخل العجلة نفسها: زر الإعدادات', 'Wheel options (floor, curtains, badge, colors) now live inside the wheel: settings button')}</div>
        <button onClick={() => setTab('data')} className="w-full rounded-2xl sc-settings-panel flex items-center gap-3 px-3 py-3 text-start">
          <span className="w-10 h-10 rounded-xl grid place-items-center text-2xl text-white" style={{ background: 'linear-gradient(160deg,#f59e0b,#f59e0bbb)', boxShadow: 'inset 0 2px 0 rgba(255,255,255,.45), 0 3px 6px rgba(0,0,0,.2)' }}><Ico n="db" /></span>
          <span className="flex-1 font-extrabold text-slate-800">{T('البيانات والنسخ الاحتياطي', 'Data & backup')}</span><span className="text-xl text-slate-400"><Ico n="chevron" /></span>
        </button>
      </div>
    </div>
  )
}
