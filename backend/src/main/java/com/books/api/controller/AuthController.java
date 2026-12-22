package com.books.api.controller;

import com.books.api.dto.ChangePasswordRequest;
import com.books.api.dto.GoogleCallbackRequest;
import com.books.api.dto.LoginRequest;
import com.books.api.dto.LoginResponse;
import com.books.api.dto.RegisterRequest;
import com.books.api.dto.UserDto;
import com.books.api.model.Role;
import com.books.api.model.User;
import com.books.api.repository.UserRepository;
import com.books.api.security.Auth;
import com.books.api.security.GoogleAuthService;
import com.books.api.security.GoogleAuthService.GoogleUser;
import com.books.api.security.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwt;
    private final GoogleAuthService google;
    private final String frontendUrl;

    public AuthController(UserRepository users, PasswordEncoder passwordEncoder, JwtService jwt,
                          GoogleAuthService google,
                          @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwt = jwt;
        this.google = google;
        // إزالة أي شرطة مائلة أخيرة: "https://x.com/" + "/auth/google"
        // كانت تنتج مساراً بشرطتين، وإعادة التوجيه تصبح نظيفة.
        this.frontendUrl = frontendUrl == null ? "" : frontendUrl.replaceAll("/+$", "");
    }

    // تسجيل حساب جديد. الدور دائماً USER — لا توجد طريقة للتسجيل كمسؤول.
    @PostMapping("/register")
    public ResponseEntity<UserDto> register(@Valid @RequestBody RegisterRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (users.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "email already registered");
        }
        User user = new User();
        user.setEmail(email);
        user.setName(request.getName().trim());
        user.setRole(Role.USER);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setPasswordSet(true);
        users.save(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(new UserDto(user));
    }

    // تسجيل الدخول بالبريد الإلكتروني، أو باسم "admin" لحساب المسؤول الأول.
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        String identifier = request.getIdentifier().trim();
        User user = users.findByEmail(identifier.toLowerCase()).orElse(null);
        if (user == null || user.getPasswordHash() == null
                || !passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            // رسالة واحدة للحالتين، لكي لا يكشف الرد إن كان البريد موجوداً.
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "invalid credentials");
        }
        return new LoginResponse(jwt.createToken(user), new UserDto(user));
    }

    // تغيير كلمة السر: لأي مستخدم مسجّل (عادي أو مسؤول).
    // تغيير كلمة سر المسؤول يبقى في صفحة إعدادات المسؤول في الواجهة
    // الأمامية، لكنه يستعمل هذه النقطة نفسها.
    // يتطلب كلمة السر الحالية ويتحقق منها، إلا لحساب Google-only
    // الذي لم تُضبط له كلمة سر بعد (بلا كلمة حالية أصلاً).
    // كلمة السر الجديدة 8 أحرف فأكثر، وتأكيدها — إن أُرسل — يجب أن يطابقها.
    @PostMapping("/change-password")
    public Map<String, Object> changePassword(HttpServletRequest http,
                                              @Valid @RequestBody ChangePasswordRequest request) {
        User user = Auth.requireUser(http);
        String confirm = request.getConfirmNewPassword();
        if (confirm != null && !confirm.isBlank()
                && !request.getNewPassword().equals(confirm)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "new password confirmation does not match");
        }
        if (user.hasPassword()) {
            String current = request.getCurrentPassword();
            if (current == null || current.isBlank()
                    || !passwordEncoder.matches(current, user.getPasswordHash())) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "current password is incorrect");
            }
            if (request.getNewPassword().equals(current)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "new password must be different from the current password");
            }
        }
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        user.setPasswordSet(true);
        users.save(user);
        return Map.of("ok", true);
    }

    // هل تسجيل الدخول بجوجل مفعّل؟ تستعمله الواجهة الأمامية لإظهار
    // زر Google أو إخفائه. الرد {enabled: true/false} فقط.
    @GetMapping("/google/status")
    public Map<String, Boolean> googleStatus() {
        return Map.of("enabled", google.isEnabled());
    }

    // نقطة بدء تسجيل الدخول بجوجل: تعيد رابط تفويض Google.
    // إن لم تكن إعدادات Google مضبوطة: 503 برسالة عامة.
    @GetMapping("/google/start")
    public Map<String, String> googleStart() {
        return Map.of("authUrl", google.authorizationUrl());
    }

    // نقطة رد Google (للاستعمال البرمجي من الواجهة الأمامية):
    // تستقبل code الذي أعادته Google، تتبادله وتتحقق من id_token،
    // ثم تنشئ المستخدم أو تربطه، وتعيد JWT مثل تسجيل الدخول العادي.
    @PostMapping("/google/callback")
    public LoginResponse googleCallback(@Valid @RequestBody GoogleCallbackRequest request) {
        GoogleUser googleUser = google.exchangeCode(request.getCode(), request.getRedirectUri());
        User user = findOrCreateGoogleUser(googleUser);
        return new LoginResponse(jwt.createToken(user), new UserDto(user));
    }

    // نقطة رد Google (لإعادة التوجيه المباشر من المتصفح):
    // تُستعمل عندما يكون GOOGLE_REDIRECT_URI هو هذه النقطة نفسها.
    // بعد التحقق، يعيد التوجيه إلى الواجهة الأمامية مع الرمز في جزء
    // الهاشتاغ (#token=...) — لا في الاستعلام — فلا يصل الرمز إلى أي
    // خادم في السجلات أو في ترويسة Referer. على الواجهة الأمامية
    // قراءة location.hash في صفحة /auth/google.
    // عند رفض المستخدم للتفويض أو أي فشل: إعادة توجيه مع #error=...
    @GetMapping("/google/callback")
    public void googleCallbackRedirect(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String error,
            HttpServletResponse response) throws IOException {
        if (error != null || code == null || code.isBlank()) {
            response.sendRedirect(frontendUrl + "/auth/google#error=access_denied");
            return;
        }
        try {
            GoogleUser googleUser = google.exchangeCode(code, null);
            User user = findOrCreateGoogleUser(googleUser);
            String token = jwt.createToken(user);
            response.sendRedirect(frontendUrl + "/auth/google#token="
                    + URLEncoder.encode(token, StandardCharsets.UTF_8));
        } catch (GoogleAuthService.GoogleNotConfiguredException
                 | GoogleAuthService.GoogleAuthException e) {
            response.sendRedirect(frontendUrl + "/auth/google#error=google_unavailable");
        } catch (Exception e) {
            // أي فشل آخر (مثلاً قاعدة البيانات): إعادة توجيه مع خطأ
            // عام أيضاً، لا صفحة 500 — الواجهة الأمامية تعرض رسالتها
            // العامة نفسها. التفاصيل في سجلات الخادم فقط.
            log.warn("Google redirect callback failed: {}", e.getClass().getSimpleName());
            response.sendRedirect(frontendUrl + "/auth/google#error=google_unavailable");
        }
    }

    // حساب Google: إن وُجد حساب بنفس معرّف Google يُستعمل؛
    // وإلا إن وُجد حساب بنفس البريد (موثّق من Google) يُربط به؛
    // وإلا يُنشأ حساب جديد بدور USER وكلمة سر عشوائية غير قابلة
    // للاستخدام (لا يعرفها أحد) إلى أن يضبط المستخدم كلمة سر من
    // نقطة تغيير كلمة السر.
    private User findOrCreateGoogleUser(GoogleUser googleUser) {
        Optional<User> byGoogleId = users.findByGoogleId(googleUser.sub());
        if (byGoogleId.isPresent()) {
            return byGoogleId.get();
        }
        String email = googleUser.email().trim().toLowerCase();
        Optional<User> byEmail = users.findByEmail(email);
        if (byEmail.isPresent()) {
            User existing = byEmail.get();
            existing.setGoogleId(googleUser.sub());
            return users.save(existing);
        }
        User user = new User();
        user.setEmail(email);
        String name = googleUser.name();
        if (name == null || name.isBlank()) {
            name = email.substring(0, email.indexOf('@'));
        }
        user.setName(name.trim().length() > 100 ? name.trim().substring(0, 100) : name.trim());
        user.setRole(Role.USER);
        user.setGoogleId(googleUser.sub());
        user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        user.setPasswordSet(false);
        return users.save(user);
    }
}
