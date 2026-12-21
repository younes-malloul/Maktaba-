// أدوات مشتركة: عنوان الواجهة الخلفية، بيانات أولية احتياطية،
 // إدارة الجلسة والقائمة المحفوظة، ودوال مساعدة للقراءة.
// لا يوجد هنا أي تجاوز لكلمة مرور، ولا أي بيانات دفع.

export const API = import.meta.env.VITE_API_URL || 'http://localhost:8080'

export const CATEGORIES = [
  'الكل',
  'رواية',
  'فلسفة سياسية',
  'تطوير الذات',
  'تاريخ',
  'علوم',
  'شعر وأدب',
  'دين وفكر',
  'أطفال',
]

// بيانات أولية مطابقة لملف data.sql في الواجهة الخلفية،
// تظهر فقط عندما تكون الواجهة الخلفية متوقفة، حتى تبقى المكتبة قابلة للتصفح.
export const SEED_BOOKS = [
  {
    id: 1,
    title: 'الأمير',
    author: 'نيكولو مكيافيلي',
    year: 1532,
    category: 'فلسفة سياسية',
    summary:
      'كتاب في فن الحكم والسياسة، يشرح كيف يصل الأمير إلى السلطة وكيف يحافظ عليها، بأمثلة من التاريخ الإيطالي.',
    publicDomain: true,
    fullText:
      'الفصل الأول: كم هي أنواع الإمارات، وبأي الطرق تُكتسب.\n\nإن جميع الدول وجميع الحكومات التي كان لها أو لها سلطان على البشر، كانت إما جمهوريات وإما إمارات. والإمارات إما وراثية، وإما جديدة. فالوراثية هي التي يحكمها أمير من أسرة قديمة، والجديدة هي التي تُكتسب حديثاً.\n\nالفصل الثاني: عن الإمارات الوراثية.\n\nإن حفظ الإمارة الوراثية أسهل من حفظ الإمارة الجديدة، لأن الأمير الوراثي يكفيه أن يحافظ على عادات أسلافه، وأن يتحمل بصبر ما يطرأ من حوادث.\n\nالفصل الثالث: عن الإمارات المختلطة.\n\nعندما تُضاف دولة جديدة إلى دولة قديمة، تنشأ صعوبات، لأن الناس يتوقعون من الحاكم الجديد أن يحسّن أحوالهم، فإذا خاب ظنهم ثاروا عليه.',
    buyLink: null,
    rating: 4.5,
    pdfUrl: null,
  },
  {
    id: 2,
    title: 'الإخوة كارامازوف',
    author: 'فيودور دوستويفسكي',
    year: 1880,
    category: 'رواية',
    summary:
      'رواية عن عائلة كارامازوف: الأب فاسد، والأبناء الثلاثة يمثلون العقل والإيمان والشهوة، وتدور حول جريمة قتل وسؤال: هل الله موجود؟',
    publicDomain: true,
    fullText:
      'الفصل الأول: أليكسي فيودوروفيتش كارامازوف كان الابن الثالث لمالك أرض في منطقتنا، فيودور بافلوفيتش كارامازوف.\n\nكان فيودور بافلوفيتش رجلاً يبدأ حياته فقيراً، ثم يصير فجأة من أصحاب الأملاك، لكنه لم يكن يحب أبناءه ولا يعتني بهم.\n\nالفصل الثاني: كان أليكسي مختلفاً عن إخوته، هادئاً ومؤمناً، وقد اختار أن يعيش في الدير، حيث وجد الشيخ زوسيما معلماً له.',
    buyLink: null,
    rating: 4.8,
    pdfUrl: null,
  },
  {
    id: 3,
    title: 'العادات الذرية',
    author: 'جيمس كلير',
    year: 2018,
    category: 'تطوير الذات',
    summary:
      'ملخص: التغيير الكبير يبدأ بعادات صغيرة. ركّز على هويتك، وعلى النظام لا على الهدف، واجعل العادة الجيدة واضحة وسهلة وممتعة.',
    publicDomain: false,
    fullText: null,
    buyLink: 'https://www.amazon.com/s?k=Atomic+Habits+James+Clear',
    rating: 4.7,
    pdfUrl: null,
  },
]

export async function fetchBooks() {
  const res = await fetch(API + '/api/books')
  if (!res.ok) throw new Error('تعذر تحميل الكتب من الخادم')
  const data = await res.json()
  return Array.isArray(data) ? data : []
}

// ---------- الجلسة (المصادقة) ----------
export function getToken() {
  try {
    return localStorage.getItem('zmiralda_token') || ''
  } catch {
    return ''
  }
}

export function getUser() {
  try {
    const raw = localStorage.getItem('zmiralda_user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function saveSession(token, user, remember) {
  try {
    localStorage.setItem('zmiralda_token', token)
    localStorage.setItem('zmiralda_user', JSON.stringify(user || {}))
    localStorage.setItem('zmiralda_remember', remember ? '1' : '0')
  } catch {
    // التخزين غير متاح؛ تبقى الجلسة لهذه الصفحة فقط
  }
}

export function clearSession() {
  try {
    localStorage.removeItem('zmiralda_token')
    localStorage.removeItem('zmiralda_user')
    localStorage.removeItem('zmiralda_remember')
  } catch {
    // لا شيء
  }
}

export function isLoggedIn() {
  return Boolean(getToken())
}

export function authHeaders() {
  const token = getToken()
  return token
    ? { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }
    : { 'Content-Type': 'application/json' }
}

// ---------- القائمة المحفوظة (محلياً) ----------
export function getSavedIds() {
  try {
    return JSON.parse(localStorage.getItem('zmiralda_saved') || '[]')
  } catch {
    return []
  }
}

export function isSaved(bookId) {
  return getSavedIds().includes(Number(bookId))
}

export function toggleSaved(bookId) {
  const ids = getSavedIds()
  const id = Number(bookId)
  const next = ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]
  try {
    localStorage.setItem('zmiralda_saved', JSON.stringify(next))
  } catch {
    // لا شيء
  }
  return next.includes(id)
}

// ---------- الملخصات المعلّقة (مسودات محلية عند تعطل الخادم) ----------
export function getPendingSummaries() {
  try {
    return JSON.parse(localStorage.getItem('zmiralda_pending_summaries') || '[]')
  } catch {
    return []
  }
}

export function addPendingSummary(item) {
  const list = getPendingSummaries()
  list.unshift({ ...item, id: 'local-' + Date.now(), status: 'pending', createdAt: new Date().toISOString() })
  try {
    localStorage.setItem('zmiralda_pending_summaries', JSON.stringify(list))
  } catch {
    // لا شيء
  }
  return list
}

export function removePendingSummary(id) {
  const list = getPendingSummaries().filter((s) => String(s.id) !== String(id))
  try {
    localStorage.setItem('zmiralda_pending_summaries', JSON.stringify(list))
  } catch {
    // لا شيء
  }
  return list
}

// ---------- عدّاد القراءات لنافذة الدعم ----------
export function nextReadCount() {
  try {
    const n = Number(localStorage.getItem('zmiralda_read_count') || 0) + 1
    localStorage.setItem('zmiralda_read_count', String(n))
    return n
  } catch {
    return 1
  }
}

export function readPositionKey(bookId) {
  return 'zmiralda_position_' + bookId
}
