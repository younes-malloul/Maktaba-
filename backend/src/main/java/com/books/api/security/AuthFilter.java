package com.books.api.security;

import com.books.api.model.User;
import com.books.api.repository.UserRepository;
import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

// يقرأ رمز Bearer من ترويسة Authorization، يتحقق منه، ويضع المستخدم
// الحالي في سمة الطلب "currentUser" لتستخدمها نقاط النهاية.
// الطلبات بلا رمز تمرّ عادية (نقاط النهاية العامة لا تحتاج تسجيل دخول)،
// ونقاط النهاية المحمية ترفضها بنفسها عبر Auth.requireUser / requireAdmin.
@Component
@Order(1)
public class AuthFilter extends OncePerRequestFilter {

    public static final String CURRENT_USER_ATTRIBUTE = "currentUser";

    private final JwtService jwt;
    private final UserRepository users;

    public AuthFilter(JwtService jwt, UserRepository users) {
        this.jwt = jwt;
        this.users = users;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7).trim();
            if (!token.isEmpty()) {
                Claims claims = jwt.parseToken(token);
                if (claims != null && claims.getSubject() != null) {
                    try {
                        Long userId = Long.parseLong(claims.getSubject());
                        // يُعاد تحميل المستخدم من قاعدة البيانات في كل طلب،
                        // فينعكس أي تغيير في دوره فوراً.
                        users.findById(userId).ifPresent(user ->
                                request.setAttribute(CURRENT_USER_ATTRIBUTE, user));
                    } catch (NumberFormatException ignored) {
                        // رمز بموضوع غير رقمي: يُتجاهل ويُعامل الطلب كضيف.
                    }
                }
            }
        }
        filterChain.doFilter(request, response);
    }
}
