import { useCallback, useEffect, useState } from 'react'
import SupportModal from './components/SupportModal.jsx'
import { getActiveSupportLink } from './supportLinks.js'
import { API, SEED_BOOKS, fetchBooks, nextReadCount, clearSession, saveSession } from './lib/data.js'
import { Header, Footer } from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import Browse from './pages/Browse.jsx'
import BookDetail from './pages/BookDetail.jsx'
import Reader from './pages/Reader.jsx'
import Auth from './pages/Auth.jsx'
import ShareSummary from './pages/ShareSummary.jsx'
import Admin from './pages/Admin.jsx'
import MyList from './pages/MyList.jsx'

// التوجيه بسيط عبر الهاش: #/home و #/browse و #/book/3 و #/reader/3
// و #/login و #/register و #/share و #/mylist و #/admin
const SUPPORT_EVERY = 4

function parseHash() {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [path, queryString] = raw.split('?')
  const parts = path.split('/').filter(Boolean)
  const params = {}
  if (queryString) {
    new URLSearchParams(queryString).forEach((v, k) => {
      params[k] = v
    })
  }
  if (parts.length === 0) return { view: 'home', params }
  if (parts[0] === 'book' && parts[1]) return { view: 'book', id: Number(parts[1]), params }
  if (parts[0] === 'reader' && parts[1]) return { view: 'reader', id: Number(parts[1]), params }
  const known = ['home', 'browse', 'login', 'register', 'share', 'mylist', 'admin']
  if (known.includes(parts[0])) return { view: parts[0], params }
  return { view: 'home', params }
}

export default function App() {
  const [route, setRoute] = useState(parseHash)
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)
  const [supportGate, setSupportGate] = useState(false)
  const [supportLink, setSupportLink] = useState(null)
  const [pendingRead, setPendingRead] = useState(null)
  const [authTick, setAuthTick] = useState(0)

  useEffect(() => {
    const onHash = () => setRoute(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  // صفحة ردّ جوجل: الخادم يعيد التوجيه إلى /auth/google#token=... (أو
  // #error=...) بعد تحقق جوجل. لا توجد صفحة مسار هنا — نقرأ الرمز من
  // الهاش مباشرة، نحفظ الجلسة، ثم نعود إلى الرئيسية. الرمز نفسه لا
  // يُرسل إلى أي خادم آخر، وحمولة JWT تُقرأ محلياً للاسم والبريد فقط.
  useEffect(() => {
    if (window.location.pathname !== '/auth/google') return
    const frag = new URLSearchParams(window.location.hash.replace(/^#/, ''))
    const token = frag.get('token')
    if (token) {
      let user = {}
      try {
        const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
        user = { name: payload.name || payload.email || '', email: payload.email || '' }
      } catch {
        // حمولة غير قابلة للقراءة — تُحفظ الجلسة بالرمز وحده
      }
      saveSession(token, user, true)
      window.history.replaceState(null, '', '#/home')
      setRoute({ view: 'home', params: {} })
      setAuthTick((t) => t + 1)
    } else {
      try { sessionStorage.setItem('zmiralda_google_error', '1') } catch { /* لا شيء */ }
      window.history.replaceState(null, '', '#/login')
      setRoute({ view: 'login', params: {} })
    }
  }, [])

  useEffect(() => {
    fetchBooks()
      .then((data) => {
        setBooks(data.length ? data : SEED_BOOKS)
        setOffline(data.length === 0)
      })
      .catch(() => {
        setBooks(SEED_BOOKS)
        setOffline(true)
      })
      .finally(() => setLoading(false))
  }, [])

  const navigate = useCallback((view, params) => {
    let hash = '#/' + view
    if (params) {
      const qs = new URLSearchParams()
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') qs.set(k, String(v))
      })
      const s = qs.toString()
      if (s) hash += '?' + s
    }
    window.location.hash = hash
    window.scrollTo(0, 0)
  }, [])

  const openBook = useCallback((book) => {
    window.location.hash = '#/book/' + book.id
    window.scrollTo(0, 0)
  }, [])

  // نافذة الدعم المقفلة — المنطق كما كان بالضبط:
  // القراءات 1 و2 و3 مجانية، والقراءة 4 (ثم 8، 12...) تظهر النافذة
  // فقط إن وُجد رابط دعم نشط. لا زر متابعة ولا زر إغلاق حتى يضغط
  // القارئ على "شاهد إعلاناً لدعمنا". الخروج الوحيد: العودة إلى القائمة.
  // روابط الدعم النشطة تُقرأ من الخادم أولاً (/api/support-links — نفس
  // المصدر الذي تديره صفحة الإدارة)، لأن رابطاً يضيفه المسؤول من لوحة
  // الإدارة يجب أن يقفل القراءة الرابعة فعلاً. إن تعذّر الوصول إلى
  // الخادم، نعود إلى القائمة المحلية في supportLinks.js. وإن لم يوجد
  // رابط نشط في أي مصدر، تبقى القراءة مجانية ولا يظهر القفل أبداً.
  const requestRead = useCallback(async (book) => {
    const count = nextReadCount()
    if (count % SUPPORT_EVERY === 0) {
      let link = null
      try {
        const res = await fetch(API + '/api/support-links')
        if (res.ok) {
          const links = await res.json()
          const active = Array.isArray(links) ? links.filter((l) => l.active && l.url) : []
          if (active.length > 0) link = active[Math.floor(Math.random() * active.length)]
        }
      } catch {
        // الخادم لا يرد — نستعمل القائمة المحلية أدناه
      }
      if (!link) link = getActiveSupportLink()
      if (link) {
        setSupportLink(link)
        setPendingRead(book)
        setSupportGate(true)
        return
      }
    }
    window.location.hash = '#/reader/' + book.id
    window.scrollTo(0, 0)
  }, [])

  const handleContinue = () => {
    setSupportGate(false)
    const book = pendingRead
    setPendingRead(null)
    if (book) {
      window.location.hash = '#/reader/' + book.id
      window.scrollTo(0, 0)
    }
  }

  const handleBackToList = () => {
    setSupportGate(false)
    setPendingRead(null)
    window.location.hash = '#/home'
  }

  const handleLogout = () => {
    clearSession()
    setAuthTick((t) => t + 1)
    navigate('home')
  }

  const selectedBook =
    route.view === 'book' || route.view === 'reader'
      ? books.find((b) => Number(b.id) === Number(route.id)) || null
      : null

  return (
    <div key={authTick} className="min-h-screen bg-cream-50 text-stone-800 flex flex-col">
      <Header view={route.view} onNavigate={navigate} onLogout={handleLogout} />

      <main className="flex-1">
        {loading && (
          <p className="max-w-6xl mx-auto px-4 py-10 text-stone-500">جارٍ تحميل الكتب...</p>
        )}

        {!loading && route.view === 'home' && (
          <Home
            books={books}
            offline={offline}
            onOpen={openBook}
            onRead={requestRead}
            onNavigate={navigate}
          />
        )}

        {!loading && route.view === 'browse' && (
          <Browse
            books={books}
            offline={offline}
            initial={{ q: route.params.q, category: route.params.category }}
            onOpen={openBook}
            onRead={requestRead}
          />
        )}

        {!loading && route.view === 'book' && selectedBook && (
          <BookDetail
            book={selectedBook}
            books={books}
            onBack={() => navigate('home')}
            onRead={requestRead}
            onOpen={openBook}
            onNavigate={navigate}
          />
        )}

        {!loading && route.view === 'book' && !selectedBook && (
          <div className="max-w-3xl mx-auto px-4 py-10 text-center">
            <p className="text-stone-500 mb-4">هذا الكتاب غير موجود.</p>
            <button
              onClick={() => navigate('home')}
              className="bg-wood-700 text-white font-bold rounded-lg px-5 py-2.5"
            >
              العودة إلى الرئيسية
            </button>
          </div>
        )}

        {!loading && route.view === 'reader' && selectedBook && (
          <Reader book={selectedBook} onBack={() => openBook(selectedBook)} onOpenBook={openBook} />
        )}

        {/* رابط قارئ لكتاب غير موجود (حُذف أو معرّف خاطئ): صفحة فارغة
            سابقاً بلا أي تفسير، والآن رسالة وزر عودة مثل صفحة الكتاب. */}
        {!loading && route.view === 'reader' && !selectedBook && (
          <div className="max-w-3xl mx-auto px-4 py-10 text-center">
            <p className="text-stone-500 mb-4">هذا الكتاب غير موجود.</p>
            <button
              onClick={() => navigate('home')}
              className="bg-wood-700 text-white font-bold rounded-lg px-5 py-2.5"
            >
              العودة إلى الرئيسية
            </button>
          </div>
        )}

        {route.view === 'login' && (
          <Auth mode="login" onNavigate={navigate} onSuccess={() => navigate('home')} />
        )}
        {route.view === 'register' && (
          <Auth mode="register" onNavigate={navigate} onSuccess={() => navigate('home')} />
        )}

        {route.view === 'share' && (
          <ShareSummary
            books={books}
            initialBookId={route.params.bookId}
            onNavigate={navigate}
          />
        )}

        {route.view === 'mylist' && (
          <MyList books={books} onOpen={openBook} onRead={requestRead} onNavigate={navigate} />
        )}

        {route.view === 'admin' && (
          <Admin books={books} onBooksChange={setBooks} onNavigate={navigate} />
        )}
      </main>

      <Footer onNavigate={navigate} />

      {/* نافذة الدعم المقفلة: لا زر متابعة ولا زر إغلاق،
          حتى يضغط القارئ على زر مشاهدة الإعلان. */}
      {supportGate && supportLink && (
        <SupportModal
          link={supportLink}
          onContinue={handleContinue}
          onBackToList={handleBackToList}
        />
      )}
    </div>
  )
}
