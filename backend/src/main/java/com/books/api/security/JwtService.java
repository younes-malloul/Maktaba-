package com.books.api.security;

import com.books.api.model.Role;
import com.books.api.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.Date;

// رموز JWT للمصادقة.
// السرّ يأتي فقط من متغير البيئة JWT_SECRET، ولا يوجد سرّ مكتوب في الكود.
// إن لم يُضبط المتغير، يُولَّد سرّ عشوائي عند كل إقلاع (وضع تطوير فقط):
// الرموز الصادرة قبل إعادة التشغيل تصبح غير صالحة، وهذا مقصود —
// لا تستخدم هذا الوضع في الإنتاج أبداً. انظر قسم الأمان في README.
@Component
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);

    // الرمز صالح 7 أيام.
    private static final Duration TOKEN_LIFETIME = Duration.ofDays(7);

    private final SecretKey key;

    public JwtService(@Value("${app.jwt-secret:}") String secret) {
        if (secret == null || secret.isBlank()) {
            log.warn("SECURITY WARNING: JWT_SECRET is not set. Using a random per-boot secret (development only). "
                    + "Tokens will stop working after every restart. Set JWT_SECRET in production.");
            this.key = Jwts.SIG.HS256.key().build();
        } else {
            this.key = deriveKey(secret);
        }
    }

    // يشتق مفتاح 256 بت من السرّ النصي (بـ SHA-256)، فيقبل أي سرّ
    // يقدّمه يونس، بشرط أن يكون طويلاً وعشوائياً.
    private static SecretKey deriveKey(String secret) {
        try {
            byte[] hashed = MessageDigest.getInstance("SHA-256")
                    .digest(secret.getBytes(StandardCharsets.UTF_8));
            return Keys.hmacShaKeyFor(hashed);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is not available", e);
        }
    }

    public String createToken(User user) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + TOKEN_LIFETIME.toMillis());
        return Jwts.builder()
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                // الواجهة الأمامية تقرأ payload.name من الرمز بعد ردّ
                // Google (صفحة /auth/google) لعرض اسم المستخدم.
                .claim("name", user.getName())
                .claim("role", user.getRole().name())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(key)
                .compact();
    }

    // يعيد المطالبات إن كان الرمز صحيحاً وغير منتهٍ، وإلا يعيد null.
    public Claims parseToken(String token) {
        try {
            return Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
        } catch (Exception e) {
            return null;
        }
    }

    public Role roleFrom(Claims claims) {
        try {
            return Role.valueOf(String.valueOf(claims.get("role")));
        } catch (Exception e) {
            return null;
        }
    }
}
