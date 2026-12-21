import { useState } from 'react'
import { getUser, isLoggedIn } from '../lib/data.js'
import {
  IconBookOpen,
  IconBookmark,
  IconMenu,
  IconClose,
  IconWarning,
  LogoMark,
  Stars,
} from './Icons.jsx'

export function Header({ view, onNavigate, onLogout }) {
  const user = getUser()
  const loggedIn = isLoggedIn()
  const [menuOpen, setMenuOpen] = useState(false)

  const link = (v, label) => (
    <button
      key={v}
      onClick={() => {
        onNavigate(v)
        setMenuOpen(false)
      }}
      className={
        'rounded-full px-4 py-2 text-sm font-bold transition ' +
        (view === v
          ? 'bg-brass-500 text-wood-950'
          : 'text-beige-100 hover:bg-wood-700 hover:text-white')
      }
    >
      {label}
    </button>
  )

  return (
    <header className="wood-bg text-beige-100 shadow-lg sticky top-0 z-40 border-b border-brass-500/40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
        <button onClick={() => onNavigate('home')} className="flex items-center gap-3 shrink-0">
          <LogoMark className="h-11 w-11 shadow-md" />
          <span className="text-left leading-none">
            <span className="font-display block text-[26px] font-bold tracking-wide text-beige-100">
              Zmiralda
            </span>
            <span className="block text-[10px] font-bold tracking-[0.3em] text-brass-400 mt-1">
              ONLINE LIBRARY
            </span>
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-1">
          {link('home', 'الرئيسية')}
          {link('browse', 'تصفح الكتب')}
          {link('share', 'شارك ملخصك')}
          {link('mylist', 'قائمتي')}
          {link('admin', 'الإدارة')}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {loggedIn ? (
            <>
              <span className="text-sm text-beige-200">أهلاً، {user?.name || user?.email || 'قارئ'}</span>
              <button
                onClick={onLogout}
                className="rounded-full border border-brass-500 text-brass-400 px-4 py-2 text-sm font-bold hover:bg-wood-700"
              >
                تسجيل الخروج
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onNavigate('login')}
                className="rounded-full border border-brass-500 text-brass-400 px-4 py-2 text-sm font-bold hover:bg-wood-700"
              >
                تسجيل الدخول
              </button>
              <button
                onClick={() => onNavigate('register')}
                className="rounded-full bg-brass-500 text-wood-950 px-4 py-2 text-sm font-bold hover:bg-brass-400"
              >
                إنشاء حساب
              </button>
            </>
          )}
        </div>

        <button
          className="md:hidden p-2 text-beige-100"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="القائمة"
        >
          {menuOpen ? <IconClose className="h-6 w-6" /> : <IconMenu className="h-6 w-6" />}
        </button>
      </div>

      {menuOpen && (
        <nav className="md:hidden border-t border-wood-700 px-4 py-3 flex flex-col gap-2">
          {link('home', 'الرئيسية')}
          {link('browse', 'تصفح الكتب')}
          {link('share', 'شارك ملخصك')}
          {link('mylist', 'قائمتي')}
          {link('admin', 'الإدارة')}
          {loggedIn ? (
            <button
              onClick={() => {
                onLogout()
                setMenuOpen(false)
              }}
              className="rounded-full border border-brass-500 text-brass-400 px-4 py-2 text-sm font-bold text-right"
            >
              تسجيل الخروج ({user?.name || user?.email || 'قارئ'})
            </button>
          ) : (
            <>
              <button
                onClick={() => {
                  onNavigate('login')
                  setMenuOpen(false)
                }}
                className="rounded-full border border-brass-500 text-brass-400 px-4 py-2 text-sm font-bold text-right"
              >
                تسجيل الدخول
              </button>
              <button
                onClick={() => {
                  onNavigate('register')
                  setMenuOpen(false)
                }}
                className="rounded-full bg-brass-500 text-wood-950 px-4 py-2 text-sm font-bold text-right"
              >
                إنشاء حساب
              </button>
            </>
          )}
        </nav>
      )}
    </header>
  )
}

export function Footer({ onNavigate }) {
  return (
    <footer className="wood-bg text-beige-200 mt-12 border-t border-brass-500/40">
      <div className="max-w-6xl mx-auto px-4 py-8 grid gap-6 sm:grid-cols-3">
        <div>
          <p className="flex items-center gap-2 font-bold text-lg text-beige-100 mb-2">
            <LogoMark className="h-9 w-9" />
            <span className="font-display">Zmiralda</span>
          </p>
          <p className="text-sm leading-relaxed">
            مكتبة إلكترونية: الكتب ذات الملكية العامة تُقرأ كاملة مجاناً، والكتب الحديثة نعرض
            ملخصاتها فقط احتراماً لحقوق النشر.
          </p>
        </div>
        <div>
          <p className="font-bold text-beige-100 mb-2">تصفح</p>
          <ul className="text-sm space-y-1">
            <li>
              <button onClick={() => onNavigate('home')} className="hover:text-brass-400">
                الرئيسية
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('browse')} className="hover:text-brass-400">
                تصفح الكتب
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('share')} className="hover:text-brass-400">
                شارك ملخصك
              </button>
            </li>
            <li>
              <button onClick={() => onNavigate('mylist')} className="hover:text-brass-400">
                قائمتي المحفوظة
              </button>
            </li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-beige-100 mb-2">ملاحظة مهمة</p>
          <p className="text-sm leading-relaxed">
            لا نرفع أبداً ملفات الكتب الحديثة المحمية بحقوق النشر. ملخصات القرّاء تُراجَع قبل نشرها.
          </p>
        </div>
      </div>
      <p className="text-center text-xs text-beige-200/60 pb-6">
        Zmiralda — القراءة للجميع
      </p>
    </footer>
  )
}

export function BookCard({ book, onOpen, onRead }) {
  return (
    <article className="paper-bg rounded-xl shadow-sm border border-beige-200 overflow-hidden flex flex-col hover:shadow-lg transition">
      <button onClick={() => onOpen(book)} className="text-right flex-1 flex flex-col">
        <div className="book-cover h-44 flex flex-col items-center justify-center relative px-6 text-center">
          <IconBookOpen className="h-10 w-10 text-brass-400 mb-2" />
          <p className="font-display text-beige-100 text-lg leading-snug font-bold">{book.title}</p>
          <p className="text-beige-200/80 text-xs mt-1">{book.author}</p>
          <span className="absolute top-3 right-3 text-xs bg-brass-500 text-wood-950 font-bold rounded-full px-2.5 py-1">
            {book.publicDomain ? 'قراءة كاملة' : 'ملخص'}
          </span>
        </div>
        <div className="p-4 flex-1 flex flex-col w-full">
          <h3 className="font-display font-bold text-lg leading-snug">{book.title}</h3>
          <p className="text-sm text-stone-500 mb-1">{book.author}</p>
          <p className="text-xs text-stone-500 mb-2">
            {book.category || ''} {book.year ? '• ' + book.year : ''}
          </p>
          {book.rating ? (
            <p className="flex items-center gap-1.5 mb-2">
              <Stars rating={book.rating} />
              <span className="text-sm text-stone-500">({book.rating})</span>
            </p>
          ) : null}
          <p className="text-sm text-stone-600 line-clamp-3 flex-1">{book.summary}</p>
        </div>
      </button>
      <div className="p-4 pt-0">
        <button
          onClick={() => onRead(book)}
          className="w-full bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-4 py-2.5 flex items-center justify-center gap-2"
        >
          {book.publicDomain ? (
            <IconBookOpen className="h-5 w-5" />
          ) : (
            <IconBookmark className="h-5 w-5" />
          )}
          {book.publicDomain ? 'اقرأ الآن' : 'اقرأ الملخص'}
        </button>
      </div>
    </article>
  )
}

export function OfflineNotice({ apiUrl }) {
  return (
    <p className="bg-amber-100 border border-amber-300 text-amber-900 rounded-lg px-4 py-3 text-sm mb-4 flex items-start gap-2">
      <IconWarning className="h-5 w-5 shrink-0 mt-0.5" />
      <span>
        تعذّر الاتصال بالواجهة الخلفية ({apiUrl})، لذلك نعرض كتباً أولية محفوظة. أعد تشغيل الخادم
        لعرض كل الكتب.
      </span>
    </p>
  )
}
