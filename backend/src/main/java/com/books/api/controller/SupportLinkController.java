package com.books.api.controller;

import com.books.api.dto.SupportLinkRequest;
import com.books.api.model.Role;
import com.books.api.model.SupportLink;
import com.books.api.model.User;
import com.books.api.repository.SupportLinkRepository;
import com.books.api.security.Auth;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// روابط الدعم (Direct Links) التي تظهر في نافذة الدعم.
// GET العام يعرض النشطة فقط، لكي تتناوب الواجهة الأمامية بينها.
// كل عمليات الإضافة والتعديل والحذف وعرض الكل للإدارة فقط.
@RestController
@RequestMapping("/api/support-links")
public class SupportLinkController {

    private final SupportLinkRepository links;

    public SupportLinkController(SupportLinkRepository links) {
        this.links = links;
    }

    // العامة يرون النشطة فقط. المسؤول يرى الكل هنا أيضاً، لأن صفحة
    // الإدارة في الواجهة الأمامية تجلب هذه النقطة نفسها لعرض الروابط
    // وإدارتها — ومنها غير النشطة التي لا تظهر للعامة أبداً.
    @GetMapping
    public List<SupportLink> active(HttpServletRequest http) {
        User current = Auth.currentUser(http);
        if (current != null && current.getRole() == Role.ADMIN) {
            return links.findAll();
        }
        return links.findByActiveTrue();
    }

    @GetMapping("/all")
    public List<SupportLink> all(HttpServletRequest http) {
        Auth.requireAdmin(http);
        return links.findAll();
    }

    @PostMapping
    public ResponseEntity<SupportLink> create(HttpServletRequest http, @Valid @RequestBody SupportLinkRequest input) {
        Auth.requireAdmin(http);
        SupportLink link = new SupportLink();
        apply(input, link);
        return ResponseEntity.status(HttpStatus.CREATED).body(links.save(link));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SupportLink> update(HttpServletRequest http, @PathVariable Long id,
                                              @Valid @RequestBody SupportLinkRequest input) {
        Auth.requireAdmin(http);
        return links.findById(id)
                .map((link) -> {
                    apply(input, link);
                    return ResponseEntity.ok(links.save(link));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(HttpServletRequest http, @PathVariable Long id) {
        Auth.requireAdmin(http);
        if (!links.existsById(id)) return ResponseEntity.notFound().build();
        links.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private static void apply(SupportLinkRequest input, SupportLink link) {
        link.setName(input.getName().trim());
        link.setUrl(input.getUrl().trim());
        link.setCategory(input.getCategory() == null ? null : input.getCategory().trim());
        link.setActive(input.isActive());
    }
}
