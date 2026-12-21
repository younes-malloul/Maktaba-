package com.books.api.security;

import com.books.api.model.Role;
import com.books.api.model.User;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

// فحوصات الصلاحيات لنقاط النهاية. كل نقطة نهاية إدارية تستدعي
// requireAdmin، وكل نقطة تحتاج تسجيل دخول تستدعي requireUser.
public final class Auth {

    private Auth() {}

    public static User currentUser(HttpServletRequest request) {
        Object value = request.getAttribute(AuthFilter.CURRENT_USER_ATTRIBUTE);
        return value instanceof User user ? user : null;
    }

    // يلزم تسجيل دخول، وإلا 401.
    public static User requireUser(HttpServletRequest request) {
        User user = currentUser(request);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "login required");
        }
        return user;
    }

    // يلزم دور ADMIN، وإلا 401 إن لم يكن مسجّلاً، و403 إن كان مسجّلاً بلا صلاحية.
    public static User requireAdmin(HttpServletRequest request) {
        User user = requireUser(request);
        if (user.getRole() != Role.ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "admin only");
        }
        return user;
    }
}
