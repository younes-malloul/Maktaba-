import { useState } from 'react'
import { getSavedIds, toggleSaved } from '../lib/data.js'
import { BookCard } from '../components/Layout.jsx'
import { IconBookmark, IconClose, IconArrowForward } from '../components/Icons.jsx'

export default function MyList({ books, onOpen, onRead, onNavigate }) {
  const [, setTick] = useState(0)
  const savedIds = getSavedIds()
  const savedBooks = books.filter((b) => savedIds.includes(Number(b.id)))

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="font-display text-3xl font-bold mb-1">قائمتي المحفوظة</h1>
      <p className="text-stone-500 mb-6">الكتب التي حفظتها لتقرأها لاحقاً — محفوظة على جهازك.</p>
      {savedBooks.length === 0 ? (
        <div className="paper-bg border border-beige-200 rounded-xl p-8 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-wood-900 text-brass-400">
            <IconBookmark className="h-7 w-7" />
          </span>
          <p className="text-stone-600 mb-4">قائمتك فارغة بعد. احفظ كتاباً من صفحة تفاصيله ليظهر هنا.</p>
          <button
            onClick={() => onNavigate('browse')}
            className="bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-2.5 inline-flex items-center gap-2"
          >
            تصفح الكتب
            <IconArrowForward className="h-5 w-5" />
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {savedBooks.map((book) => (
            <div key={book.id} className="relative">
              <BookCard book={book} onOpen={onOpen} onRead={onRead} />
              <button
                onClick={() => {
                  toggleSaved(book.id)
                  setTick((t) => t + 1)
                }}
                className="absolute top-2 left-2 bg-white/90 text-red-700 text-xs font-bold rounded-full px-3 py-1.5 shadow flex items-center gap-1"
              >
                <IconClose className="h-3.5 w-3.5" />
                إزالة من القائمة
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
