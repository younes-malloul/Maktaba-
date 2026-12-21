package com.books.api.storage;

import java.io.IOException;
import java.io.InputStream;

// تجريد لتخزين ملفات PDF، لكي لا يرتبط الكود بتخزين معين.
// التنفيذ الحالي: قرص محلي (LocalPdfStorage).
// في الإنتاج يجب استخدام تخزين خارجي (انظر SupabasePdfStorage)،
// لأن نظام ملفات Render مؤقت ويُمسح عند كل إعادة نشر أو إعادة تشغيل.
public interface PdfStorage {

    // يخزّن ملف PDF لكتاب، ويعيد المسار المخزَّن الذي يُحفَظ في Book.pdfPath.
    // originalFilename للتوثيق فقط — يُتجاهل اسمه ويُستبدل باسم آمن.
    String store(Long bookId, String originalFilename, InputStream data, long size) throws IOException;

    // يحذف ملفاً مخزَّناً سابقاً (يُتجاهل إن لم يكن موجوداً).
    void delete(String storedPath) throws IOException;

    // يفتح ملفاً مخزَّناً للقراءة (لتنزيله في القارئ).
    InputStream open(String storedPath) throws IOException;
}
