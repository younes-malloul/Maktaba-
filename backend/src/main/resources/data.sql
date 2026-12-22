-- بيانات أولية: كتب ملكية عامة بنص كامل، وكتاب حديث بملخص فقط.
-- كل صف يُدرج فقط إن لم يكن عنوانه موجوداً أصلاً، فالملف آمن
-- عند كل إعادة تشغيل (spring.sql.init.mode=always يعيد تشغيله
-- دائماً). الصيغة INSERT ... SELECT ... WHERE NOT EXISTS تعمل في
-- MySQL وTiDB وفي H2 بوضع MySQL.
-- ملاحظة: الصيغة القديمة INSERT IGNORE كانت لا تمنع التكرار أبداً،
-- لأن الجدول بلا قيد فريد على العنوان، فكان كل إقلاع يضيف نسخاً
-- مكررة من الكتب الثلاثة.
INSERT INTO books (title, author, publication_year, category, summary, public_domain, full_text, buy_link)
SELECT 'الأمير', 'نيكولو مكيافيلي', 1532, 'فلسفة سياسية',
 'كتاب في فن الحكم والسياسة، يشرح كيف يصل الأمير إلى السلطة وكيف يحافظ عليها، بأمثلة من التاريخ الإيطالي.',
 true,
 'الفصل الأول: كم هي أنواع الإمارات، وبأي الطرق تُكتسب. إن جميع الدول وجميع الحكومات التي كان لها أو لها سلطان على البشر، كانت إما جمهوريات وإما إمارات...',
 NULL
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'الأمير');

INSERT INTO books (title, author, publication_year, category, summary, public_domain, full_text, buy_link)
SELECT 'الإخوة كارامازوف', 'فيودور دوستويفسكي', 1880, 'رواية',
 'رواية عن عائلة كارامازوف: الأب فاسد، والأبناء الثلاثة يمثلون العقل والإيمان والشهوة، وتدور حول جريمة قتل وسؤال: هل الله موجود؟',
 true,
 'الفصل الأول: أليكسي فيودوروفيتش كارامازوف كان الابن الثالث لمالك أرض في منطقتنا، فيودور بافلوفيتش كارامازوف...',
 NULL
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'الإخوة كارامازوف');

INSERT INTO books (title, author, publication_year, category, summary, public_domain, full_text, buy_link)
SELECT 'العادات الذرية', 'جيمس كلير', 2018, 'تطوير الذات',
 'ملخص: التغيير الكبير يبدأ بعادات صغيرة. ركّز على هويتك، وعلى النظام لا على الهدف، واجعل العادة الجيدة واضحة وسهلة وممتعة.',
 false,
 NULL,
 'https://www.amazon.com/s?k=Atomic+Habits+James+Clear'
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM books WHERE title = 'العادات الذرية');
