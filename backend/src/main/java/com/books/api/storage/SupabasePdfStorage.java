package com.books.api.storage;

import java.io.IOException;
import java.io.InputStream;

// خطّاف (stub) لتخزين Supabase Storage — غير منفَّذ بعد، عن قصد.
// نظام ملفات Render مؤقت: أي PDF يُرفع إلى القرص المحلي يضيع عند
// إعادة النشر أو إعادة التشغيل. في الإنتاج يجب تنفيذ هذا المخزّن:
//
//  1. أضف متغيرات البيئة: SUPABASE_URL و SUPABASE_SERVICE_ROLE_KEY
//     و SUPABASE_BUCKET (مثال: "book-pdfs").
//  2. نفّذ store() برفع الملف إلى Supabase Storage عبر واجهته HTTP
//     (POST /storage/v1/object/{bucket}/{path})، وأعد المسار العام.
//  3. نفّذ delete() بحذف الكائن نفسه.
//  4. سجّل هذا التنفيذ كـ @Bean رئيسي (أو اجعل PdfStorageConfig
//     يختاره عند app.pdf-storage-provider=supabase).
//
// حتى ذلك الحين، هذا الصف غير مسجَّل كـ bean، والتنفيذ النشط هو
// LocalPdfStorage. أي محاولة لاستخدامه تفشل برسالة واضحة بدلاً من
// أن تخزّن الملفات في مكان خاطئ بصمت.
public class SupabasePdfStorage implements PdfStorage {

    @Override
    public String store(Long bookId, String originalFilename, InputStream data, long size) throws IOException {
        throw new UnsupportedOperationException(
                "Supabase Storage is not configured yet. "
                        + "Set up SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / SUPABASE_BUCKET "
                        + "and implement SupabasePdfStorage (see its class comment). "
                        + "Local disk storage is ephemeral on Render.");
    }

    @Override
    public void delete(String storedPath) throws IOException {
        throw new UnsupportedOperationException(
                "Supabase Storage is not configured yet (see SupabasePdfStorage class comment).");
    }

    @Override
    public InputStream open(String storedPath) throws IOException {
        throw new UnsupportedOperationException(
                "Supabase Storage is not configured yet (see SupabasePdfStorage class comment).");
    }
}
