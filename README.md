# موقع الكتب — هيكل المشروع

موقع كتب عربي: ملخصات للكتب الحديثة، وقراءة كاملة للكتب ذات الملكية العامة.
مقسّم إلى ثلاث قطع مجانية، كل قطعة في أفضل مكان لها:

| القطعة | التقنية | الاستضافة المجانية | النطاق الفرعي |
|---|---|---|---|
| الواجهة الأمامية | React + Vite + Tailwind | Vercel | `books-younes.vercel.app` |
| الواجهة الخلفية | Spring Boot 3 + Java 17 | Render (خطة Free) | `books-api.onrender.com` |
| قاعدة البيانات | MySQL (متوافقة عبر TiDB Cloud) | TiDB Cloud Starter | عنوان اتصال خاص |

## بنية المجلدات

```
books-site/
├── frontend/                 # React + Vite + Tailwind
│   ├── src/App.jsx           # قائمة الكتب + البحث + صفحة التفاصيل
│   ├── src/main.jsx
│   ├── src/index.css
│   ├── index.html            # عربي RTL
│   └── .env.example          # VITE_API_URL
├── backend/                  # Spring Boot
│   ├── src/main/java/com/books/api/
│   │   ├── BooksApiApplication.java
│   │   ├── model/Book.java            # جدول books (+pdfPath)
│   │   ├── model/User.java            # جدول users (دور USER/ADMIN)
│   │   ├── model/UserSummary.java     # جدول user_summaries
│   │   ├── repository/BookRepository.java
│   │   ├── repository/UserRepository.java
│   │   ├── repository/UserSummaryRepository.java
│   │   ├── controller/AuthController.java     # /api/auth/*
│   │   ├── controller/BookController.java     # /api/books (+إدارة وPDF)
│   │   ├── controller/SummaryController.java  # ملخصات القرّاء والمراجعة
│   │   ├── controller/SupportLinkController.java
│   │   ├── security/JwtService.java   # رموز JWT (السرّ من JWT_SECRET)
│   │   ├── security/AuthFilter.java   # قراءة رمز Bearer
│   │   ├── storage/PdfStorage.java    # تجريد تخزين PDF
│   │   └── config/CorsConfig.java     # يسمح فقط للواجهة الأمامية
│   ├── src/main/resources/
│   │   ├── application.properties     # كل الأسرار من متغيرات البيئة
│   │   └── data.sql                   # 3 كتب أولية
│   ├── Dockerfile              # بناء متعدد المراحل لـ Render
│   └── pom.xml
├── render.yaml               # نشر تلقائي على Render
└── README.md
```

## واجهة برمجة التطبيقات (API)

عامة (بلا تسجيل دخول):
- `GET /api/books` — كل الكتب، أو مع `?q=بحث`
- `GET /api/books/{id}` — كتاب واحد
- `GET /api/books/{id}/summaries` — ملخصات الكتاب المعتمدة فقط
- `GET /api/books/{id}/pdf` — تنزيل ملف PDF لكتاب ملكية عامة (إن وُجد ملف)
- `GET /api/summaries/approved?bookId=` — الملخصات المعتمدة لكتاب
- `GET /api/support-links` — روابط الدعم النشطة فقط

المصادقة:
- `POST /api/auth/register` — تسجيل حساب (الدور دائماً USER)
- `POST /api/auth/login` — بالبريد الإلكتروني، أو باسم `admin` لحساب المسؤول؛ يعيد رمز JWT
- `POST /api/auth/change-password` — تغيير كلمة السر (إدارة فقط ADMIN، مع كلمة السر الحالية، الجديدة 8 أحرف فأكثر)
- `GET /api/books/{id}/pdf` — تنزيل ملف PDF لكتاب ملكية عامة (إن وُجد ملف)

للقرّاء المسجَّلين:
- `POST /api/summaries` — إرسال ملخص (نص 20–2000 حرف، تقييم 1–5)، يبقى بانتظار المراجعة

للإدارة فقط (دور ADMIN، مع رمز `Authorization: Bearer <token>`):
- `POST /api/books` — `PUT /api/books/{id}` — `DELETE /api/books/{id}`
- `POST /api/books/{id}/pdf` — رفع PDF (ملكية عامة فقط، PDF فقط، حتى 20 ميغابايت)
- `GET /api/admin/summaries` — كل الملخصات، مع `?status=PENDING|APPROVED|REJECTED`
- `PUT /api/admin/summaries/{id}` — قبول ملخص أو رفضه
- `POST /api/support-links` — `PUT /api/support-links/{id}` — `DELETE /api/support-links/{id}`
- `GET /api/support-links/all` — كل روابط الدعم

حقل `publicDomain` يحدد القاعدة القانونية: `true` يعني قراءة كاملة
(ملكية عامة مثل الأمير وكارامازوف)، و`false` يعني ملخص فقط
(كتب حديثة محمية بحقوق النشر، مثل العادات الذرية).
الواجهة الخلفية ترفض أي نص كامل أو ملف PDF لكتاب غير ملكية عامة،
وتمسح نصه وملفه إن تحوّل لاحقاً إلى كتاب محمي.

## حساب المسؤول

عند أول إقلاع يُنشأ حساب المسؤول الوحيد تلقائياً:
البريد/الاسم `admin`، وكلمة السر الأولية من متغير البيئة
`ADMIN_INITIAL_PASSWORD`، والقيمة المؤقتة إن لم يُضبط هي `admin`.

**غيّر كلمة السر فوراً بعد أول تسجيل دخول**، من صفحة إعدادات
المسؤول في لوحة الإدارة (`POST /api/auth/change-password`)، ولا
تترك كلمة السر الافتراضية في موقع منشور. كلمة السر تُخزَّن في
قاعدة البيانات كتجزئة BCrypt فقط، ولا تظهر أبداً في أي ملف.

## الأمان

- كلمات السر تُخزَّن فقط كتجزئة BCrypt، ولا تُعاد تجزئة كلمة السر
  في أي رد من الواجهة (الردود تستخدم `UserDto` بلا حقل كلمة سر).
- المصادقة برموز JWT (مكتبة jjwt)، موقَّعة بسرّ من متغير البيئة
  `JWT_SECRET` فقط — لا سرّ في الكود. إن لم يُضبط المتغير، يولّد
  التطبيق سراً عشوائياً عند كل إقلاع (تطوير فقط): الرموز تصبح غير
  صالحة بعد كل إعادة تشغيل، وهذا مقصود. في الإنتاج اضبط
  `JWT_SECRET` بسرّ طويل عشوائي (مثال: ناتج `openssl rand -hex 32`)؛
  `render.yaml` يولّد قيمة تلقائياً عند أول نشر.
- التسجيل لا يسمح أبداً بإنشاء حساب ADMIN؛ الدور في التسجيل دائماً USER.
- كل نقاط النهاية الإدارية تتحقق من الدور (ADMIN فقط): الكتب
  (إنشاء/تعديل/حذف)، رفع PDF، مراجعة الملخصات، وروابط الدعم.
- CORS يسمح فقط لرابط الواجهة الأمامية من `FRONTEND_URL`، لا `*` أبداً.
- ترويسات أمان على كل رد: `X-Content-Type-Options: nosniff`،
  و`X-Frame-Options: DENY`، و`Referrer-Policy: no-referrer`،
  وسياسة أمان محتوى أساسية.
- كل المدخلات تُتحقق منها (البريد، طول كلمة السر 8 أحرف فأكثر،
  نص الملخص 20–2000 حرف، التقييم 1–5، السنة، روابط http(s) فقط).
- كل الاستعلامات عبر JPA فقط، بلا أي تركيب نصي لاستعلامات SQL.
- رفع PDF: للكتب ذات الملكية العامة فقط، نوع `application/pdf`
  فقط (مع فحص بصمة `%PDF` في الملف نفسه)، وحتى 20 ميغابايت،
  ويُخزَّن باسم عشوائي خارج شجرة الكود في المجلد المحدد بـ
  `PDF_STORAGE_DIR` (الافتراضي `./uploads`).
- **ملفات PDF ونظام ملفات Render المؤقت:** الخطة المجانية في
  Render تمسح نظام الملفات عند كل إعادة نشر أو إعادة تشغيل،
  فأي PDF يُرفع إلى القرص المحلي قد يضيع. في الإنتاج يجب استخدام
  تخزين خارجي مثل Supabase Storage؛ يوجد خطّاف جاهز في
  `storage/SupabasePdfStorage.java` يشرح الخطوات (متغيرات
  `SUPABASE_URL` و`SUPABASE_SERVICE_ROLE_KEY` و`SUPABASE_BUCKET`).
- لا أسرار في الكود ولا في ملفات `.env` ملتزَم بها؛ كل الأسرار
  في متغيرات البيئة، وملف `backend/.env.example` فيه أمثلة فقط.

## التشغيل محليًا

```bash
# 1) قاعدة البيانات: أنشئ نسخة Starter مجانية في TiDB Cloud
#    وخذ منها: عنوان الاتصال، اسم المستخدم، كلمة السر

# 2) الواجهة الخلفية
cd backend
export DB_URL='jdbc:mysql://...:4000/test?sslMode=VERIFY_IDENTITY&useSSL=true'
export DB_USERNAME='xxxx.root'
export DB_PASSWORD='...'
./mvnw spring-boot:run        # أو: mvn spring-boot:run

# 3) الواجهة الأمامية
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:8080
npm install
npm run dev                   # http://localhost:5173
```

## النشر خطوة بخطوة

### 1) قاعدة البيانات — TiDB Cloud (مجاني، دون بطاقة)
1. سجّل في tidbcloud.com واختر خطة Starter.
2. أنشئ قاعدة بيانات، وخذ من صفحة الاتصال: Host وPort وUsername وPassword.
3. عنوان JDBC يكون بهذا الشكل:
   `jdbc:mysql://HOST:4000/test?sslMode=VERIFY_IDENTITY&useSSL=true`
4. فعّل TLS، فهو إجباري في TiDB.

### 2) الواجهة الخلفية — Render (مجاني)
1. ارفع هذا المشروع إلى GitHub.
2. في Render اختر New → Web Service → اربط المستودع.
3. اختر Docker، وسيقرأ Render ملف `render.yaml` تلقائيًا.
4. أضف متغيرات البيئة: `DB_URL` و`DB_USERNAME` و`DB_PASSWORD`
   و`FRONTEND_URL=https://books-younes.vercel.app`، و`JWT_SECRET`
   (يولّده `render.yaml` تلقائياً)، و`ADMIN_INITIAL_PASSWORD`
   (كلمة السر الأولية للمسؤول — غيّرها فوراً بعد أول دخول).
5. انتظر أول بناء، ثم جرّب: `https://books-api.onrender.com/api/books`
6. ملاحظة: الخطة المجانية تنام بعد 15 دقيقة دون زيارات،
   وأول طلب بعد النوم يأخذ نحو دقيقة.

### 3) الواجهة الأمامية — Vercel (مجاني)
1. في Vercel اختر Add New → Project → اربط المستودع نفسه.
2. حدد Root Directory على `frontend`.
3. أضف متغير البيئة: `VITE_API_URL=https://books-api.onrender.com`.
4. انشر، وسيكون موقعك على `books-younes.vercel.app`.

## الربح دون دومين مملوك — التسويق بالعمولة

لا توجد مساحات إعلانية محجوزة في الموقع حالياً، بقرار من يونس:
سيبقى الموقع على دومين مجاني مؤقتاً لاختبار انتشاره، ثم يشتري دوميناً
رخيصاً لاحقاً، وعندها فقط نعيد إضافة AdSense في دقائق.

الربح الحالي يعتمد على روابط الشراء بالعمولة، وهي لا تحتاج دوميناً مملوكاً:
- حقل `buyLink` في جدول الكتب (نموذج `Book.java`)، يظهر زر
  «اشترِ الكتاب من أمازون» في صفحة الكتاب الحديث فقط، مع إفصاح واضح
  أن الرابط بالعمولة. مثال في `data.sql`: العادات الذرية.
- في لوحة الإدارة: حقل رابط أمازون / المتجر + رمز التسويق بالعمولة،
  للكتب الحديثة فقط.
- Amazon Associates يقبل موقعاً أو حساباً عاماً على TikTok أو YouTube
  أو Instagram، ويشترط عموماً 3 مبيعات مؤهلة خلال 180 يوماً، والحد
  الأدنى للدفع 10 دولارات بالتحويل البنكي أو بطاقة هدايا.
- طرق أخرى دون دومين مملوك: روابط SmartLink / Direct Link على
  حسابات التواصل، وفيديوهات قصيرة عن الكتب على TikTok وYouTube
  Shorts تربط بالموقع وبالروابط، وملخصات يشاركها القرّاء أنفسهم
  (زر «شارك هذا الكتاب» في صفحة التفاصيل).

## التسويق — الخطة المؤقتة على الدومين المجاني

1. انشر الموقع على `books-younes.vercel.app` أولاً، وتأكد أن كل
   الكتب والملخصات تعمل.
2. كل ملخص جديد = فيديو قصير (30–60 ثانية) على TikTok وInstagram
   Reels وYouTube Shorts، مع رابط الموقع في الوصف.
3. شارك الملخصات في مجموعات القراءة العربية على Facebook وTelegram
   وWhatsApp، لا كإعلان، بل كفائدة: أهم 3 أفكار من الكتاب.
4. شجّع القرّاء على مشاركة ملخصاتهم بأسمائهم بعد موافقتك، فهذا محتوى
   مجاني يجلب زيارات جديدة.
5. عندما تصل الزيارات إلى مستوى ثابت (مثلاً 100 زائر في اليوم لعدة
   أسابيع)، اشترِ دوميناً رخيصاً (~10 دولارات في السنة)، واربطه في
   Vercel، ثم تقدم لـ AdSense.

## نافذة الدعم (مؤقتة — أزلها قبل AdSense)

عند كل قراءة رابعة (القراءات 1–3 مجانية، ثم كل 4 قراءات) تظهر نافذة
دعم مقفلة: لا زر «متابعة القراءة» ولا زر إغلاق حتى يضغط القارئ على
«شاهد إعلاناً لدعمنا»، فيفتح رابط الدعم (Direct Link) في تبويب جديد،
ثم يظهر زر المتابعة. إن لم يكن هناك رابط دعم نشط، لا تظهر النافذة
أبداً وتبقى القراءة مجانية. الروابط تُدار من لوحة الإدارة (صفحة
روابط الدعم) أو من ملف `frontend/src/supportLinks.js` مؤقتاً.

**مهم جداً:** قبل التقديم إلى AdSense بعد شراء دومين، أزل نافذة الدعم
المقفلة تماماً من الواجهة الأمامية، لأن إجبار القارئ على النقر على
إعلان لفتح المحتوى يخالف سياسة AdSense (تحفيز النقرات).

## ملاحظات مهمة

- لا تضع كلمة سر أو رابط قاعدة البيانات في الكود أبدًا؛
  كلها في متغيرات البيئة.
- لا ترفع كتابًا حديثًا كاملًا بصيغة PDF؛ الملخص فقط.
- عند شراء دومين لاحقًا (نحو 10 دولارات في السنة)،
  اربطه في Vercel وRender، وغيّر `FRONTEND_URL` إلى الدومين الجديد،
  ثم تقدم لأدسنس.
