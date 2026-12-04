import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Btn, inputCls } from '../components/ui'

export default function Auth() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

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
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.href.split('#')[0] })
        if (error) throw error
        setMsg({ ok: true, text: 'أرسلنا رابط استعادة كلمة المرور إلى بريدك.' })
      }
    } catch (err) {
      const m = err.message || ''
      setMsg({ ok: false, text: m.includes('Invalid login') ? 'البريد أو كلمة المرور غير صحيحة' : m.includes('already registered') ? 'هذا البريد مسجّل مسبقًا' : m.includes('Password should') ? 'كلمة المرور يجب ألا تقل عن 6 أحرف' : m.includes('Email not confirmed') ? 'لم يتم تفعيل البريد بعد، افتح رسالة التفعيل' : m })
    } finally { setBusy(false) }
  }

  return (
    <div className="min-h-full grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-brand-700 via-brand-600 to-teal-500 text-white relative overflow-hidden">
        <div className="text-2xl font-bold">🏫 الفصل الذكي</div>
        <div>
          <h1 className="text-4xl font-bold leading-snug mb-4">غرفة تحكّم تفاعلية لفصلك الدراسي</h1>
          <p className="text-brand-50/90 text-lg leading-relaxed">شاهد طلابك أمامك على مقاعدهم، تابع مهامهم ومؤشراتهم ودرجاتهم لحظة بلحظة، وتدخّل في الوقت المناسب.</p>
          <div className="grid grid-cols-3 gap-3 mt-10 max-w-md">
            {['🪑 مقاعد تفاعلية', '🚦 مؤشرات ذكية', '📋 لوحة مهام', '📊 تقارير', '👥 مجموعات', '⚡ مزامنة فورية'].map((t) => (
              <div key={t} className="bg-white/10 rounded-xl px-3 py-2 text-sm backdrop-blur">{t}</div>
            ))}
          </div>
        </div>
        <div className="text-sm text-brand-100/70">Smart Classroom Management</div>
        <div className="absolute -left-20 -bottom-20 w-80 h-80 rounded-full bg-white/10" />
      </div>
      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="lg:hidden text-center text-3xl mb-2">🏫</div>
          <h2 className="text-2xl font-bold text-slate-800 mb-1">{mode === 'login' ? 'تسجيل دخول المعلم' : mode === 'signup' ? 'إنشاء حساب معلم' : 'استعادة كلمة المرور'}</h2>
          <p className="text-slate-500 text-sm mb-6">بيانات طلابك محمية ولا يطّلع عليها غيرك.</p>
          {mode === 'signup' && (
            <input className={inputCls + ' mb-3'} placeholder="اسم المعلم" value={name} onChange={(e) => setName(e.target.value)} required />
          )}
          <input className={inputCls + ' mb-3'} type="email" dir="ltr" placeholder="البريد الإلكتروني" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          {mode !== 'reset' && (
            <input className={inputCls + ' mb-3'} type="password" dir="ltr" placeholder="كلمة المرور" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          )}
          {msg && <div className={`text-sm rounded-lg px-3 py-2 mb-3 ${msg.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</div>}
          <Btn variant="primary" size="lg" className="w-full" disabled={busy} type="submit" onClick={undefined}>
            {busy ? '...' : mode === 'login' ? 'دخول' : mode === 'signup' ? 'إنشاء الحساب' : 'إرسال الرابط'}
          </Btn>
          <div className="flex justify-between text-sm mt-4 text-brand-700">
            {mode !== 'login' ? <button type="button" onClick={() => setMode('login')}>لدي حساب</button> : <button type="button" onClick={() => setMode('signup')}>إنشاء حساب جديد</button>}
            {mode === 'login' && <button type="button" onClick={() => setMode('reset')}>نسيت كلمة المرور؟</button>}
          </div>
        </form>
      </div>
    </div>
  )
}
