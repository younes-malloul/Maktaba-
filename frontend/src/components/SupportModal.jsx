import { useState } from 'react'
import { IconLock, IconPlay, IconArrowBack, IconArrowForward, IconWarning } from './Icons.jsx'

// نافذة الدعم المؤقتة — النسخة المقفلة، كما طلب يونس.
// المنطق بالضبط:
// 1) عند الظهور، لا يوجد زر "متابعة القراءة" ولا زر إغلاق X.
//    يوجد زر واحد فقط: "شاهد إعلاناً لدعمنا".
// 2) هذا الزر يفتح رابط الدعم في تبويب جديد، وصفحة الكتاب تبقى مفتوحة.
// 3) بعد النقر على زر المشاهدة فقط، يظهر زر "متابعة القراءة".
//    لا نستطيع التحقق هل شاهد الإعلان فعلاً أم أغلق التبويب،
//    فالشبكة تحسب النقرة فقط — والنقرة هي الدعم.
// 4) إذا منع المتصفح فتح التبويب الجديد، لا يظهر زر المتابعة،
//    وتظهر رسالة تطلب السماح بالنوافذ المنبثقة.
// 5) يوجد رابط صغير واحد للخروج: "العودة إلى قائمة الكتب"،
//    وهو ليس تجاوزاً، بل خروج من هذا الكتاب دون قراءته.

export default function SupportModal({ link, onContinue, onBackToList }) {
  const [supported, setSupported] = useState(false)
  const [blocked, setBlocked] = useState(false)

  const handleWatch = () => {
    const win = window.open(link.url, '_blank', 'noopener,noreferrer')
    if (!win) {
      setBlocked(true)
      return
    }
    setBlocked(false)
    setSupported(true)
    try {
      const key = `zmiralda_support_clicks:${link.name}`
      const n = Number(localStorage.getItem(key) || 0) + 1
      localStorage.setItem(key, String(n))
    } catch {
      // التخزين المحلي غير متاح، لا مشكلة — الدعم تم بالنقرة نفسها
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-wood-950/80 px-4">
      <div className="w-full max-w-md rounded-2xl paper-bg border-2 border-brass-500 p-6 text-center shadow-2xl">
        <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-wood-900 text-brass-400">
          <IconLock className="h-7 w-7" />
        </span>
        <h2 className="font-display text-2xl font-bold mb-2">ادعم Zmiralda لتبقى القراءة مجانية</h2>
        <p className="leading-relaxed mb-4 text-stone-600">
          شاهد إعلاناً قصيراً لمتابعة القراءة. يفتح في تبويب جديد،
          وكتابك يبقى مفتوحاً هنا.
        </p>

        {!supported ? (
          <>
            <button
              onClick={handleWatch}
              className="w-full bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-3 flex items-center justify-center gap-2"
            >
              <IconPlay className="h-5 w-5" />
              شاهد إعلاناً لدعمنا
            </button>
            <p className="mt-3 text-sm text-stone-500 flex items-center justify-center gap-1.5">
              <IconLock className="h-4 w-4 shrink-0" />
              زر «متابعة القراءة» مقفل، وسيظهر بعد أن تضغط على زر المشاهدة.
            </p>
            {blocked && (
              <p className="mt-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2 text-right">
                <IconWarning className="h-5 w-5 shrink-0" />
                <span>
                  لم يفتح الرابط — اسمح بالنوافذ المنبثقة في متصفحك،
                  ثم اضغط على زر المشاهدة مرة أخرى.
                </span>
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-green-800 font-bold mb-3">
              شكراً لدعمك! يمكنك الآن متابعة القراءة.
            </p>
            <button
              onClick={onContinue}
              className="w-full bg-wood-700 hover:bg-wood-800 text-white font-bold rounded-lg px-5 py-3 flex items-center justify-center gap-2"
            >
              متابعة القراءة
              <IconArrowForward className="h-5 w-5" />
            </button>
          </>
        )}

        <p className="mt-4 text-xs text-stone-400">
          تظهر هذه النافذة مرة كل 4 كتب. شكراً لدعمك مكتبتنا المجانية.
        </p>
        <button
          onClick={onBackToList}
          className="mt-3 text-sm text-wood-700 underline flex items-center gap-1 mx-auto"
        >
          <IconArrowBack className="h-4 w-4" />
          العودة إلى قائمة الكتب دون قراءة هذا الكتاب
        </button>
      </div>
    </div>
  )
}
