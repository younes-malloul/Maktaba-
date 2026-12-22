import { useEffect, useState } from 'react'
import { API, isLoggedIn, isSaved, toggleSaved, getPendingSummaries } from '../lib/data.js'
import { BookCard } from '../components/Layout.jsx'
import {
  IconBookOpen,
  IconBookmark,
  IconShare,
  IconPen,
  IconCart,
  IconArrowBack,
  Stars,
  Ornament,
} from '../components/Icons.jsx'

export default function BookDetail({ book, books, onBack, onRead, onOpen, onNavigate }) {
  const [saved, setSaved] = useState(false)
  const [readerSummaries, setReaderSummaries] = useState([])
  const [summariesError, setSummariesError] = useState('')
  const [copied, setCopied] = useState(false)
  const loggedIn = isLoggedIn()

  useEffect(() => {
    setSaved(isSaved(book.id))
    setReaderSummaries([])
    setSummariesError('')
    fetch(API + '/api/books/' + book.id + '/summaries')
      .then((r) => {
        if (!r.ok) throw new Error('تعذّر تحميل ملخصات القرّاء')
        return r.json()
      })
      .then((data) => setReaderSummaries(Array.isArray(data) ? data : []))
      .catch(() => setSummariesError('ملخصات القرّاء غير متاحة حالياً — الخادم لا يرد.'))
  }, [book.id])

  const similar = books
    .filter((b) => b.id !== book.id && (b.category === book.category || b.author === book.author))
    .slice(0, 3)

  const pendingMine = getPendingSummaries().filter((s) => Number(s.bookId) === Number(book.id))

  const handleSave = () => {
    if (!loggedIn) {
      onNavigate('login')
      return
    }
    setSaved(toggleSaved(book.id))
  }

  const handleShare = async () => {
    const url = window.location.origin + window.location.pathname + '#/book/' + book.id
    const data = { title: book.title, text: 'اقرأ «' + book.title + '» في مكتبة Zmiralda', url }
    try {
      if (navigator.share) {
        await navigator.share(data)
        return
      }
    } catch {
      // ألغى المستخدم المشاركة؛ لا نفعل شيئاً
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      // الحافظة غير متاحة
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <button
        onClick={onBack}
        className="text-wood-700 font-bold mb-4 flex items-center gap-1.5"
      >
        <IconArrowBack className="h-4 w-4" />
        عودة إلى القائمة
      </button>

      <div className="paper-bg rounded-2xl shadow-sm border border-beige-200 overflow-hidden">
        <div className="grid md:grid-cols-[260px_1fr]">
          {/* الغلاف على طراز Folio */}
          <div className="book-cover flex flex-col items-center justify-center p-8 text-center min-h-[280px]">
            <IconBookOpen className="h-12 w-12 text-brass-400 mb-3" />
            <p className="font-display text-beige-100 text-2xl leading-snug font-bold">{book.title}</p>
            <p className="text-beige-200/80 text-sm mt-2">{book.author}</p>
            <span className="mt-4 text-xs bg-brass-500 text-wood-950 font-bold rounded-full px-3 py-1">
              {book.publicDomain ? 'قراءة كاملة' : 'ملخص'}
            </span>
          </div>

          <div className="p-6 md:p-8">
            <p className="text-xs font-bold tracking-wider text-brass-600 mb-2">
              {book.category || 'كتاب'} {book.year ? '• ' + book.year : ''}
            </p>
            <h1 className="font-display text-3xl md:text-4xl font-bold mb-1">{book.title}</h1>
            <p className="text-stone-500 mb-3">
              {book.author} {book.year ? '• ' + book.year : ''} {book.category ? '• ' + book.category : ''}
            </p>
            {book.rating ? (
              <p className="flex items-center gap-2 mb-4">
                <Stars rating={book.rating} />
                <span className="text-stone-500 text-sm">({book.rating} من 5)</span>
              </p>
            ) : null}

            <Ornament className="my-4 justify-start" />

            <h2 className="font-display font-bold text-lg mb-2">الملخص</h2>
            <p className="leading-loose whitespace-pre-line text-stone-700 mb-6">
              {book.summary || 'لا يوجد ملخص لهذا الكتاب بعد.'}
            </p>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => onRead(book)}
                className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-6 py-3 flex items-center gap-2"
              >
                <IconBookOpen className="h-5 w-5" />
                {book.publicDomain ? 'اقرأ الآن' : 'اقرأ الملخص'}
              </button>
              <button
                onClick={handleSave}
                className="border-2 border-wood-500 text-wood-700 font-bold rounded-lg px-5 py-3 hover:bg-beige-100 flex items-center gap-2"
              >
                <IconBookmark className="h-5 w-5" filled={saved} />
                {saved ? 'محفوظ في قائمتي' : 'حفظ في قائمتي'}
              </button>
              <button
                onClick={handleShare}
                className="border-2 border-brass-500 text-wood-700 font-bold rounded-lg px-5 py-3 hover:bg-beige-100 flex items-center gap-2"
              >
                <IconShare className="h-5 w-5" />
                شارك هذا الكتاب
              </button>
            </div>
            {!loggedIn && (
              <p className="text-sm text-stone-500 mt-2">
                حفظ الكتب في قائمتك يتطلب تسجيل الدخول.{' '}
                <button onClick={() => onNavigate('login')} className="text-wood-700 font-bold underline">
                  سجّل دخولك
                </button>
              </p>
            )}
            {copied && <p className="text-sm text-green-800 mt-2">تم نسخ رابط الكتاب، شاركه مع أصدقائك.</p>}

            {!book.publicDomain && (
              <div className="mt-6 bg-beige-100 border border-beige-300 rounded-xl p-4">
                <p className="text-sm text-stone-600 mb-3">
                  هذا الكتاب محمي بحقوق النشر، لذلك نعرض ملخصه فقط، ولا نرفع ملفه أبداً.
                </p>
                {book.buyLink ? (
                  <>
                    <a
                      href={book.buyLink}
                      target="_blank"
                      rel="sponsored noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-brass-500 hover:bg-brass-400 text-wood-950 font-bold rounded-lg px-5 py-3"
                    >
                      <IconCart className="h-5 w-5" />
                      اشترِ الكتاب من أمازون
                    </a>
                    <p className="text-xs text-stone-400 mt-2">
                      رابط تسويق بالعمولة: إذا اشتريت عبره نحصل على عمولة صغيرة، دون زيادة في
                      السعر عليك.
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-stone-500">لا يوجد رابط شراء لهذا الكتاب حالياً.</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ملخصات القرّاء */}
      <section className="mt-8">
        <h2 className="font-display text-xl font-bold mb-3">ملخصات القرّاء</h2>
        {summariesError && (
          <p className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg px-4 py-3 text-sm mb-3">
            {summariesError}
          </p>
        )}
        {pendingMine.length > 0 && (
          <p className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg px-4 py-3 text-sm mb-3">
            ملخصك لهذا الكتاب قيد المراجعة، وسيُنشر بعد الموافقة عليه.
          </p>
        )}
        {readerSummaries.length === 0 && !summariesError ? (
          <p className="text-stone-500 paper-bg border border-beige-200 rounded-xl p-5">
            لا توجد ملخصات منشورة لهذا الكتاب بعد. كن أول من يشارك ملخصه.
          </p>
        ) : (
          <div className="space-y-3">
            {readerSummaries.map((s, i) => (
              <article key={s.id || i} className="paper-bg border border-beige-200 rounded-xl p-5">
                <p className="font-bold text-sm mb-1 flex items-center gap-2 flex-wrap">
                  {s.authorName || s.name || 'قارئ'}
                  {s.rating ? <Stars rating={s.rating} /> : null}
                </p>
                <p className="leading-relaxed text-stone-700 whitespace-pre-line">{s.text || s.content}</p>
              </article>
            ))}
          </div>
        )}
        <button
          onClick={() => onNavigate('share', { bookId: book.id })}
          className="mt-4 bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-2.5 flex items-center gap-2"
        >
          <IconPen className="h-5 w-5" />
          شارك ملخصك لهذا الكتاب
        </button>
      </section>

      {/* كتب مشابهة */}
      {similar.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-xl font-bold mb-4">كتب مشابهة قد تعجبك</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((b) => (
              <BookCard key={b.id} book={b} onOpen={onOpen} onRead={onRead} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
