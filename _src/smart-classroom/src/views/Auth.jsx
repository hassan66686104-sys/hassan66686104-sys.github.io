import { useState, useEffect } from 'react'
import { startDemo } from '../lib/store'
import { createSampleClass } from '../lib/sample'
import { supabase } from '../lib/supabase'
import { Btn, inputCls } from '../components/ui'
import Logo from '../components/Logo'
import GoogleButton from '../components/GoogleButton'

export default function Auth() {
  const [pwaEv, setPwaEv] = useState(() => (typeof window !== 'undefined' ? window.__pwaEv : null) || null)
  useEffect(() => { const h = (e) => { e.preventDefault(); window.__pwaEv = e; setPwaEv(e) }; window.addEventListener('beforeinstallprompt', h); return () => window.removeEventListener('beforeinstallprompt', h) }, [])
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const changeMode = (next) => { setMode(next); setShowPassword(false); setMsg(null) }
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  // coming back from Google: show the real error if there is one, and never leave the buttons disabled
  // (Safari restores this page from its back-forward cache with busy=true, which made the second tap do nothing)
  useEffect(() => {
    const q = new URLSearchParams((location.hash || '').replace(/^#/, '') + '&' + (location.search || '').replace(/^\?/, ''))
    const err = q.get('error_description') || q.get('error')
    if (err) {
      setMsg({ ok: false, text: q.get('error_code') === 'otp_expired' ? 'رابط الاستعادة منتهي أو استُخدم من قبل. اطلب رابطًا جديدًا من «نسيت كلمة المرور؟».' : 'تعذّر فتح رابط الدخول. جرّب تسجيل الدخول أو اطلب رابط استعادة جديدًا.' })
      try { history.replaceState(null, '', location.pathname) } catch { /* ignore */ }
    }
    const show = () => setBusy(false)
    window.addEventListener('pageshow', show)
    return () => window.removeEventListener('pageshow', show)
  }, [])

  async function oauth(provider) {
    setBusy(true); setMsg(null)
    // clean return address: no query string, no hash, so it always matches the allowed list
    const redirectTo = location.origin + location.pathname
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo, queryParams: { prompt: 'select_account' } } })
    if (error) { setMsg({ ok: false, text: error.message }); setBusy(false) }
    else setTimeout(() => setBusy(false), 8000)
  }

  function tryDemo() { startDemo(); createSampleClass() }

  async function submit(e) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name, app: 'smart-classroom' }, emailRedirectTo: location.href.split('#')[0] },
        })
        if (error) throw error
        if (!data.session) setMsg({ ok: true, text: 'تم إنشاء الحساب. افتح رسالة التفعيل المرسلة إلى بريدك ثم سجّل الدخول.' })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: location.origin + location.pathname })
        if (error) throw error
        setMsg({ ok: true, text: 'إذا كان البريد مرتبطًا بحساب، ستصلك رسالة الاستعادة. تحقق من البريد الوارد والرسائل غير المرغوب فيها.' })
      }
    } catch (err) {
      const m = err.message || ''
      setMsg({ ok: false, text: m.includes('Invalid login') ? 'البريد أو كلمة المرور غير صحيحة' : m.includes('already registered') ? 'هذا البريد مسجّل مسبقًا' : m.includes('Password should') ? 'كلمة المرور يجب ألا تقل عن 6 أحرف' : m.includes('Email not confirmed') ? 'لم يتم تفعيل البريد بعد، افتح رسالة التفعيل' : m })
    } finally { setBusy(false) }
  }

  return (
    <div className="auth-blue grid lg:grid-cols-2" style={{ minHeight: '100dvh' }}>
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 text-white relative overflow-hidden">
        <div className="flex items-center gap-3 text-2xl font-bold"><Logo size={44} />الفصل الذكي</div>
        <div>
          <h1 className="text-4xl font-bold leading-snug mb-4">غرفة تحكّم تفاعلية لفصلك الدراسي</h1>
          <p className="text-brand-50/90 text-lg leading-relaxed">شاهد طلابك أمامك على مقاعدهم، تابع مهامهم ومؤشراتهم ودرجاتهم لحظة بلحظة، وتدخّل في الوقت المناسب.</p>
          <div className="grid grid-cols-3 gap-3 mt-10 max-w-md">
            {['🪑 مقاعد تفاعلية', '🚦 مؤشرات ذكية', '📋 يومك في الفصل', '📊 تقارير', '👥 مجموعات', '⚡ مزامنة فورية'].map((t) => (
              <div key={t} className="bg-white/10 rounded-xl px-3 py-2 text-sm backdrop-blur">{t}</div>
            ))}
          </div>
        </div>
        <div className="text-sm text-brand-100/70">Smart Classroom Management</div>
        <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-white/10" />
      </div>
      <div className="flex items-center justify-center p-4 bg-slate-100 min-h-screen lg:min-h-0">
        <form onSubmit={submit} className="w-full max-w-sm bg-white rounded-3xl shadow-xl p-6">
          <div className="lg:hidden flex justify-center mb-3"><Logo size={72} /></div>
          <h2 className="text-2xl font-bold text-slate-800 mb-1">{mode === 'login' ? 'تسجيل دخول المعلم' : mode === 'signup' ? 'إنشاء حساب معلم' : 'استعادة كلمة المرور'}</h2>
          <p className="text-sm mb-6 text-[#334155]">بيانات طلابك محمية ولا يطّلع عليها غيرك.</p>
          {mode === 'signup' && <label htmlFor="sc-name" className="block text-sm font-bold text-slate-700 mb-1">اسم المعلم</label>}
          {mode === 'signup' && <input id="sc-name" aria-label="اسم المعلم" className={inputCls + ' mb-3'} placeholder="اسم المعلم" value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" />}
          <label htmlFor="sc-email" className="block text-sm font-bold text-slate-700 mb-1">البريد الإلكتروني</label>
          <input id="sc-email" aria-label="البريد الإلكتروني" className={inputCls + ' mb-3'} type="email" dir="ltr" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          {mode !== 'reset' && <>
            <label htmlFor="sc-password" className="block text-sm font-bold text-slate-700 mb-1">كلمة المرور</label>
            <input id="sc-password" aria-label="كلمة المرور" className={inputCls} type={showPassword ? 'text' : 'password'} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            <button type="button" className="min-h-[44px] text-sm font-bold text-[#0b4767] underline mb-2" onClick={() => setShowPassword(!showPassword)} aria-pressed={showPassword} aria-controls="sc-password">{showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}</button>
          </>}
          {msg && <div role={msg.ok ? 'status' : 'alert'} className={`text-sm rounded-lg px-3 py-2 mb-3 ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</div>}
          <Btn variant="primary" size="lg" className="w-full min-h-[44px]" disabled={busy} type="submit">
            {busy ? '...' : mode === 'login' ? 'دخول' : mode === 'signup' ? 'إنشاء الحساب' : 'إرسال الرابط'}
          </Btn>
          {mode !== 'reset' && (<>
            <div className="flex items-center gap-3 my-4 text-xs text-[#475569]"><div className="flex-1 h-px bg-slate-200" />أو<div className="flex-1 h-px bg-slate-200" /></div>
            <GoogleButton onBusy={setBusy} onError={(t) => setMsg({ ok: false, text: 'تعذّر الدخول عبر Google: ' + t })} />
            <button type="button" disabled={busy} onClick={() => oauth('google')} className="hidden w-full mb-3 flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white py-3 font-bold text-slate-700 shadow-sm active:scale-[.98]" style={{ minHeight: 48 }}>
              <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.100 0 24s.9 7.600 2.600 10.800l7.900-6.100z"/><path fill="#34A853" d="M24 48c6.5 0 11.900-2.100 15.900-5.800l-7.500-5.800c-2.100 1.400-4.800 2.300-8.400 2.300-6.300 0-11.600-4.100-13.500-9.800l-7.900 6.100C6.500 42.600 14.600 48 24 48z"/></svg>
              المتابعة بحساب Google
            </button>
            <button type="button" className="block mx-auto mb-3 min-h-[44px] text-sm text-[#475569] underline" style={{ cursor: 'pointer' }} onClick={() => oauth('google')}>لم يعمل الزر؟ جرّب الدخول بطريقة أخرى</button>
          </>)}
          <button type="button" onClick={tryDemo} className="w-full mt-4 rounded-xl border-2 border-dashed border-brand-600 text-brand-700 bg-brand-50 py-3 font-bold pressable" style={{ cursor: 'pointer' }}>جرّب فصلاً تجريبياً بدون حساب</button>
          <p className="text-xs text-[#475569] text-center mt-1.5">بيانات وهمية فقط، ولا يُحفظ أي شيء.</p>
          <div className="flex justify-between text-sm mt-4 text-brand-700">
            {mode !== 'login' ? <button type="button" className="min-h-[44px]" onClick={() => changeMode('login')}>لدي حساب</button> : <button type="button" className="min-h-[44px]" onClick={() => changeMode('signup')}>إنشاء حساب جديد</button>}
            {mode === 'login' && <button type="button" className="min-h-[44px]" onClick={() => changeMode('reset')}>نسيت كلمة المرور؟</button>}
          </div>
          <div className="mt-5 pt-4 border-t border-slate-100 text-center">
            <div className="text-[11px] font-bold text-[#475569] mb-2">حمّل التطبيق</div>
            <div className="flex items-center justify-center gap-2 text-xs">
              <a href="https://github.com/hassan66686104-sys/smartclassroom-online/releases/download/android-v1.0.0/smartclassroom-android.apk" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 text-white font-bold px-3 py-2 pressable" style={{ textDecoration: 'none' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                أندرويد
              </a>
              {pwaEv ? <button type="button" onClick={async () => { try { pwaEv.prompt(); await pwaEv.userChoice } catch {} setPwaEv(null) }} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 text-white font-bold px-3 py-2 pressable" style={{ cursor: 'pointer' }}>تثبيت على الكمبيوتر</button> : <span className="text-[#475569]">الكمبيوتر: من قائمة المتصفح ⋮ اختر «تثبيت التطبيق»</span>}
            </div>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">أندرويد: تحميل مباشر خارج متجر Google Play، وقد يظهر تحذير عند التثبيت. على iPhone أو iPad، افتح الموقع في Safari واختر «مشاركة» ثم «إضافة إلى الشاشة الرئيسية».</p>
          <nav aria-label="روابط إضافية" className="mt-3 border-t border-slate-100 flex flex-wrap justify-center gap-x-4 text-sm font-bold text-[#0b4767]">
            <a className="inline-flex min-h-[44px] items-center" href="./about.html">عن الفصل الذكي</a>
            <a className="inline-flex min-h-[44px] items-center" href="./help.html">الأسئلة الشائعة والمساعدة</a>
            <a className="inline-flex min-h-[44px] items-center" href="./privacy.html">سياسة الخصوصية</a>
          </nav>
        </form>
      </div>
    </div>
  )
}
