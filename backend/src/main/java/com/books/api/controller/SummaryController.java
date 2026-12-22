package com.books.api.controller;

import com.books.api.dto.SummaryDto;
import com.books.api.dto.SummaryRequest;
import com.books.api.model.Book;
import com.books.api.model.SummaryStatus;
import com.books.api.model.UserSummary;
import com.books.api.repository.BookRepository;
import com.books.api.repository.UserSummaryRepository;
import com.books.api.security.Auth;
import com.books.api.model.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@RestController
public class SummaryController {

    private final UserSummaryRepository summaries;
    private final BookRepository books;

    public SummaryController(UserSummaryRepository summaries, BookRepository books) {
        this.summaries = summaries;
        this.books = books;
    }

    // إرسال ملخص جديد: يلزم تسجيل دخول، ويبقى بانتظار مراجعة المسؤول.
    @PostMapping("/api/summaries")
    public ResponseEntity<SummaryDto> submit(HttpServletRequest http,
                                             @Valid @RequestBody SummaryRequest request) {
        User user = Auth.requireUser(http);
        Book book = books.findById(request.getBookId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "book not found"));
        UserSummary summary = new UserSummary();
        summary.setBook(book);
        // الاسم الذي كتبه القارئ في النموذج هو ما يظهر مع الملخص؛
        // اسم الحساب احتياط فقط إن لم يُرسل اسم.
        String authorName = request.getAuthorName();
        summary.setAuthorName(authorName != null && !authorName.isBlank()
                ? authorName.trim() : user.getName());
        summary.setText(request.getText().trim());
        summary.setRating(request.getRating());
        summary.setStatus(SummaryStatus.PENDING);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new SummaryDto(summaries.save(summary)));
    }

    // ملخصات كتاب المعتمدة فقط (عامة).
    @GetMapping("/api/books/{id}/summaries")
    public List<SummaryDto> approvedForBook(@PathVariable Long id) {
        if (!books.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "book not found");
        }
        return summaries.findByBookIdAndStatusOrderByCreatedAtDesc(id, SummaryStatus.APPROVED)
                .stream().map(SummaryDto::new).toList();
    }

    // ملخصات معتمدة لكتاب (عامة، بالاستعلام ?bookId=).
    @GetMapping("/api/summaries/approved")
    public List<SummaryDto> approved(@RequestParam Long bookId) {
        if (!books.existsById(bookId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "book not found");
        }
        return summaries.findByBookIdAndStatusOrderByCreatedAtDesc(bookId, SummaryStatus.APPROVED)
                .stream().map(SummaryDto::new).toList();
    }

    // كل الملخصات للإدارة، مع فلتر اختياري ?status=PENDING|APPROVED|REJECTED.
    @GetMapping("/api/admin/summaries")
    public List<SummaryDto> allForAdmin(HttpServletRequest http,
                                        @RequestParam(required = false) SummaryStatus status) {
        Auth.requireAdmin(http);
        List<UserSummary> result = status == null
                ? summaries.findAll()
                : summaries.findByStatusOrderByCreatedAtDesc(status);
        return result.stream().map(SummaryDto::new).toList();
    }

    // قبول ملخص أو رفضه (إدارة فقط).
    @PutMapping("/api/admin/summaries/{id}")
    public ResponseEntity<SummaryDto> review(HttpServletRequest http, @PathVariable Long id,
                                             @RequestBody Map<String, String> body) {
        Auth.requireAdmin(http);
        String rawStatus = body == null ? null : body.get("status");
        SummaryStatus status;
        try {
            status = SummaryStatus.valueOf(rawStatus == null ? "" : rawStatus.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "status must be PENDING, APPROVED or REJECTED");
        }
        return summaries.findById(id)
                .map((summary) -> {
                    summary.setStatus(status);
                    return ResponseEntity.ok(new SummaryDto(summaries.save(summary)));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
