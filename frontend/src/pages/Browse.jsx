import { useMemo, useState } from 'react'
import { CATEGORIES } from '../lib/data.js'
import { BookCard, OfflineNotice } from '../components/Layout.jsx'
import { IconSearch, IconClose } from '../components/Icons.jsx'

export default function Browse({ books, offline, apiUrl, initial, onOpen, onRead }) {
  const [query, setQuery] = useState(initial?.q || '')
  const [category, setCategory] = useState(initial?.category || 'الكل')
  const [type, setType] = useState('all') // all | full | summary
  const [minRating, setMinRating] = useState(0)
  const [yearFrom, setYearFrom] = useState('')
  const [yearTo, setYearTo] = useState('')

  const results = useMemo(() => {
    const q = query.trim()
    return books.filter((b) => {
      if (category !== 'الكل' && b.category !== category) return false
      if (type === 'full' && !b.publicDomain) return false
      if (type === 'summary' && b.publicDomain) return false
      if (minRating > 0 && Number(b.rating || 0) < minRating) return false
      if (yearFrom && b.year && b.year < Number(yearFrom)) return false
      if (yearTo && b.year && b.year > Number(yearTo)) return false
      if (q && !b.title.includes(q) && !(b.author || '').includes(q) && !(b.category || '').includes(q))
        return false
      return true
    })
  }, [books, query, category, type, minRating, yearFrom, yearTo])

  const reset = () => {
    setQuery('')
    setCategory('الكل')
    setType('all')
    setMinRating(0)
    setYearFrom('')
    setYearTo('')
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl font-bold mb-1">تصفح الكتب</h1>
      <p className="text-stone-500 mb-6">ابحث وصفِّ النتائج حسب التصنيف ونوع القراءة والتقييم والسنة.</p>
      {offline && <OfflineNotice apiUrl={apiUrl} />}

      <div className="grid gap-6 lg:grid-cols-[260px_1fr] items-start">
        {/* الشريط الجانبي للتصفية */}
        <aside className="paper-bg rounded-xl border border-beige-200 shadow-sm p-5 lg:sticky lg:top-20">
          <h2 className="font-display font-bold text-lg mb-4">تصفية النتائج</h2>

          <label className="block text-sm font-bold mb-1" htmlFor="browse-q">
            بحث
          </label>
          <div className="relative mb-4">
            <span className="absolute top-1/2 -translate-y-1/2 start-3 text-stone-400">
              <IconSearch className="h-4 w-4" />
            </span>
            <input
              id="browse-q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="عنوان أو مؤلف..."
              className="w-full rounded-lg border border-stone-300 bg-white ps-9 pe-3 py-2 focus:outline-none focus:ring-2 focus:ring-brass-500"
            />
          </div>

          <label className="block text-sm font-bold mb-1" htmlFor="browse-cat">
            التصنيف
          </label>
          <select
            id="browse-cat"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 mb-4 bg-white"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <p className="text-sm font-bold mb-2">نوع القراءة</p>
          <div className="space-y-2 mb-4 text-sm">
            {[
              ['all', 'الكل'],
              ['full', 'قراءة كاملة (ملكية عامة)'],
              ['summary', 'ملخصات فقط'],
            ].map(([v, label]) => (
              <label key={v} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="read-type"
                  checked={type === v}
                  onChange={() => setType(v)}
                  className="accent-amber-700"
                />
                {label}
              </label>
            ))}
          </div>

          <label className="block text-sm font-bold mb-1" htmlFor="browse-rating">
            أقل تقييم
          </label>
          <select
            id="browse-rating"
            value={minRating}
            onChange={(e) => setMinRating(Number(e.target.value))}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 mb-4 bg-white"
          >
            <option value={0}>أي تقييم</option>
            <option value={3}>3 نجوم فأكثر</option>
            <option value={4}>4 نجوم فأكثر</option>
            <option value={4.5}>4.5 نجوم فأكثر</option>
          </select>

          <p className="text-sm font-bold mb-2">سنة النشر</p>
          <div className="flex gap-2 mb-4">
            <input
              value={yearFrom}
              onChange={(e) => setYearFrom(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="من"
              inputMode="numeric"
              className="w-1/2 rounded-lg border border-stone-300 px-3 py-2 bg-white"
            />
            <input
              value={yearTo}
              onChange={(e) => setYearTo(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="إلى"
              inputMode="numeric"
              className="w-1/2 rounded-lg border border-stone-300 px-3 py-2 bg-white"
            />
          </div>

          <button
            onClick={reset}
            className="w-full border border-wood-500 text-wood-700 font-bold rounded-lg px-4 py-2 hover:bg-beige-100 flex items-center justify-center gap-2"
          >
            <IconClose className="h-4 w-4" />
            مسح كل التصفيات
          </button>
        </aside>

        {/* النتائج */}
        <div>
          <p className="text-sm text-stone-600 mb-4">
            {results.length} نتيجة {results.length === 1 ? '' : 'نتائج'}
          </p>
          {results.length === 0 ? (
            <p className="paper-bg border border-beige-200 rounded-xl p-6 text-center text-stone-500">
              لا توجد نتائج مطابقة لهذه التصفيات. جرّب توسيع البحث.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((book) => (
                <BookCard key={book.id} book={book} onOpen={onOpen} onRead={onRead} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
