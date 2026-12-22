package com.books.api.controller;

import com.books.api.dto.BookRequest;
import com.books.api.model.Book;
import com.books.api.repository.BookRepository;
import com.books.api.security.Auth;
import com.books.api.storage.PdfStorage;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.SequenceInputStream;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/books")
public class BookController {

    private static final long MAX_PDF_BYTES = 20L * 1024 * 1024;

    private final BookRepository books;
    private final PdfStorage pdfStorage;

    public BookController(BookRepository books, PdfStorage pdfStorage) {
        this.books = books;
        this.pdfStorage = pdfStorage;
    }

    @GetMapping
    public List<Book> list(@RequestParam(required = false) String q) {
        if (q != null && !q.isBlank()) {
            return books.findByTitleContainingIgnoreCaseOrAuthorContainingIgnoreCase(q, q);
        }
        return books.findAll();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Book> one(@PathVariable Long id) {
        return books.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // إنشاء كتاب (إدارة فقط).
    @PostMapping
    public ResponseEntity<Book> create(HttpServletRequest http, @Valid @RequestBody BookRequest request) {
        Auth.requireAdmin(http);
        checkFullTextRule(request.isPublicDomain(), request.getFullText());
        Book book = new Book();
        apply(request, book);
        return ResponseEntity.status(HttpStatus.CREATED).body(books.save(book));
    }

    // تعديل كتاب (إدارة فقط).
    @PutMapping("/{id}")
    public ResponseEntity<Book> update(HttpServletRequest http, @PathVariable Long id,
                                       @Valid @RequestBody BookRequest request) {
        Auth.requireAdmin(http);
        checkFullTextRule(request.isPublicDomain(), request.getFullText());
        return books.findById(id)
                .map((book) -> {
                    boolean wasPublicDomain = book.isPublicDomain();
                    apply(request, book);
                    // إن تحوّل الكتاب من ملكية عامة إلى محمي، يُمسح نصه
                    // وملف PDF المرتبط به، فلا يبقى محتوى كامل لكتاب محمي.
                    if (wasPublicDomain && !book.isPublicDomain()) {
                        book.setFullText(null);
                        deleteStoredPdf(book);
                        book.setPdfPath(null);
                    }
                    return ResponseEntity.ok(books.save(book));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // حذف كتاب (إدارة فقط).
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(HttpServletRequest http, @PathVariable Long id) {
        Auth.requireAdmin(http);
        return books.findById(id)
                .map((book) -> {
                    deleteStoredPdf(book);
                    books.delete(book);
                    return ResponseEntity.noContent().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // تنزيل ملف PDF لكتاب (كتب الملكية العامة فقط، وإن وُجد ملف).
    // الرابط العام هو /api/books/{id}/pdf، وهو ما يرسله Book.pdfUrl
    // إلى القارئ — لا يُكشف مسار نظام الملفات أبداً.
    @GetMapping("/{id}/pdf")
    public ResponseEntity<org.springframework.core.io.InputStreamResource> downloadPdf(
            @PathVariable Long id) {
        Book book = books.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "book not found"));
        if (!book.isPublicDomain() || book.getPdfPath() == null || book.getPdfPath().isBlank()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "no PDF for this book");
        }
        try {
            InputStream data = pdfStorage.open(book.getPdfPath());
            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_PDF)
                    .header("Content-Disposition", "inline; filename=\"book-" + id + ".pdf\"")
                    .body(new org.springframework.core.io.InputStreamResource(data));
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "PDF file not found", e);
        }
    }

    // رفع ملف PDF لكتاب (إدارة فقط، كتب الملكية العامة فقط).
    // يُرفض أي ملف ليس PDF، وأي ملف أكبر من 20 ميغابايت،
    // وأي رفع لكتاب حديث محمي بحقوق النشر.
    @PostMapping(value = "/{id}/pdf", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, String>> uploadPdf(HttpServletRequest http, @PathVariable Long id,
                                                         @RequestParam("file") MultipartFile file) {
        Auth.requireAdmin(http);
        Book book = books.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "book not found"));
        if (!book.isPublicDomain()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "PDF upload is only allowed for public-domain books");
        }
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "file is required");
        }
        if (file.getSize() > MAX_PDF_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PDF must be at most 20 MB");
        }
        // التحقق من بصمة الملف نفسه هو المرجع الوحيد: نوع المحتوى
        // المعلن (Content-Type) غير موثوق — عملاء كثيرون (curl،
        // تطبيقات الجوال) يرسلون application/octet-stream لملف PDF
        // حقيقي، ورفضهم كان خطأً. البصمة "%PDF" وحدها تقرر.
        try (InputStream data = file.getInputStream()) {
            // التحقق من بصمة الملف نفسه، لا من نوع المحتوى المعلن فقط:
            // ملف PDF الحقيقي يبدأ بالبايتات "%PDF".
            byte[] header = data.readNBytes(4);
            if (header.length < 4 || header[0] != '%' || header[1] != 'P'
                    || header[2] != 'D' || header[3] != 'F') {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "file must be a PDF");
            }
            InputStream rest = new SequenceInputStream(new ByteArrayInputStream(header), data);
            String storedPath = pdfStorage.store(book.getId(), file.getOriginalFilename(), rest, file.getSize());
            String oldPath = book.getPdfPath();
            book.setPdfPath(storedPath);
            books.save(book);
            if (oldPath != null && !oldPath.equals(storedPath)) {
                try { pdfStorage.delete(oldPath); } catch (IOException ignored) {}
            }
            // يُعاد الرابط العام فقط، لا المسار الداخلي المخزَّن أبداً:
            // المسار الخام (مسار نظام ملفات) تفصيل داخلي لا يُكشف.
            return ResponseEntity.ok(Map.of("pdfUrl", "/api/books/" + id + "/pdf"));
        } catch (ResponseStatusException e) {
            throw e;
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "failed to store PDF", e);
        }
    }

    // القاعدة القانونية المركزية: كتاب غير ملكية عامة لا يحمل نصاً كاملاً أبداً.
    private static void checkFullTextRule(boolean publicDomain, String fullText) {
        if (!publicDomain && fullText != null && !fullText.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "fullText is only allowed for public-domain books");
        }
    }

    private static void apply(BookRequest request, Book book) {
        book.setTitle(request.getTitle().trim());
        book.setAuthor(request.getAuthor() == null ? null : request.getAuthor().trim());
        book.setYear(request.getYear());
        book.setCategory(request.getCategory() == null ? null : request.getCategory().trim());
        book.setSummary(request.getSummary());
        book.setPublicDomain(request.isPublicDomain());
        // يبقى النص الكامل فارغاً للكتب غير العامة (انظر checkFullTextRule).
        book.setFullText(request.isPublicDomain() ? request.getFullText() : null);
        book.setBuyLink(request.getBuyLink());
    }

    private void deleteStoredPdf(Book book) {
        if (book.getPdfPath() == null) return;
        try {
            pdfStorage.delete(book.getPdfPath());
        } catch (IOException ignored) {
            // فشل حذف الملف لا يمنع حذف الكتاب نفسه.
        }
    }
}
