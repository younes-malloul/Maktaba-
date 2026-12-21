package com.books.api.storage;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

// تخزين محلي على القرص، خارج شجرة الكود، في المجلد المحدد بـ
// PDF_STORAGE_DIR (الافتراضي ./uploads).
// اسم الملف المخزَّن عشوائي تماماً (UUID)، فلا يمكن تخمين مسارات
// الملفات، ولا يؤثر اسم الملف الأصلي في المسار إطلاقاً.
@Component
public class LocalPdfStorage implements PdfStorage {

    private final Path baseDir;

    public LocalPdfStorage(@Value("${app.pdf-storage-dir:./uploads}") String dir) {
        this.baseDir = Path.of(dir).toAbsolutePath().normalize();
    }

    @Override
    public String store(Long bookId, String originalFilename, InputStream data, long size) throws IOException {
        Files.createDirectories(baseDir);
        String storedName = "book-" + bookId + "-" + UUID.randomUUID() + ".pdf";
        Path target = baseDir.resolve(storedName).normalize();
        // حماية من مسارات خبيثة: الهدف يجب أن يبقى داخل مجلد التخزين.
        if (!target.startsWith(baseDir)) {
            throw new IOException("invalid storage path");
        }
        Files.copy(data, target, StandardCopyOption.REPLACE_EXISTING);
        return target.toString();
    }

    @Override
    public void delete(String storedPath) throws IOException {
        if (storedPath == null || storedPath.isBlank()) return;
        Path target = Path.of(storedPath).toAbsolutePath().normalize();
        if (!target.startsWith(baseDir)) return;
        Files.deleteIfExists(target);
    }

    @Override
    public InputStream open(String storedPath) throws IOException {
        Path target = Path.of(storedPath).toAbsolutePath().normalize();
        // حماية من مسارات خبيثة: الملف يجب أن يبقى داخل مجلد التخزين.
        if (!target.startsWith(baseDir)) {
            throw new IOException("invalid storage path");
        }
        return Files.newInputStream(target);
    }
}
