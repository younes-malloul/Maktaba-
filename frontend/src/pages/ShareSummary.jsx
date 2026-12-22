import { useState } from 'react'
import { API, authHeaders, isLoggedIn, addPendingSummary, getUser } from '../lib/data.js'
import { IconPen, IconStar, IconWarning } from '../components/Icons.jsx'

// صفحة "شارك ملخصك": يختار القارئ كتاباً، ويكتب ملخصه وتقييمه.
// يُرسل إلى POST /api/summaries مع رمز الجلسة،
// وعند تعطل الخادم يُحفظ كمسودة معلّقة محلياً، ونقول ذلك بصراحة.
export default function ShareSummary({ books, initialBookId, onNavigate }) {
  // إن كان الكتاب المطلوب غير موجود في القائمة (حُذف مثلاً)، نعود إلى
  // أول كتاب، وإلا ظلت القائمة تعرض كتاباً والحالة تحمل معرّفاً آخر،
  // فيُرسل الملخص إلى الكتاب الخطأ.
  const validInitial = initialBookId && books.some((b) => Number(b.id) === Number(initialBookId))
    ? String(initialBookId)
    : books[0]
      ? String(books[0].id)
      : ''
  const loggedIn = isLoggedIn()
  const accountName = getUser()?.name || getUser()?.email || ''
  const [bookId, setBookId] = useState(validInitial)
  const [authorName, setAuthorName] = useState(accountName)
  const [text, setText] = useState('')
  const [rating, setRating] = useState(5)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setDone('')
    const clean = text.trim()
    if (!bookId) {
      setError('اختر كتاباً أولاً.')
      return
    }
    if (clean.length < 20) {
      setError('الملخص قصير جداً — اكتب 20 حرفاً على الأقل.')
      return
    }
    if (clean.length > 2000) {
      setError('الملخص طويل جداً — الحد الأقصى 2000 حرف.')
      return
    }
    // الاسم الذي يظهر مع الملخص: ما يكتبه القارئ، أو اسم الحساب
    // إن تركه فارغاً. الخادم (SummaryRequest.authorName) يقبل الاسم
    // المرسل، ويستعمل اسم الحساب بديلاً عند غيابه.
    const payload = {
      bookId: Number(bookId),
      text: clean,
      rating,
      authorName: authorName.trim() || accountName,
    }
    setBusy(true)
    try {
      const res = await fetch(API + '/api/summaries', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        // ردّ HTTP من الخادم (400 تحقق، 401 انتهت الجلسة): الملخص
        // مرفوض، لا "مسودة ستُرسل لاحقاً" — حفظه محلياً كان وهماً.
        if (res.status === 401 || res.status === 403) {
          throw new Error('انتهت جلستك — سجّل دخولك مجدداً ثم أعد إرسال الملخص.')
        }
        throw new Error('تعذّر إرسال الملخص — تحقق من النص وحاول مجدداً.')
      }
      setDone('شكراً! أُرسل ملخصك إلى المراجعة، وسيُنشر بعد الموافقة عليه، عادة خلال يوم أو يومي عمل.')
      setText('')
    } catch (err) {
      // عطل شبكة فقط (لا ردّ من الخادم): نحفظ مسودة معلّقة محلياً
      // ونقول ذلك بصراحة. أما خطأ HTTP فعرضناه أعلاه ولا نصل هنا
      // إلا به، فنعرض رسالته بدل المسودة.
      const isNetwork = err instanceof TypeError || (err.message || '').includes('Failed to fetch')
      if (isNetwork) {
        addPendingSummary(payload)
        setDone(
          'تعذّر الاتصال بالخادم، فحفظنا ملخصك كمسودة معلّقة على جهازك. أعد إرساله لاحقاً عندما يعمل الخادم — لن يضيع.'
        )
        setText('')
      } else {
        setError(err.message || 'تعذّر إرسال الملخص — حاول مجدداً.')
      }
    } finally {
      setBusy(false)
    }
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-10">
        <div className="paper-bg rounded-2xl border border-beige-200 shadow-sm p-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-wood-900 text-brass-400">
            <IconPen className="h-7 w-7" />
          </span>
          <h1 className="font-display text-2xl font-bold mb-3">مشاركة الملخصات تتطلب حساباً</h1>
          <p className="text-stone-600 leading-relaxed mb-6">
            سجّل دخولك أو أنشئ حساباً مجاناً لتشارك ملخصك باسمك، وليتمكن القرّاء من قراءته بعد
            مراجعته.
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => onNavigate('login')}
              className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-3"
            >
              تسجيل الدخول
            </button>
            <button
              onClick={() => onNavigate('register')}
              className="border-2 border-wood-500 text-wood-700 font-bold rounded-lg px-5 py-3"
            >
              إنشاء حساب
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="paper-bg rounded-2xl shadow-sm border border-beige-200 p-8">
        <h1 className="font-display text-2xl font-bold mb-2 flex items-center gap-2">
          <IconPen className="h-6 w-6 text-brass-600" />
          شارك ملخصك مع القرّاء
        </h1>
        <p className="text-stone-600 leading-relaxed mb-6">
          اكتب ملخصك بأسلوبك، وسيظهر بالاسم الذي تكتبه أدناه بعد النشر.
        </p>

        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-900 mb-6 flex items-start gap-2">
          <IconWarning className="h-5 w-5 shrink-0" />
          <span>
            <strong>ملاحظة مهمة:</strong> كل ملخص يُراجَع من إدارة المكتبة قبل نشره، ويُنشر عادة
            خلال يوم أو يومي عمل. لا تنسخ نصاً من الكتاب حرفياً، ولا ترفع ملفات كتب محمية بحقوق
            النشر.
          </span>
        </div>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="share-book">
              اختر الكتاب
            </label>
            <select
              id="share-book"
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              className="w-full rounded-lg border border-stone-300 px-3 py-2.5 bg-white"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} — {b.author}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="share-name">
              اسمك (سيظهر مع الملخص)
            </label>
            <input
              id="share-name"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              maxLength={100}
              placeholder="اكتب الاسم الذي تريد ظهوره مع ملخصك"
              className="w-full rounded-lg border border-stone-300 px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-brass-500"
            />
          </div>

          <div>
            <label className="block text-sm font-bold mb-1" htmlFor="share-text">
              ملخصك ({text.length} / 2000 حرفاً)
            </label>
            <textarea
              id="share-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              placeholder="اكتب هنا أهم أفكار الكتاب بأسلوبك، وما الذي أعجبك فيه، ولمن تنصح به..."
              className="w-full rounded-lg border border-stone-300 px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-brass-500"
            />
            <p className="text-xs text-stone-400 mt-1">الحد الأدنى 20 حرفاً، والحد الأقصى 2000 حرف.</p>
          </div>

          <div>
            <label className="block text-sm font-bold mb-1">تقييمك للكتاب</label>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  className="p-1"
                  aria-label={'تقييم ' + n + ' من 5'}
                >
                  <IconStar
                    className={'h-8 w-8 ' + (n <= rating ? 'text-brass-500' : 'text-stone-300')}
                    filled={n <= rating}
                  />
                </button>
              ))}
              <span className="text-sm text-stone-500 self-center mr-2">{rating} من 5</span>
            </div>
          </div>

          {error && (
            <p className="bg-red-50 border border-red-200 text-red-800 rounded-lg px-4 py-3 text-sm">
              {error}
            </p>
          )}
          {done && (
            <p className="bg-green-50 border border-green-200 text-green-900 rounded-lg px-4 py-3 text-sm">
              {done}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-3 disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <IconPen className="h-5 w-5" />
            {busy ? 'جارٍ الإرسال...' : 'أرسل ملخصي للمراجعة'}
          </button>
        </form>
      </div>
    </div>
  )
}
