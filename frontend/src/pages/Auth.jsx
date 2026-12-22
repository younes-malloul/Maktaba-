import { useEffect, useState } from 'react'
import { API, saveSession } from '../lib/data.js'
import { IconGoogle, IconMail, IconLock, IconEye, IconBookOpen, Ornament } from '../components/Icons.jsx'

// صفحتا تسجيل الدخول وإنشاء الحساب.
// تتصلان بالواجهة الخلفية (POST /api/auth/login و POST /api/auth/register)،
// وعند تعطل الخادم تظهر رسالة عربية واضحة، ولا يوجد أي دخول دون الخادم.
// زر جوجل: إن لم تكن بيانات جوجل مفعّلة في الخادم، تظهر رسالة عامة
// "تسجيل الدخول بجوجل غير مفعّل بعد" دون أي تفصيل تقني.
export default function Auth({ mode, onNavigate, onSuccess }) {
  const isRegister = mode === 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [error, setError] = useState('')
  const [googleNote, setGoogleNote] = useState('')
  const [googleEnabled, setGoogleEnabled] = useState(true)
  const [busy, setBusy] = useState(false)
  const [forgotSent, setForgotSent] = useState(false)

  // زر جوجل يبقى معطّلاً مع رسالة عامة ما لم يؤكد الخادم أن بيانات
  // جوجل مفعّلة (GET /api/auth/google/status). إن تعذّر الوصول إلى
  // الخادم، يبقى الزر مفعّلاً، وستظهر الرسالة العامة نفسها عند النقر.
  useEffect(() => {
    let cancelled = false
    fetch(API + '/api/auth/google/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && data.enabled === false) {
          setGoogleEnabled(false)
          setGoogleNote('تسجيل الدخول بجوجل غير مفعّل بعد.')
        }
      })
      .catch(() => {
        // لا شيء — يبقى الزر مفعّلاً ويعتمد على handleGoogle
      })
    return () => {
      cancelled = true
    }
  }, [])

  // إن عاد المستخدم من ردّ جوجل بخطأ، تظهر الرسالة العامة نفسها هنا.
  useEffect(() => {
    try {
      if (sessionStorage.getItem('zmiralda_google_error')) {
        sessionStorage.removeItem('zmiralda_google_error')
        setGoogleNote('تسجيل الدخول بجوجل غير مفعّل بعد.')
      }
    } catch {
      // لا شيء
    }
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.includes('@')) {
      setError('أدخل بريداً إلكترونياً صحيحاً.')
      return
    }
    if (password.length < 8) {
      setError('كلمة المرور قصيرة — 8 أحرف على الأقل.')
      return
    }
    if (isRegister && name.trim().length < 2) {
      setError('أدخل اسمك الكامل.')
      return
    }
    setBusy(true)
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login'
      const body = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { identifier: email.trim(), password }
      const res = await fetch(API + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!res.ok) {
        let msg = 'تعذّر تسجيل الدخول — تحقق من بياناتك وحاول مجدداً.'
        try {
          const data = await res.json()
          if (data.message) msg = data.message
        } catch {
          // لا شيء
        }
        throw new Error(msg)
      }
      const data = await res.json()
      const token = data.token || data.accessToken || ''
      if (!token) throw new Error('الخادم لم يرسل رمز الجلسة. حاول مجدداً لاحقاً.')
      saveSession(token, data.user || { name: name.trim() || email.trim(), email: email.trim() }, remember)
      onSuccess()
    } catch (err) {
      const isNetwork =
        err instanceof TypeError || (err.message || '').includes('Failed to fetch')
      setError(
        isNetwork
          ? 'تعذّر الاتصال بالخادم. تأكد أن الواجهة الخلفية تعمل، ثم حاول مجدداً.'
          : err.message
      )
    } finally {
      setBusy(false)
    }
  }

  const handleGoogle = async () => {
    setGoogleNote('')
    try {
      const res = await fetch(API + '/api/auth/google/start')
      const data = await res.json().catch(() => null)
      if (res.ok && data && data.authUrl) {
        window.location.href = data.authUrl
        return
      }
    } catch {
      // الخادم لا يرد أو لا يدعم التحقق — نعرض الرسالة العامة نفسها
    }
    setGoogleNote('تسجيل الدخول بجوجل غير مفعّل بعد.')
  }

  const forgotPassword = () => {
    // استعادة كلمة المرور عبر البريد غير مفعّلة بعد (البريد مؤجل).
    setForgotSent(true)
  }

  return (
    <div className="wood-shelf min-h-[calc(100vh-200px)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="paper-bg rounded-3xl shadow-2xl border border-beige-200 p-8">
          <div className="text-center mb-6">
            <img
              src="/zmiralda-logo.webp"
              alt="شعار Zmiralda — كتاب مفتوح"
              className="mx-auto h-36 w-36 object-cover rounded-2xl shadow-md"
            />
            <h1 className="font-display text-3xl font-bold mt-4">
              {isRegister ? 'أهلاً بك في Zmiralda' : 'مرحباً بعودتك إلى Zmiralda'}
            </h1>
            <Ornament className="my-3" />
            <p className="text-sm text-stone-500">
              {isRegister
                ? 'أنشئ حسابك لحفظ الكتب ومشاركة ملخصاتك.'
                : 'سجّل دخولك لمتابعة رحلتك في القراءة.'}
            </p>
          </div>

          {/* تبويبا الدخول / إنشاء الحساب */}
          <div className="grid grid-cols-2 rounded-full bg-beige-100 p-1 mb-6 text-sm font-bold">
            <button
              onClick={() => onNavigate('login')}
              className={
                'rounded-full py-2.5 ' +
                (!isRegister ? 'bg-white shadow text-wood-900' : 'text-stone-500')
              }
            >
              تسجيل الدخول
            </button>
            <button
              onClick={() => onNavigate('register')}
              className={
                'rounded-full py-2.5 ' +
                (isRegister ? 'bg-white shadow text-wood-900' : 'text-stone-500')
              }
            >
              إنشاء حساب
            </button>
          </div>

          <form onSubmit={submit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-sm font-bold mb-1" htmlFor="auth-name">
                  الاسم الكامل
                </label>
                <input
                  id="auth-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: يونس العلوي"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brass-500"
                />
              </div>
            )}
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="auth-email">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <span className="absolute top-1/2 -translate-y-1/2 start-3 text-stone-400">
                  <IconMail className="h-5 w-5" />
                </span>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  dir="ltr"
                  className="w-full rounded-lg border border-stone-300 bg-white ps-10 pe-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brass-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="auth-password">
                كلمة المرور
              </label>
              <div className="relative">
                <span className="absolute top-1/2 -translate-y-1/2 start-3 text-stone-400">
                  <IconLock className="h-5 w-5" />
                </span>
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
                  className="w-full rounded-lg border border-stone-300 bg-white ps-10 pe-10 py-2.5 focus:outline-none focus:ring-2 focus:ring-brass-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute top-1/2 -translate-y-1/2 end-3 text-stone-400 hover:text-wood-700"
                  aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  <IconEye className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-amber-700"
                />
                تذكرني
              </label>
              {!isRegister && (
                <button type="button" onClick={forgotPassword} className="text-wood-700 font-bold">
                  نسيت كلمة المرور؟
                </button>
              )}
            </div>

            {forgotSent && (
              <p className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-4 py-3 text-sm">
                استعادة كلمة المرور عبر البريد غير مفعّلة بعد. تواصل مع إدارة المكتبة إن احتجت
                مساعدة.
              </p>
            )}

            {error && (
              <p className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-3 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {busy ? 'جارٍ المعالجة...' : isRegister ? 'إنشاء الحساب' : 'تسجيل الدخول'}
              <IconBookOpen className="h-5 w-5" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs text-stone-400">
            <span className="flex-1 h-px bg-stone-200" />
            أو تابع مع جوجل
            <span className="flex-1 h-px bg-stone-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={!googleEnabled}
            className="w-full border border-stone-300 bg-white rounded-lg px-5 py-3 font-bold flex items-center justify-center gap-2 hover:bg-stone-50 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white"
          >
            <IconGoogle className="h-5 w-5" />
            المتابعة مع جوجل
          </button>
          {googleNote && (
            <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-sm mt-3 text-center">
              {googleNote}
            </p>
          )}

          <p className="text-center text-sm text-stone-500 mt-5">
            {isRegister ? (
              <>
                لديك حساب؟{' '}
                <button onClick={() => onNavigate('login')} className="text-wood-700 font-bold">
                  سجّل دخولك
                </button>
              </>
            ) : (
              <>
                ليس لديك حساب؟{' '}
                <button onClick={() => onNavigate('register')} className="text-wood-700 font-bold">
                  أنشئ حساباً مجاناً
                </button>
              </>
            )}
          </p>
          <p className="text-center text-xs text-stone-400 mt-3">
            القراءة مجانية ولا تتطلب حساباً. الحساب مطلوب فقط لحفظ الكتب ومشاركة الملخصات.
          </p>
        </div>
        <p className="text-center text-xs text-beige-200/70 mt-4">
          © 2025 Zmiralda — مكتبتك، أينما كنت.
        </p>
      </div>
    </div>
  )
}
