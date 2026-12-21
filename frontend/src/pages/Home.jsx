import { useState } from 'react'
import { CATEGORIES } from '../lib/data.js'
import { BookCard, OfflineNotice } from '../components/Layout.jsx'
import { IconSearch, IconArrowForward, IconBookOpen, IconQuote, Ornament } from '../components/Icons.jsx'

export default function Home({ books, offline, apiUrl, onOpen, onRead, onNavigate }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('الكل')

  const featured = books.filter((b) => {
    const inCategory = category === 'الكل' || b.category === category
    const q = query.trim()
    const inQuery =
      !q || b.title.includes(q) || (b.author || '').includes(q) || (b.category || '').includes(q)
    return inCategory && inQuery
  })

  const goSearch = () => {
    onNavigate('browse', query ? { q: query, category } : { category })
  }

  return (
    <div>
      {/* قسم البطل: مكتبة خشبية دافئة على طراز Folio */}
      <section className="wood-shelf text-beige-100 overflow-hidden">
        <div className="max-w-6xl mx-auto px-4 py-12 md:py-16">
          <div className="flex flex-col md:flex-row items-center gap-10">
            <div className="flex-1 w-full min-w-0 text-center md:text-right">
              <p className="text-xs font-bold tracking-[0.35em] text-brass-400 mb-3">
                — أهلاً بك في ZMIRALDA —
              </p>
              <h1 className="font-display text-4xl md:text-5xl font-bold leading-snug mb-4">
                عالم من الكتب،
                <span className="text-brass-400 block md:inline"> في متناول يدك</span>
              </h1>
              <Ornament className="my-4 md:justify-start" />
              <p className="text-beige-200 leading-relaxed mb-7 max-w-xl mx-auto md:mx-0">
                اقرأ كلاسيكيات الملكية العامة كاملة ومجاناً، واكتشف ملخصات الكتب الحديثة، وشارك
                ملخصك مع القرّاء بعد مراجعته.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  goSearch()
                }}
                className="flex gap-2 max-w-lg mx-auto md:mx-0 bg-cream-50 rounded-full p-1.5 shadow-xl"
              >
                <span className="flex items-center ps-3 text-wood-500">
                  <IconSearch className="h-5 w-5" />
                </span>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن كتاب أو مؤلف..."
                  aria-label="ابحث عن كتاب أو مؤلف"
                  className="flex-1 min-w-0 bg-transparent text-wood-950 px-2 py-2.5 focus:outline-none placeholder:text-stone-400"
                />
                <button
                  type="submit"
                  className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-full px-6 py-2.5 shrink-0"
                >
                  بحث
                </button>
              </form>
              <div className="flex flex-wrap justify-center md:justify-start gap-x-6 gap-y-2 mt-6 text-sm text-beige-200">
                <span className="flex items-center gap-1.5">
                  <IconBookOpen className="h-4 w-4 text-brass-400" />
                  {books.length} كتاب في المكتبة
                </span>
                <span>قراءة كاملة وملخصات</span>
                <span>كتب جديدة كل أسبوع</span>
              </div>
            </div>
            {/* رف كتب خشبي */}
            <div className="w-full max-w-sm shrink-0">
              <div className="bg-wood-800/80 rounded-xl p-4 border border-brass-500/40 shadow-2xl">
                <div className="flex items-end gap-1.5 h-28">
                  {['#8B5E3C', '#C9A227', '#5C3A21', '#A67C52', '#3B2314', '#C9A227', '#8B5E3C', '#6F4A2C'].map(
                    (color, i) => (
                      <div
                        key={i}
                        className="flex-1 rounded-t-md border border-black/20"
                        style={{ backgroundColor: color, height: 70 + ((i * 13) % 40) + 'px' }}
                      />
                    )
                  )}
                </div>
                <div className="h-3 bg-wood-500 rounded mt-1" />
                <p className="text-center text-sm text-beige-200 mt-3">
                  {books.length} كتاب في المكتبة — قراءة كاملة وملخصات
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {offline && <OfflineNotice apiUrl={apiUrl} />}

        {/* تصنيفات */}
        <h2 className="font-display text-2xl font-bold mb-1">تصفح حسب التصنيف</h2>
        <p className="text-stone-500 mb-4">اختر تصنيفاً لعرض كتبه</p>
        <div className="flex flex-wrap gap-2 mb-10">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={
                'rounded-full px-4 py-2 text-sm font-bold border transition ' +
                (category === c
                  ? 'bg-wood-700 text-white border-wood-700'
                  : 'bg-white text-wood-700 border-wood-300 hover:border-wood-500')
              }
            >
              {c}
            </button>
          ))}
        </div>

        <h2 className="font-display text-2xl font-bold mb-1">كتب مميزة</h2>
        <p className="text-stone-500 mb-6">
          {featured.length} كتاب {category !== 'الكل' ? 'في تصنيف «' + category + '»' : ''}
        </p>

        {featured.length === 0 ? (
          <p className="text-stone-500 paper-bg border border-beige-200 rounded-xl p-6 text-center">
            لا توجد نتائج مطابقة. جرّب كلمة بحث أخرى أو تصنيفاً آخر.
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((book) => (
              <BookCard key={book.id} book={book} onOpen={onOpen} onRead={onRead} />
            ))}
          </div>
        )}

        <div className="text-center mt-10">
          <button
            onClick={() => onNavigate('browse')}
            className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-6 py-3 inline-flex items-center gap-2"
          >
            تصفح كل الكتب
            <IconArrowForward className="h-5 w-5" />
          </button>
        </div>

        {/* اقتباس + مجموعة الشهر */}
        <div className="grid gap-5 md:grid-cols-2 mt-12">
          <figure className="paper-bg rounded-2xl border border-beige-200 p-6 flex flex-col justify-center">
            <IconQuote className="h-8 w-8 text-brass-500 mb-3" />
            <blockquote className="font-display text-xl leading-relaxed text-wood-900">
              «القارئ يعيش ألف حياة قبل أن يموت.»
            </blockquote>
            <figcaption className="text-sm text-stone-500 mt-3">— جورج ر. ر. مارتن</figcaption>
          </figure>
          <div className="wood-bg rounded-2xl p-6 text-beige-100 flex flex-col justify-center">
            <p className="text-xs font-bold tracking-[0.3em] text-brass-400 mb-2">
              مجموعة الشهر
            </p>
            <h3 className="font-display text-2xl font-bold mb-2">كلاسيكيات الأدب العربي</h3>
            <p className="text-beige-200 text-sm leading-relaxed mb-4">
              قصص خالدة من نجيب محفوظ وطه حسين وغيرهما — اقرأها كاملة مجاناً.
            </p>
            <button
              onClick={() => onNavigate('browse', { category: 'رواية' })}
              className="self-start bg-brass-500 hover:bg-brass-400 text-wood-950 font-bold rounded-full px-5 py-2.5 text-sm inline-flex items-center gap-2"
            >
              استكشف المجموعة
              <IconArrowForward className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
