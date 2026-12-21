package com.books.api.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // البريد الإلكتروني، فريد. حساب المسؤول الأول بريده "admin".
    @Column(nullable = false, unique = true)
    private String email;

    // تجزئة BCrypt لكلمة السر. لا تُعاد أبداً في أي رد من الواجهة.
    @JsonIgnore
    @Column(nullable = false)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role = Role.USER;

    @Column(nullable = false)
    private String name;

    // معرّف المستخدم الثابت لدى Google (مطالبة sub في id_token).
    // فريد وقابل للفراغ: يُملأ عند أول تسجيل دخول بجوجل، ويُستخدم
    // لربط حساب Google بحساب موجود بنفس البريد.
    @Column(unique = true)
    private String googleId;

    // هل للحساب كلمة سر صالحة؟ true للحسابات العادية، و false
    // للحسابات التي أُنشئت بتسجيل دخول Google فقط (كلمة سرها عشوائية
    // غير قابلة للاستخدام). null تعني حساباً قديماً: يُعامل كـ true.
    @Column
    private Boolean passwordSet;

    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) createdAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getGoogleId() { return googleId; }
    public void setGoogleId(String googleId) { this.googleId = googleId; }
    // حساب قديم بلا قيمة يُعامل كحساب بكلمة سر (كل الحسابات القديمة
    // أُنشئت بكلمة سر).
    public boolean hasPassword() { return passwordSet == null || passwordSet; }
    public void setPasswordSet(boolean passwordSet) { this.passwordSet = passwordSet; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
