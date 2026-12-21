// روابط الدعم (Direct Links) — SmartLink من Monetag أو Direct Link من Adsterra.
// المصدر الأول للروابط هو الخادم (/api/support-links) الذي تديره صفحة
// الإدارة؛ هذه القائمة المحلية احتياط فقط إن تعذّر الوصول إلى الخادم.
// إن كانت القائمتان فارغتين أو كل الروابط غير نشطة، لن تظهر نافذة
// الدعم أبداً، وتبقى القراءة مجانية — حتى لا يُحبس القارئ بلا رابط.
// مثال (بدّله برابطك الحقيقي):
// { name: 'Monetag — كتب', url: 'https://example.com/your-smartlink', category: 'Books', active: true }

export const SUPPORT_LINKS = [
  // أضف روابطك هنا، مثال:
  // { name: 'Monetag — كتب', url: 'https://otieu.com/4/XXXXXXX', category: 'Books', active: true },
]

export function getActiveSupportLink() {
  const active = SUPPORT_LINKS.filter((l) => l.active && l.url)
  if (active.length === 0) return null
  // تناوب عشوائي بين الروابط النشطة فقط
  return active[Math.floor(Math.random() * active.length)]
}
