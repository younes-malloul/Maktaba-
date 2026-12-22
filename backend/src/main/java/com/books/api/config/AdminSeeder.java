package com.books.api.config;

import com.books.api.model.Role;
import com.books.api.model.User;
import com.books.api.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

// ينشئ حساب المسؤول الوحيد عند أول إقلاع إن لم يكن موجوداً.
// كلمة السر لا تُكتب أبداً كنص صريح في قاعدة البيانات ولا في أي ملف
// بيانات: تُجزَّأ بـ BCrypt هنا عند التشغيل فقط، ثم يُحفَظ الهاش وحده.
// كلمة السر الأولية تأتي من متغير البيئة ADMIN_INITIAL_PASSWORD.
// إن لم يُضبط، تكون القيمة الافتراضية المؤقتة "admin" — غيّرها فوراً
// من صفحة إعدادات المسؤول بعد أول تسجيل دخول، ولا تتركها في الإنتاج.
@Component
public class AdminSeeder implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private static final String ADMIN_EMAIL = "admin";
    private static final String DEFAULT_INITIAL_PASSWORD = "admin";

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final String initialPassword;

    public AdminSeeder(UserRepository users, PasswordEncoder passwordEncoder,
                       @Value("${app.admin-initial-password:}") String initialPassword) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.initialPassword = initialPassword;
    }

    @Override
    public void run(String... args) {
        if (users.existsByEmail(ADMIN_EMAIL)) {
            return;
        }
        String password = (initialPassword == null || initialPassword.isBlank())
                ? DEFAULT_INITIAL_PASSWORD
                : initialPassword;
        User admin = new User();
        admin.setEmail(ADMIN_EMAIL);
        admin.setName("admin");
        admin.setRole(Role.ADMIN);
        admin.setPasswordHash(passwordEncoder.encode(password));
        try {
            users.save(admin);
        } catch (DataIntegrityViolationException e) {
            // سباق إقلاعين متزامنين: حساب آخر أنشأ المسؤول بين الفحص
            // والحفظ. القيد الفريد يمنع التكرار، والإقلاع يستمر.
            log.info("Admin account was already created by another boot.");
            return;
        }
        if (password.equals(DEFAULT_INITIAL_PASSWORD)) {
            log.warn("SECURITY WARNING: the admin account was seeded with the default "
                    + "initial password. Log in as admin and change it immediately "
                    + "in Admin Settings, and set ADMIN_INITIAL_PASSWORD in production.");
        } else {
            log.info("Admin account seeded (email 'admin').");
        }
    }
}
