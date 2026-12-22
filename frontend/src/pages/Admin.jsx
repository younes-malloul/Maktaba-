import { useEffect, useState } from 'react'
import { API, authHeaders, getToken, getUser, isLoggedIn, getPendingSummaries, removePendingSummary, CATEGORIES } from '../lib/data.js'
import { SUPPORT_LINKS } from '../supportLinks.js'
import {
  IconGrid,
  IconBookOpen,
  IconPlus,
  IconLayers,
  IconPen,
  IconClock,
  IconLink,
  IconSettings,
  IconWarning,
  IconLock,
  IconEdit,
  IconTrash,
  IconCheck,
  IconClose,
  IconArrowBack,
  LogoMark,
} from '../components/Icons.jsx'

// منطقة الإدارة.
// الدخول يتم فقط عبر الواجهة الخلفية (POST /api/auth/login)؛
// لا يوجد أي تجاوز في الواجهة الأمامية، ولا كلمة مرور مكتوبة في الكود.
// تنبيه: بيانات الدخول المؤقتة هي اسم المستخدم "admin" وكلمة المرور "admin" —
// غيّرها فوراً من صفحة الإعدادات.
const ADMIN_SECTIONS = [
  ['dashboard', 'لوحة التحكم', IconGrid],
  ['books', 'الكتب', IconBookOpen],
  ['add', 'إضافة كتاب', IconPlus],
  ['summaries', 'مراجعة الملخصات', IconLayers],
  ['links', 'روابط الدعم', IconLink],
  ['settings', 'الإعدادات', IconSettings],
]

export default function Admin({ books, onBooksChange, onNavigate }) {
  const [section, setSection] = useState('dashboard')
  const [editingBook, setEditingBook] = useState(null)
  // حالة الدخول كحالة React: فحص localStorage مباشرة أثناء الرسم
  // لا يعيد الرسم بعد نجاح الدخول، لأن onSuccess كان يضبط القسم
  // على 'dashboard' وهي قيمته الحالية أصلاً، فيبقى نموذج الدخول
  // ظاهراً حتى إعادة تحميل الصفحة.
  const [authed, setAuthed] = useState(() => isLoggedIn())

  if (!authed) {
    return <AdminLogin onSuccess={() => { setAuthed(true); setSection('dashboard') }} onBack={() => onNavigate('home')} />
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* لافتة تحذير بيانات الدخول الافتراضية */}
      <div className="bg-red-50 border-2 border-red-300 text-red-900 rounded-xl px-4 py-3 mb-6 flex items-start gap-2">
        <IconWarning className="h-5 w-5 shrink-0 mt-0.5" />
        <span>
        <strong>تنبيه أمني:</strong> ما زالت بيانات الدخول المؤقتة الافتراضية مستخدمة (اسم
        المستخدم «admin» وكلمة المرور «admin»). غيّر كلمة المرور فوراً من صفحة الإعدادات، ولا تشارك
        هذه البيانات مع أحد.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] items-start">
        {/* الشريط الجانبي الخشبي الداكن */}
        <aside className="wood-bg text-beige-100 rounded-2xl p-4 lg:sticky lg:top-20 border border-brass-500/30">
          <div className="flex items-center gap-2 px-2 py-2">
            <LogoMark className="h-10 w-10" />
            <div>
              <p className="font-display font-bold text-lg leading-none">Zmiralda</p>
              <p className="text-xs text-brass-400 mt-1">لوحة الإدارة</p>
            </div>
          </div>
          <p className="text-xs text-beige-200/70 px-2 pb-3">
            مرحباً، {getUser()?.name || getUser()?.email || 'مدير'}
          </p>
          <nav className="flex flex-col gap-1">
            {ADMIN_SECTIONS.map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => {
                  setSection(key)
                  setEditingBook(null)
                }}
                className={
                  'text-right rounded-lg px-3 py-2.5 text-sm font-bold transition flex items-center gap-2 ' +
                  (section === key ? 'bg-brass-500 text-wood-950' : 'hover:bg-wood-700')
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>
          <button
            onClick={() => onNavigate('home')}
            className="mt-4 w-full rounded-lg border border-brass-500 text-brass-400 px-3 py-2 text-sm font-bold flex items-center justify-center gap-2"
          >
            <IconArrowBack className="h-4 w-4" />
            العودة إلى الموقع
          </button>
        </aside>

        <div className="min-w-0">
          {section === 'dashboard' && (
            <Dashboard books={books} onEdit={(b) => { setEditingBook(b); setSection('add') }} onGo={setSection} />
          )}
          {section === 'books' && (
            <BooksTable books={books} onEdit={(b) => { setEditingBook(b); setSection('add') }} onBooksChange={onBooksChange} />
          )}
          {section === 'add' && (
            <BookForm
              initial={editingBook}
              books={books}
              onBooksChange={onBooksChange}
              onDone={() => {
                setEditingBook(null)
                setSection('books')
              }}
            />
          )}
          {section === 'summaries' && <SummariesReview books={books} />}
          {section === 'links' && <SupportLinksAdmin />}
          {section === 'settings' && <Settings />}
        </div>
      </div>
    </div>
  )
}

function AdminLogin({ onSuccess, onBack }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const res = await fetch(API + '/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: email.trim(), password }),
      })
      if (!res.ok) {
        let msg = 'بيانات الدخول غير صحيحة.'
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
      if (!token) throw new Error('الخادم لم يرسل رمز الجلسة.')
      try {
        localStorage.setItem('zmiralda_token', token)
        localStorage.setItem('zmiralda_user', JSON.stringify(data.user || { name: 'مدير', email: email.trim() }))
      } catch {
        // لا شيء
      }
      onSuccess()
    } catch (err) {
      const isNetwork = err instanceof TypeError || (err.message || '').includes('Failed to fetch')
      setError(
        isNetwork
          ? 'تعذّر الاتصال بالخادم. لا يمكن تسجيل الدخول دون الواجهة الخلفية.'
          : err.message
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <div className="bg-white rounded-2xl shadow-sm border border-beige-200 p-8">
        <div className="text-center mb-4">
          <img src="/zmiralda-logo.webp" alt="شعار Zmiralda" className="mx-auto h-20 w-20 object-cover rounded-xl shadow" />
        </div>
        <h1 className="font-display text-2xl font-bold text-center mb-1 flex items-center justify-center gap-2">
          <IconLock className="h-6 w-6 text-brass-600" />
          دخول الإدارة
        </h1>
        <p className="text-sm text-stone-500 text-center mb-6">
          هذه المنطقة للمدير فقط. يُتحقق من بيانات الدخول عبر الخادم.
        </p>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="admin-email">
              البريد الإلكتروني أو اسم المستخدم
            </label>
            <input
              id="admin-email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin"
              dir="ltr"
              className="w-full rounded-lg border border-stone-300 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brass-500"
            />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="admin-password">
              كلمة المرور
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              dir="ltr"
              className="w-full rounded-lg border border-stone-300 px-3 py-2.5 focus:outline-none focus:ring-2 focus:ring-brass-500"
            />
          </div>
          {error && (
            <p className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">{error}</p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-3 disabled:opacity-50"
          >
            {busy ? 'جارٍ التحقق...' : 'دخول لوحة الإدارة'}
          </button>
        </form>
        <button onClick={onBack} className="mx-auto mt-4 text-sm text-wood-700 font-bold flex items-center gap-1">
          <IconArrowBack className="h-4 w-4" />
          العودة إلى الموقع
        </button>
      </div>
    </div>
  )
}

function Dashboard({ books, onEdit, onGo }) {
  const full = books.filter((b) => b.publicDomain).length
  const summaries = books.filter((b) => !b.publicDomain).length
  // العدد الحقيقي للملخصات بانتظار المراجعة يأتي من الخادم
  // (GET /api/admin/summaries?status=PENDING)، لا من مسودات محلية
  // محفوظة على هذا الجهاز فقط. عند تعطل الخادم نعود إلى المسودات.
  const [pending, setPending] = useState(getPendingSummaries().length)
  useEffect(() => {
    let cancelled = false
    fetch(API + '/api/admin/summaries?status=PENDING', { headers: authHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error('خادم')
        return r.json()
      })
      .then((data) => {
        if (!cancelled && Array.isArray(data)) setPending(data.length)
      })
      .catch(() => {
        // يبقى عدد المسودات المحلية
      })
    return () => {
      cancelled = true
    }
  }, [])
  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-5">لوحة التحكم</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {[
          [IconBookOpen, 'كل الكتب', books.length],
          [IconBookOpen, 'قراءة كاملة', full],
          [IconPen, 'ملخصات فقط', summaries],
          [IconClock, 'ملخصات قيد المراجعة', pending],
        ].map(([Icon, label, value]) => (
          <div key={label} className="paper-bg rounded-xl border border-beige-200 shadow-sm p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-wood-900 text-brass-400 mb-2">
              <Icon className="h-5 w-5" />
            </span>
            <p className="text-3xl font-bold">{value}</p>
            <p className="text-sm text-stone-500">{label}</p>
          </div>
        ))}
      </div>

      <h2 className="font-bold text-lg mb-3">جدول الكتب</h2>
      <div className="paper-bg rounded-xl border border-beige-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="bg-beige-100 text-right">
              <th className="px-4 py-3">الكتاب</th>
              <th className="px-4 py-3">المؤلف</th>
              <th className="px-4 py-3">التصنيف</th>
              <th className="px-4 py-3">النوع</th>
              <th className="px-4 py-3">إجراء</th>
            </tr>
          </thead>
          <tbody>
            {books.map((b) => (
              <tr key={b.id} className="border-t border-beige-200">
                <td className="px-4 py-3 font-bold">{b.title}</td>
                <td className="px-4 py-3">{b.author}</td>
                <td className="px-4 py-3">{b.category || '—'}</td>
                <td className="px-4 py-3">
                  <span
                    className={
                      'rounded-full px-2 py-1 text-xs font-bold ' +
                      (b.publicDomain ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800')
                    }
                  >
                    {b.publicDomain ? 'قراءة كاملة' : 'ملخص فقط'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button onClick={() => onEdit(b)} className="text-wood-700 font-bold flex items-center gap-1">
                    <IconEdit className="h-4 w-4" />
                    تعديل
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-3 mt-5">
        <button
          onClick={() => onGo('add')}
          className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-2.5 flex items-center gap-2"
        >
          <IconPlus className="h-5 w-5" />
          إضافة كتاب جديد
        </button>
        <button
          onClick={() => onGo('summaries')}
          className="border-2 border-wood-500 text-wood-700 font-bold rounded-lg px-5 py-2.5"
        >
          مراجعة الملخصات ({pending})
        </button>
      </div>
    </div>
  )
}

function BooksTable({ books, onEdit, onBooksChange }) {
  const [note, setNote] = useState('')
  const removeBook = async (book) => {
    if (!window.confirm('هل أنت متأكد من حذف «' + book.title + '»؟')) return
    try {
      const res = await fetch(API + '/api/books/' + book.id, {
        method: 'DELETE',
        headers: authHeaders(),
      })
      if (!res.ok) throw new Error('خادم')
    } catch {
      setNote('تعذّر الاتصال بالخادم — حُذف الكتاب محلياً فقط في هذه الجلسة.')
    }
    onBooksChange(books.filter((b) => b.id !== book.id))
  }
  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-5">الكتب ({books.length})</h1>
      {note && (
        <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-sm mb-4">{note}</p>
      )}
      <div className="paper-bg rounded-xl border border-beige-200 shadow-sm overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="bg-beige-100 text-right">
              <th className="px-4 py-3">الكتاب</th>
              <th className="px-4 py-3">المؤلف</th>
              <th className="px-4 py-3">السنة</th>
              <th className="px-4 py-3">النوع</th>
              <th className="px-4 py-3">إجراءات</th>
            </tr>
          </thead>
          <tbody>
            {books.map((b) => (
              <tr key={b.id} className="border-t border-beige-200">
                <td className="px-4 py-3 font-bold">{b.title}</td>
                <td className="px-4 py-3">{b.author}</td>
                <td className="px-4 py-3">{b.year || '—'}</td>
                <td className="px-4 py-3">{b.publicDomain ? 'قراءة كاملة' : 'ملخص فقط'}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex gap-3">
                    <button onClick={() => onEdit(b)} className="text-wood-700 font-bold flex items-center gap-1">
                      <IconEdit className="h-4 w-4" />
                      تعديل
                    </button>
                    <button onClick={() => removeBook(b)} className="text-red-700 font-bold flex items-center gap-1">
                      <IconTrash className="h-4 w-4" />
                      حذف
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function BookForm({ initial, books, onBooksChange, onDone }) {
  const [title, setTitle] = useState(initial?.title || '')
  const [author, setAuthor] = useState(initial?.author || '')
  const [year, setYear] = useState(initial?.year ? String(initial.year) : '')
  const [category, setCategory] = useState(initial?.category || 'رواية')
  const [summary, setSummary] = useState(initial?.summary || '')
  const [publicDomain, setPublicDomain] = useState(initial ? Boolean(initial.publicDomain) : true)
  const [fullText, setFullText] = useState(initial?.fullText || '')
  const [pdfFile, setPdfFile] = useState(null)
  const [pdfName, setPdfName] = useState('')
  const [buyLink, setBuyLink] = useState(initial?.buyLink || '')
  const [affiliateTag, setAffiliateTag] = useState('')
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setNote('')
    if (title.trim().length < 2) {
      setError('أدخل عنوان الكتاب.')
      return
    }
    if (author.trim().length < 2) {
      setError('أدخل اسم المؤلف.')
      return
    }
    if (summary.trim().length < 10) {
      setError('أدخل ملخصاً قصيراً (10 أحرف على الأقل).')
      return
    }
    if (!publicDomain && buyLink && !buyLink.startsWith('http')) {
      setError('رابط الشراء يجب أن يبدأ بـ http.')
      return
    }
    if (year) {
      const y = Number(year)
      if (y < 1000 || y > 2100) {
        setError('سنة النشر يجب أن تكون بين 1000 و 2100.')
        return
      }
    }
    // وسام العمولة يُضاف فعلاً إلى رابط الشراء، وإلا كان الحقل وهماً.
    let finalBuyLink = !publicDomain && buyLink.trim() ? buyLink.trim() : null
    const tag = affiliateTag.trim()
    if (finalBuyLink && tag && !/[?&]tag=/.test(finalBuyLink)) {
      finalBuyLink += (finalBuyLink.includes('?') ? '&' : '?') + 'tag=' + encodeURIComponent(tag)
    }
    // الجسم يطابق BookRequest حرفياً: بلا id ولا rating ولا pdfUrl،
    // فالخادم يحدد المعرّف والتقييم ورابط الملف بنفسه.
    const book = {
      title: title.trim(),
      author: author.trim(),
      year: year ? Number(year) : null,
      category,
      summary: summary.trim(),
      publicDomain,
      fullText: publicDomain ? fullText.trim() : null,
      buyLink: finalBuyLink,
    }
    setBusy(true)
    let savedBook = null
    let savedOnline = false
    try {
      const url = initial ? API + '/api/books/' + initial.id : API + '/api/books'
      const res = await fetch(url, {
        method: initial ? 'PUT' : 'POST',
        headers: authHeaders(),
        body: JSON.stringify(book),
      })
      if (!res.ok) {
        // خطأ HTTP من الخادم (مثلاً تحقق فاشل أو 401): ليس عطل شبكة،
        // فلا نحفظ محلياً ولا نغادر الصفحة، بل نعرض رسالة عامة.
        if (res.status === 401 || res.status === 403) {
          throw new Error('انتهت الجلسة أو لا تملك صلاحية الإدارة — سجّل دخولك مجدداً.')
        }
        throw new Error('تعذّر حفظ الكتاب في الخادم — تحقق من البيانات وحاول مجدداً.')
      }
      const saved = await res.json().catch(() => null)
      savedBook = { ...book, ...(saved || {}), id: (saved && saved.id) || initial?.id || Date.now() }
      if (!savedBook.pdfUrl && initial?.pdfUrl) savedBook.pdfUrl = initial.pdfUrl
      savedOnline = true
      onBooksChange(
        initial ? books.map((b) => (b.id === initial.id ? savedBook : b)) : [...books, savedBook]
      )
      setNote('تم الحفظ في الخادم بنجاح.')
    } catch (err) {
      const isNetwork = err instanceof TypeError || (err.message || '').includes('Failed to fetch')
      if (!isNetwork) {
        setError(err.message || 'تعذّر حفظ الكتاب — حاول مجدداً.')
        setBusy(false)
        return
      }
      savedBook = { ...book, id: initial?.id || Date.now(), rating: initial?.rating || 0, pdfUrl: initial?.pdfUrl || null }
      onBooksChange(
        initial ? books.map((b) => (b.id === initial.id ? savedBook : b)) : [...books, savedBook]
      )
      setNote('تعذّر الاتصال بالخادم — حُفظ الكتاب محلياً فقط في هذه الجلسة، ولن يظهر بعد تحديث الصفحة.')
    }
    // رفع ملف PDF فعلاً إلى POST /api/books/{id}/pdf — كان الحقل
    // يحفظ اسم الملف فقط ويتجاهل الملف نفسه، فيضيع الرفع بصمت.
    if (pdfFile && publicDomain && savedBook && savedOnline) {
      if (pdfFile.size > 20 * 1024 * 1024) {
        setNote('تم حفظ الكتاب، لكن ملف PDF أكبر من 20 ميغابايت فلم يُرفع.')
      } else {
        try {
          const form = new FormData()
          form.append('file', pdfFile)
          // لا نرسل Content-Type مع FormData إطلاقاً: المتصفح يضبط
          // حدّ multipart بنفسه، ورأس JSON كان سيكسر الرفع.
          const upRes = await fetch(API + '/api/books/' + savedBook.id + '/pdf', {
            method: 'POST',
            headers: getToken() ? { Authorization: 'Bearer ' + getToken() } : {},
            body: form,
          })
          if (!upRes.ok) throw new Error('رفع')
          const upData = await upRes.json().catch(() => null)
          const pdfUrl = (upData && upData.pdfUrl) || '/api/books/' + savedBook.id + '/pdf'
          const withPdf = { ...savedBook, pdfUrl }
          onBooksChange((prev) =>
            prev.some((b) => b.id === savedBook.id)
              ? prev.map((b) => (b.id === savedBook.id ? withPdf : b))
              : [...prev, withPdf]
          )
          setNote('تم الحفظ في الخادم بنجاح، ورُفع ملف PDF.')
        } catch {
          setNote('تم حفظ الكتاب، لكن تعذّر رفع ملف PDF — حاول رفعه مجدداً من صفحة التعديل.')
        }
      }
    } else if (pdfFile && savedBook && !savedOnline) {
      setNote('تعذّر الاتصال بالخادم — حُفظ الكتاب محلياً فقط، ولم يُرفع ملف PDF.')
    }
    setBusy(false)
    setTimeout(onDone, 600)
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-5">{initial ? 'تعديل كتاب: ' + initial.title : 'إضافة كتاب جديد'}</h1>
      <form onSubmit={submit} className="paper-bg rounded-xl border border-beige-200 shadow-sm p-6 space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="book-title">العنوان *</label>
            <input id="book-title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="book-author">المؤلف *</label>
            <input id="book-author" value={author} onChange={(e) => setAuthor(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="book-year">سنة النشر</label>
            <input id="book-year" value={year} onChange={(e) => setYear(e.target.value.replace(/[^0-9]/g, ''))} inputMode="numeric" className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="book-category">التصنيف</label>
            <select id="book-category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2.5 bg-white">
              {CATEGORIES.filter((c) => c !== 'الكل').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="book-summary">الملخص *</label>
          <textarea id="book-summary" value={summary} onChange={(e) => setSummary(e.target.value)} rows={4} className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
        </div>

        <div>
          <p className="text-sm font-bold mb-2">نوع الكتاب *</p>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className={'border-2 rounded-xl p-4 cursor-pointer ' + (publicDomain ? 'border-brass-500 bg-beige-100' : 'border-stone-200')}>
              <input type="radio" name="pd" checked={publicDomain} onChange={() => setPublicDomain(true)} className="accent-amber-700" />
              <span className="font-bold mr-2">ملكية عامة — قراءة كاملة</span>
              <span className="block text-sm text-stone-500 mt-1">كتاب قديم انتهت حقوق نشره، يُقرأ كاملاً مجاناً.</span>
            </label>
            <label className={'border-2 rounded-xl p-4 cursor-pointer ' + (!publicDomain ? 'border-brass-500 bg-beige-100' : 'border-stone-200')}>
              <input type="radio" name="pd" checked={!publicDomain} onChange={() => setPublicDomain(false)} className="accent-amber-700" />
              <span className="font-bold mr-2">ملخص فقط</span>
              <span className="block text-sm text-stone-500 mt-1">كتاب حديث محمي بحقوق النشر، نعرض ملخصه فقط.</span>
            </label>
          </div>
        </div>

        {publicDomain && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-4">
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="book-pdf">
                رفع ملف الكتاب (بي دي إف) — للملكية العامة فقط
              </label>
              <input
                id="book-pdf"
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const f = e.target.files && e.target.files[0] ? e.target.files[0] : null
                  setPdfFile(f)
                  setPdfName(f ? f.name : '')
                }}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5"
              />
              {pdfName && <p className="text-sm text-stone-600 mt-1">الملف المختار: {pdfName}</p>}
              <p className="text-sm text-red-800 font-bold mt-2 flex items-start gap-2">
                <IconWarning className="h-5 w-5 shrink-0" />
                <span>
                  تنبيه: لا ترفع أبداً ملف بي دي إف لكتاب حديث محمي بحقوق النشر. هذا الحقل مخصص
                  للكتب ذات الملكية العامة فقط.
                </span>
              </p>
            </div>
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="book-fulltext">
                أو الصق النص الكامل هنا
              </label>
              <textarea id="book-fulltext" value={fullText} onChange={(e) => setFullText(e.target.value)} rows={6} className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
            </div>
          </div>
        )}

        {!publicDomain && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-4">
            <p className="text-sm text-amber-900 font-bold">
              كتاب حديث: لا يُرفع له أي ملف، ويُعرض ملخصه فقط.
            </p>
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="book-buylink">
                رابط الشراء بالعمولة (أمازون أو غيره)
              </label>
              <input
                id="book-buylink"
                value={buyLink}
                onChange={(e) => setBuyLink(e.target.value)}
                placeholder="https://www.amazon.com/..."
                dir="ltr"
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5"
              />
            </div>
            <div>
              <label className="block text-sm font-bold mb-1" htmlFor="book-tag">
                وسام العمولة (مثال: yourtag-20)
              </label>
              <input
                id="book-tag"
                value={affiliateTag}
                onChange={(e) => setAffiliateTag(e.target.value)}
                placeholder="yourtag-20"
                dir="ltr"
                className="w-full rounded-lg border border-stone-300 px-3 py-2.5"
              />
              <p className="text-xs text-stone-500 mt-1">
                يُضاف إلى رابط الشراء لتتبع العمولة، إن وُجد.
              </p>
            </div>
          </div>
        )}

        {error && <p className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">{error}</p>}
        {note && <p className="bg-green-50 border border-green-200 text-green-900 rounded-lg px-4 py-3 text-sm">{note}</p>}

        <div className="flex gap-3">
          <button type="submit" disabled={busy} className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-6 py-3 disabled:opacity-50">
            {busy ? 'جارٍ الحفظ...' : initial ? 'حفظ التعديلات' : 'إضافة الكتاب'}
          </button>
          <button type="button" onClick={onDone} className="border border-wood-500 text-wood-700 font-bold rounded-lg px-5 py-3">
            إلغاء
          </button>
        </div>
      </form>
    </div>
  )
}

function SummariesReview({ books }) {
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [note, setNote] = useState('')

  useEffect(() => {
    let cancelled = false
    // المراجعة تعني المعلّقة فقط: ?status=PENDING، فلا تُعرض ملخصات
    // سبق قبولها أو رفضها بأزرار قبول/رفض من جديد.
    fetch(API + '/api/admin/summaries?status=PENDING', { headers: authHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error('خادم')
        return r.json()
      })
      .then((data) => {
        if (!cancelled) setItems(Array.isArray(data) ? data : [])
      })
      .catch(() => {
        if (!cancelled) {
          setError('تعذّر تحميل الملخصات من الخادم — نعرض المسودات المحفوظة محلياً فقط.')
          setItems(getPendingSummaries())
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const decide = async (item, approved) => {
    const isLocal = String(item.id).startsWith('local-')
    if (isLocal) {
      if (approved) {
        setNote('تمت الموافقة على المسودة المحلية، لكن الخادم غير متصل — لن تُنشر حتى يعمل الخادم.')
      } else {
        removePendingSummary(item.id)
        setItems(getPendingSummaries())
        setNote('تم رفض المسودة المحلية وحذفها.')
      }
      return
    }
    try {
      const res = await fetch(API + '/api/admin/summaries/' + item.id, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify({ status: approved ? 'approved' : 'rejected' }),
      })
      if (!res.ok) throw new Error('خادم')
      setItems(items.filter((s) => s.id !== item.id))
      setNote(approved ? 'تمت الموافقة على الملخص ونشره.' : 'تم رفض الملخص.')
    } catch {
      setNote('تعذّر الاتصال بالخادم — لم يُحفظ القرار. حاول مجدداً لاحقاً.')
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-2">مراجعة الملخصات</h1>
      <p className="text-stone-500 mb-5">الملخصات المعلّقة من القرّاء. وافق على الجيد منها، وارفض المنسوخ أو غير المناسب.</p>
      {error && <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-sm mb-4">{error}</p>}
      {note && <p className="bg-green-50 border border-green-200 text-green-900 rounded-lg px-4 py-3 text-sm mb-4">{note}</p>}
      {items.length === 0 ? (
        <p className="bg-white border border-beige-200 rounded-xl p-6 text-center text-stone-500">
          لا توجد ملخصات معلّقة حالياً.
        </p>
      ) : (
        <div className="space-y-4">
          {items.map((s) => (
            <article key={s.id} className="bg-white border border-beige-200 rounded-xl p-5">
              <p className="font-bold text-sm mb-1">
                {s.authorName || s.name || 'قارئ'} — «{s.bookTitle || (books || []).find((b) => Number(b.id) === Number(s.bookId))?.title || 'كتاب رقم ' + (s.bookId || '؟')}»
                {s.rating ? ' • التقييم: ' + s.rating + ' من 5' : ''}
              </p>
              <p className="leading-relaxed text-stone-700 whitespace-pre-line mb-4">{s.text || s.content}</p>
              <div className="flex gap-3">
                <button onClick={() => decide(s, true)} className="bg-green-700 hover:bg-green-800 text-white font-bold rounded-lg px-4 py-2 flex items-center gap-1.5">
                  <IconCheck className="h-4 w-4" />
                  موافقة ونشر
                </button>
                <button onClick={() => decide(s, false)} className="bg-red-700 hover:bg-red-800 text-white font-bold rounded-lg px-4 py-2 flex items-center gap-1.5">
                  <IconClose className="h-4 w-4" />
                  رفض
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

function SupportLinksAdmin() {
  const [links, setLinks] = useState([])
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [category, setCategory] = useState('كتب')
  const [note, setNote] = useState('')
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)

  useEffect(() => {
    // قائمة الإدارة يجب أن تجلب الكل، لا النشطة فقط:
    // GET /api/support-links يعيد النشطة فقط، فتختفي الروابط المتوقفة
    // من اللوحة ولا يمكن إعادة تفعيلها. النقطة الصحيحة /all.
    fetch(API + '/api/support-links/all', { headers: authHeaders() })
      .then((r) => {
        if (!r.ok) throw new Error('خادم')
        return r.json()
      })
      .then((data) => setLinks(Array.isArray(data) ? data : []))
      .catch(() => {
        setError('تعذّر تحميل الروابط من الخادم — نعرض القائمة المحلية المؤقتة.')
        setLinks(SUPPORT_LINKS.map((l, i) => ({ ...l, id: 'local-' + i, clicks: 0 })))
      })
  }, [])

  const saveLink = async (e) => {
    e.preventDefault()
    setNote('')
    setError('')
    if (name.trim().length < 2) {
      setError('أدخل اسماً واضحاً للرابط.')
      return
    }
    if (!url.startsWith('http')) {
      setError('الرابط يجب أن يبدأ بـ http.')
      return
    }
    const link = { name: name.trim(), url: url.trim(), category, active: true, clicks: 0 }
    if (editingId) {
      try {
        const res = await fetch(API + '/api/support-links/' + editingId, {
          method: 'PUT',
          headers: authHeaders(),
          body: JSON.stringify(link),
        })
        if (!res.ok) throw new Error('خادم')
        setLinks(links.map((l) => (String(l.id) === String(editingId) ? { ...l, ...link } : l)))
        setNote('تم حفظ التعديل في الخادم.')
      } catch {
        setLinks(links.map((l) => (String(l.id) === String(editingId) ? { ...l, ...link } : l)))
        setNote('تعذّر الاتصال بالخادم — حُفظ التعديل محلياً فقط.')
      }
    } else {
      try {
        const res = await fetch(API + '/api/support-links', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify(link),
        })
        if (!res.ok) throw new Error('خادم')
        const saved = await res.json().catch(() => link)
        setLinks([...links, { ...link, ...saved }])
        setNote('تمت إضافة الرابط في الخادم.')
      } catch {
        setLinks([...links, { ...link, id: 'local-' + Date.now() }])
        setNote('تعذّر الاتصال بالخادم — أُضيف الرابط محلياً فقط في هذه الجلسة.')
      }
    }
    setName('')
    setUrl('')
    setEditingId(null)
  }

  const toggleActive = async (link) => {
    const next = { ...link, active: !link.active }
    try {
      await fetch(API + '/api/support-links/' + link.id, {
        method: 'PUT',
        headers: authHeaders(),
        body: JSON.stringify(next),
      })
    } catch {
      // يبقى التغيير محلياً فقط
    }
    setLinks(links.map((l) => (l.id === link.id ? next : l)))
  }

  const deleteLink = async (link) => {
    if (!window.confirm('هل أنت متأكد من حذف الرابط «' + link.name + '»؟')) return
    try {
      await fetch(API + '/api/support-links/' + link.id, {
        method: 'DELETE',
        headers: authHeaders(),
      })
    } catch {
      // يبقى الحذف محلياً فقط
    }
    setLinks(links.filter((l) => l.id !== link.id))
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-2">روابط الدعم المباشرة</h1>
      <p className="text-stone-500 mb-5">
        روابط الدعم التي تظهر في نافذة الدعم المقفلة كل 4 قراءات. إذا لم يوجد رابط نشط، لا تظهر
        النافذة أبداً.
      </p>

      <form onSubmit={saveLink} className="paper-bg rounded-xl border border-beige-200 shadow-sm p-5 mb-6 space-y-4">
        <h2 className="font-bold">{editingId ? 'تعديل رابط' : 'إضافة رابط جديد'}</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="link-name">الاسم</label>
            <input id="link-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثال: Monetag — كتب" className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
          </div>
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="link-category">التصنيف</label>
            <input id="link-category" value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="link-url">الرابط</label>
          <input id="link-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." dir="ltr" className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
        </div>
        {error && <p className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">{error}</p>}
        {note && <p className="bg-green-50 border border-green-200 text-green-900 rounded-lg px-4 py-3 text-sm">{note}</p>}
        <div className="flex gap-3">
          <button type="submit" className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-2.5">
            {editingId ? 'حفظ التعديل' : 'إضافة الرابط'}
          </button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setName(''); setUrl('') }} className="border border-wood-500 text-wood-700 font-bold rounded-lg px-5 py-2.5">
              إلغاء التعديل
            </button>
          )}
        </div>
      </form>

      {links.length === 0 ? (
        <p className="bg-white border border-beige-200 rounded-xl p-6 text-center text-stone-500">
          لا توجد روابط دعم بعد. أضف رابط SmartLink أو Direct Link من الأعلى.
        </p>
      ) : (
        <div className="paper-bg rounded-xl border border-beige-200 shadow-sm overflow-x-auto">
          <table className="w-full text-sm min-w-[560px]">
            <thead>
              <tr className="bg-beige-100 text-right">
                <th className="px-4 py-3">الاسم</th>
                <th className="px-4 py-3">التصنيف</th>
                <th className="px-4 py-3">النقرات</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {links.map((l) => (
                <tr key={l.id} className="border-t border-beige-200">
                  <td className="px-4 py-3 font-bold">
                    <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-wood-700 underline">
                      {l.name}
                    </a>
                  </td>
                  <td className="px-4 py-3">{l.category || '—'}</td>
                  <td className="px-4 py-3">{l.clicks ?? 0}</td>
                  <td className="px-4 py-3">
                    <span className={'rounded-full px-2 py-1 text-xs font-bold ' + (l.active ? 'bg-green-100 text-green-800' : 'bg-stone-200 text-stone-600')}>
                      {l.active ? 'نشط' : 'متوقف'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex gap-3">
                      <button
                        onClick={() => { setEditingId(l.id); setName(l.name); setUrl(l.url); setCategory(l.category || 'كتب') }}
                        className="text-wood-700 font-bold flex items-center gap-1"
                      >
                        <IconEdit className="h-4 w-4" />
                        تعديل
                      </button>
                      <button onClick={() => toggleActive(l)} className="text-wood-700 font-bold">
                        {l.active ? 'إيقاف' : 'تفعيل'}
                      </button>
                      <button onClick={() => deleteLink(l)} className="text-red-700 font-bold flex items-center gap-1">
                        <IconTrash className="h-4 w-4" />
                        حذف
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function Settings() {
  const [email] = useState(getUser()?.email || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setDone('')
    if (currentPassword.length < 1) {
      setError('أدخل كلمة المرور الحالية.')
      return
    }
    if (newPassword.length < 8) {
      setError('كلمة المرور الجديدة قصيرة — 8 أحرف على الأقل.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('كلمتا المرور الجديدتان غير متطابقتين.')
      return
    }
    setBusy(true)
    try {
      // ChangePasswordRequest لا يحمل حقل بريد إطلاقاً — الخادم يغيّر
      // كلمة سر الحساب صاحب الرمز فقط، فلا يُرسل البريد أبداً.
      const res = await fetch(API + '/api/auth/change-password', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword: confirmPassword }),
      })
      if (!res.ok) {
        let msg = 'تعذّر تغيير كلمة المرور — تحقق من كلمة المرور الحالية.'
        try {
          const data = await res.json()
          if (data.message) msg = data.message
        } catch {
          // لا شيء
        }
        throw new Error(msg)
      }
      setDone('تم تغيير بيانات الدخول بنجاح. سجّل دخولك مجدداً بكلمة المرور الجديدة عند الحاجة.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      const isNetwork = err instanceof TypeError || (err.message || '').includes('Failed to fetch')
      setError(
        isNetwork
          ? 'تعذّر الاتصال بالخادم. لا يمكن تغيير كلمة المرور دون الواجهة الخلفية.'
          : err.message
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold mb-5">الإعدادات</h1>
      <form onSubmit={submit} className="paper-bg rounded-xl border border-beige-200 shadow-sm p-6 space-y-5 max-w-xl">
        <p className="text-sm text-stone-600 leading-relaxed">
          غيّر كلمة مرور حسابك هنا. كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل،
          ويفضل أن تخلط حروفاً وأرقاماً. البريد أو اسم المستخدم لا يتغيران من هنا.
        </p>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="settings-email">
            البريد الإلكتروني أو اسم المستخدم (للعرض فقط)
          </label>
          <input id="settings-email" value={email} readOnly dir="ltr" className="w-full rounded-lg border border-stone-300 bg-stone-100 text-stone-500 px-3 py-2.5" />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="settings-current">
            كلمة المرور الحالية *
          </label>
          <input id="settings-current" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} dir="ltr" className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="settings-new">
            كلمة المرور الجديدة (8 أحرف على الأقل) *
          </label>
          <input id="settings-new" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} dir="ltr" className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
        </div>
        <div>
          <label className="block text-sm font-bold mb-1" htmlFor="settings-confirm">
            تأكيد كلمة المرور الجديدة *
          </label>
          <input id="settings-confirm" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} dir="ltr" className="w-full rounded-lg border border-stone-300 px-3 py-2.5" />
        </div>
        {error && <p className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">{error}</p>}
        {done && <p className="bg-green-50 border border-green-200 text-green-900 rounded-lg px-4 py-3 text-sm">{done}</p>}
        <button type="submit" disabled={busy} className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-6 py-3 disabled:opacity-50">
          {busy ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}
        </button>
      </form>
    </div>
  )
}
