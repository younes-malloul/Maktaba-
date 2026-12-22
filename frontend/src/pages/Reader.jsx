import { useEffect, useMemo, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import PdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { API, readPositionKey } from '../lib/data.js'
import {
  IconBookOpen,
  IconChevronLeft,
  IconChevronRight,
  IconList,
  IconMoon,
  IconSun,
  IconLock,
  IconArrowBack,
  IconSettings,
} from '../components/Icons.jsx'

pdfjsLib.GlobalWorkerOptions.workerSrc = PdfWorker

// القارئ داخل الموقع: ملف بي دي إف للكتب ذات الملكية العامة فقط،
// وإلا نص كامل مقسّم إلى صفحات على ورقة واحدة أنيقة بإطار ذهبي
// (ليس كتاباً مفتوحاً بصفحتين).
// لا يُعرض ملف بي دي إف أبداً لكتاب حديث محمي بحقوق النشر.
const CHARS_PER_PAGE = 1100

function paginateText(text) {
  const pages = []
  let rest = text || ''
  while (rest.length > CHARS_PER_PAGE) {
    let cut = rest.lastIndexOf('\n\n', CHARS_PER_PAGE)
    if (cut < 300) cut = rest.lastIndexOf(' ', CHARS_PER_PAGE)
    if (cut < 300) cut = CHARS_PER_PAGE
    pages.push(rest.slice(0, cut).trim())
    rest = rest.slice(cut).trim()
  }
  if (rest) pages.push(rest)
  return pages.length ? pages : ['لا يوجد نص متاح لهذا الكتاب بعد.']
}

export default function Reader({ book, onBack, onOpenBook }) {
  const [fontSize, setFontSize] = useState(18)
  const [night, setNight] = useState(false)
  const [page, setPage] = useState(1)
  const [pdfDoc, setPdfDoc] = useState(null)
  const [pdfError, setPdfError] = useState('')
  const [pdfLoading, setPdfLoading] = useState(false)
  const canvasRef = useRef(null)

  const textPages = useMemo(
    () => (book.publicDomain ? paginateText(book.fullText || '') : []),
    [book]
  )
  const totalPages = pdfDoc ? pdfDoc.numPages : textPages.length
  const progress = totalPages ? Math.round((page / totalPages) * 100) : 0

  // استعادة موضع القراءة المحفوظ
  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem(readPositionKey(book.id)) || 1)
      if (saved > 0) setPage(saved)
    } catch {
      // لا شيء
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book.id])

  // حفظ موضع القراءة
  useEffect(() => {
    try {
      localStorage.setItem(readPositionKey(book.id), String(page))
    } catch {
      // لا شيء
    }
  }, [page, book.id])

  // تحميل ملف بي دي إف إن وُجد رابط له (ملكية عامة فقط)
  useEffect(() => {
    let cancelled = false
    setPdfDoc(null)
    setPdfError('')
    if (!book.publicDomain || !book.pdfUrl) return
    setPdfLoading(true)
    // رابط التنزيل الذي ترسله الواجهة الخلفية نسبي (/api/books/{id}/pdf)،
    // فيُحلّ مقابل عنوان الواجهة الخلفية، لا مقابل عنوان الموقع.
    const pdfUrl = book.pdfUrl.startsWith('http')
      ? book.pdfUrl
      : API.replace(/\/$/, '') + book.pdfUrl
    pdfjsLib
      .getDocument(pdfUrl)
      .promise.then((doc) => {
        if (!cancelled) {
          setPdfDoc(doc)
          setPdfLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPdfError('تعذّر فتح ملف الكتاب. سنعرض النص الكامل بدلاً منه إن كان متاحاً.')
          setPdfLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [book])

  // رسم صفحة البي دي إف الواحدة على اللوحة الوحيدة
  useEffect(() => {
    if (!pdfDoc) return
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas) return
    pdfDoc.getPage(Math.min(page, pdfDoc.numPages)).then((pdfPage) => {
      if (cancelled) return
      const viewport = pdfPage.getViewport({ scale: 1.5 })
      canvas.width = viewport.width
      canvas.height = viewport.height
      pdfPage.render({ canvasContext: canvas.getContext('2d'), viewport })
    })
    return () => {
      cancelled = true
    }
  }, [pdfDoc, page])

  if (!book.publicDomain) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10">
        <button onClick={onBack} className="text-wood-700 font-bold mb-4 flex items-center gap-1.5">
          <IconArrowBack className="h-4 w-4" />
          عودة إلى تفاصيل الكتاب
        </button>
        <div className="paper-bg border border-beige-200 rounded-2xl p-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-wood-900 text-brass-400">
            <IconLock className="h-7 w-7" />
          </span>
          <h1 className="font-display text-2xl font-bold mb-3">هذا الكتاب محمي بحقوق النشر</h1>
          <p className="leading-relaxed text-stone-600 mb-6">
            نعرض ملخص «{book.title}» فقط، ولا نرفع ملفه ولا نعرضه للقراءة الكاملة، احتراماً لحقوق
            النشر.
          </p>
          <button
            onClick={() => onOpenBook(book)}
            className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-6 py-3"
          >
            اقرأ الملخص
          </button>
        </div>
      </div>
    )
  }

  const chapters = []
  textPages.forEach((p, i) => {
    const m = p.match(/الفصل [^\n]{0,60}/)
    if (m) chapters.push({ page: i + 1, title: m[0] })
  })

  const goPage = (n) => setPage(Math.max(1, Math.min(totalPages || 1, n)))
  const currentChapter = [...chapters].reverse().find((c) => c.page <= page)
  const chapterIndex = currentChapter ? chapters.indexOf(currentChapter) : -1
  const prevChapter = chapterIndex > 0 ? chapters[chapterIndex - 1] : null
  const nextChapter = chapterIndex >= 0 && chapterIndex < chapters.length - 1 ? chapters[chapterIndex + 1] : null

  const renderTextPage = () => {
    const showChapterHeading = Boolean(currentChapter)
    let body = textPages[page - 1] || 'لا يوجد نص متاح لهذا الكتاب بعد.'
    // لا نكرر عنوان الفصل: إن كان نص الصفحة يبدأ بسطر الفصل نفسه،
    // نحذف ذلك السطر لأن العنوان يظهر كترويسة فوق النص.
    // مهم: نحذف فقط إن وُجد سطر جديد بعده؛ فإن كان النص كله سطراً
    // واحداً بلا فواصل أسطر (مثل نصوص البذرة القصيرة)، فحذف "السطر
    // الأول" كان يحذف النص كله وتظهر صفحة فارغة.
    if (showChapterHeading) {
      const nl = body.indexOf('\n')
      if (nl > 0) {
        const firstLine = body.slice(0, nl)
        if (firstLine.trim().startsWith('الفصل')) {
          body = body.slice(nl).replace(/^\n+/, '')
        }
      }
    }
    return (
      <>
        <p className="text-center text-[11px] tracking-[0.25em] text-stone-400 mb-6">
          {book.title} • {book.author}
        </p>
        {showChapterHeading && (
          <h2
            className={
              'font-display text-center text-xl md:text-2xl font-bold mb-2 ' +
              (night ? 'text-beige-100' : 'text-wood-900')
            }
          >
            {currentChapter.title}
          </h2>
        )}
        {showChapterHeading && (
          <div className="flex items-center justify-center gap-2 mb-6" aria-hidden="true">
            <span className="h-px w-10 bg-brass-500/60" />
            <span className="inline-block h-2 w-2 rotate-45 bg-brass-500/70" />
            <span className="h-px w-10 bg-brass-500/60" />
          </div>
        )}
        <div
          className={
            'reader-body whitespace-pre-line leading-loose ' +
            (night ? 'text-stone-200' : 'text-stone-800')
          }
          style={{ fontSize: fontSize + 'px', lineHeight: 2 }}
        >
          {body}
        </div>
        <p className="text-center text-xs text-stone-400 mt-8">— {page} —</p>
      </>
    )
  }

  return (
    <div className="wood-shelf min-h-screen pb-10">
      <div className="max-w-5xl mx-auto px-3 md:px-4 py-4 md:py-6">
        {/* شريط أدوات القارئ على طراز Folio */}
        <div className="paper-bg rounded-2xl border border-beige-200 shadow-md px-4 py-3 mb-4">
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={onBack} className="text-wood-700 font-bold flex items-center gap-1.5 text-sm shrink-0">
              <IconArrowBack className="h-4 w-4" />
              <span className="hidden sm:inline">عودة</span>
            </button>
            <span className="book-cover hidden sm:flex h-12 w-9 items-center justify-center rounded-sm shrink-0">
              <IconBookOpen className="h-5 w-5 text-brass-400" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-display font-bold text-lg leading-tight truncate">{book.title}</h1>
              <p className="text-xs text-stone-500 truncate">
                {book.author} {totalPages ? '• ' + totalPages + ' صفحة' : ''}
              </p>
            </div>

            {/* اختيار الفصل */}
            {chapters.length > 0 && !pdfDoc && (
              <label className="flex items-center gap-2 rounded-full border border-beige-300 bg-white px-3 py-2 text-sm">
                <IconList className="h-4 w-4 text-wood-500 shrink-0" />
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) goPage(Number(e.target.value))
                  }}
                  className="bg-transparent focus:outline-none max-w-[140px] md:max-w-[200px] text-wood-950"
                  aria-label="اختر فصلاً"
                >
                  <option value="">
                    {currentChapter ? currentChapter.title : 'الفهرس...'}
                  </option>
                  {chapters.map((c) => (
                    <option key={c.page} value={c.page}>
                      {c.title} (صفحة {c.page})
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* حجم الخط */}
            <div className="flex items-center rounded-full border border-beige-300 bg-white overflow-hidden">
              <button
                onClick={() => setFontSize((s) => Math.max(14, s - 2))}
                className="px-3 py-2 font-bold text-wood-700 hover:bg-beige-100"
                aria-label="تصغير الخط"
              >
                أ-
              </button>
              <span className="px-2 text-sm font-bold text-wood-900 bg-beige-100 py-2">أ</span>
              <button
                onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                className="px-3 py-2 font-bold text-wood-700 hover:bg-beige-100"
                aria-label="تكبير الخط"
              >
                أ+
              </button>
            </div>

            {/* الوضع الليلي */}
            <button
              onClick={() => setNight(!night)}
              className="flex items-center gap-2 rounded-full border border-beige-300 bg-white px-3 py-2 text-sm font-bold text-wood-700"
              aria-label={night ? 'وضع النهار' : 'وضع الليل'}
            >
              {night ? <IconSun className="h-4 w-4" /> : <IconMoon className="h-4 w-4" />}
              <span className="hidden sm:inline">{night ? 'وضع النهار' : 'وضع الليل'}</span>
              <span
                className={
                  'relative inline-flex h-5 w-9 items-center rounded-full transition ' +
                  (night ? 'bg-wood-700' : 'bg-stone-300')
                }
              >
                <span
                  className={
                    'inline-block h-4 w-4 transform rounded-full bg-white shadow transition ' +
                    (night ? '-translate-x-4' : '-translate-x-0.5')
                  }
                />
              </span>
            </button>

            <span className="hidden lg:flex items-center gap-1 text-stone-400">
              <IconSettings className="h-5 w-5" />
            </span>
          </div>

          {/* شريط التقدم */}
          <div className="mt-3">
            <div className="flex justify-between text-xs text-stone-500 mb-1">
              <span>
                صفحة {page} من {totalPages || '—'}
              </span>
              <span>{progress}٪ مكتمل</span>
            </div>
            <div className="h-2 bg-beige-200 rounded-full overflow-hidden">
              <div className="h-full progress-gold transition-all" style={{ width: progress + '%' }} />
            </div>
          </div>
        </div>

        {/* الورقة المفردة: صفحة واحدة في المنتصف، لا كتاب مفتوح */}
        <div className="relative">
          <button
            onClick={() => goPage(page - 1)}
            disabled={page <= 1}
            aria-label="الصفحة السابقة"
            className="hidden md:flex absolute top-1/2 -translate-y-1/2 -right-2 z-10 h-12 w-12 items-center justify-center rounded-full bg-cream-50 border border-beige-300 shadow-lg text-wood-700 disabled:opacity-30 hover:bg-white"
          >
            <IconChevronRight className="h-6 w-6" />
          </button>
          <button
            onClick={() => goPage(page + 1)}
            disabled={page >= totalPages}
            aria-label="الصفحة التالية"
            className="hidden md:flex absolute top-1/2 -translate-y-1/2 -left-2 z-10 h-12 w-12 items-center justify-center rounded-full bg-cream-50 border border-beige-300 shadow-lg text-wood-700 disabled:opacity-30 hover:bg-white"
          >
            <IconChevronLeft className="h-6 w-6" />
          </button>

          <div className="max-w-3xl mx-auto">
            <div className={'reader-page px-6 py-8 md:px-12 md:py-10 min-h-[420px] ' + (night ? 'reader-page-night' : '')}>
              {pdfLoading && (
                <p className="text-center py-16 w-full text-stone-500">جارٍ فتح ملف الكتاب...</p>
              )}
              {pdfError && <p className="text-center text-amber-800 py-4 w-full">{pdfError}</p>}
              {!pdfLoading && pdfDoc ? (
                <div className="flex justify-center">
                  <canvas ref={canvasRef} className="max-w-full h-auto" />
                </div>
              ) : (
                !pdfLoading && renderTextPage()
              )}
            </div>
          </div>
        </div>

        {/* التنقل بين الصفحات والفصول */}
        <div className="flex items-center justify-between gap-3 mt-5 max-w-3xl mx-auto">
          <button
            onClick={() => goPage(page - 1)}
            disabled={page <= 1}
            className="bg-cream-50 border border-beige-300 text-wood-700 font-bold rounded-xl px-4 py-2.5 disabled:opacity-40 flex items-center gap-2 text-sm"
          >
            <IconChevronRight className="h-5 w-5" />
            الصفحة السابقة
          </button>
          <span className="hidden sm:block text-xs text-beige-200">
            موضعك يُحفظ تلقائياً وتعود إليه لاحقاً
          </span>
          <button
            onClick={() => goPage(page + 1)}
            disabled={page >= totalPages}
            className="bg-cream-50 border border-beige-300 text-wood-700 font-bold rounded-xl px-4 py-2.5 disabled:opacity-40 flex items-center gap-2 text-sm"
          >
            الصفحة التالية
            <IconChevronLeft className="h-5 w-5" />
          </button>
        </div>

        {/* التنقل بين الفصول */}
        {(prevChapter || nextChapter) && (
          <div className="flex flex-wrap items-center justify-between gap-3 mt-3 max-w-3xl mx-auto">
            {prevChapter ? (
              <button
                onClick={() => goPage(prevChapter.page)}
                className="paper-bg border border-beige-300 rounded-xl px-4 py-3 text-right flex-1 min-w-[140px] hover:shadow"
              >
                <span className="block text-xs text-stone-500">الفصل السابق</span>
                <span className="block font-display font-bold text-wood-900 truncate">{prevChapter.title}</span>
              </button>
            ) : (
              <span className="flex-1" />
            )}
            <span className="font-display text-beige-100 text-sm">
              {page} من {totalPages || '—'}
            </span>
            {nextChapter ? (
              <button
                onClick={() => goPage(nextChapter.page)}
                className="paper-bg border border-beige-300 rounded-xl px-4 py-3 text-right flex-1 min-w-[140px] hover:shadow"
              >
                <span className="block text-xs text-stone-500">الفصل التالي</span>
                <span className="block font-display font-bold text-wood-900 truncate">{nextChapter.title}</span>
              </button>
            ) : (
              <span className="flex-1" />
            )}
          </div>
        )}

        <p className="text-center text-[11px] tracking-[0.35em] text-beige-200/70 mt-6">
          ZMIRALDA • THE READING ROOM
        </p>
      </div>
    </div>
  )
}
