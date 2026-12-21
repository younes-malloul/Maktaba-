package com.books.api.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;

// تسجيل الدخول بجوجل (OAuth 2.0 + OpenID Connect).
//
// القرار التصميمي: التحقق من id_token يتم عبر نقطة Google tokeninfo
// (GET https://oauth2.googleapis.com/tokeninfo?id_token=...) بدلاً من
// مكتبة Google API Client، لأن المكتبة غير متوفرة في المستودع المحلي
// دون اتصال، ولأن tokeninfo نفسها تتحقق لدى Google من توقيع الرمز
// ومن iss و aud و exp. وفوق ذلك نعيد التحقق هنا في الكود من aud
// (يجب أن يساوي GOOGLE_CLIENT_ID) و iss و exp و email_verified،
// فلا يُقبل أي رمز لم يصدره Google لهذا التطبيق. أي فشل في الشبكة
// أو في التحقق يفشل بأمان: يُرفض تسجيل الدخول ولا يُنشأ أي حساب.
//
// كل الإعدادات من متغيرات البيئة فقط: GOOGLE_CLIENT_ID و
// GOOGLE_CLIENT_SECRET و GOOGLE_REDIRECT_URI. لا أي بيانات في الكود.
// إن غابت الإعدادات، تكون الميزة معطّلة، وترد النقاط 503 برسالة عامة.
@Component
public class GoogleAuthService {

    private static final Logger log = LoggerFactory.getLogger(GoogleAuthService.class);

    private static final String AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
    private static final String TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
    private static final String TOKENINFO_ENDPOINT = "https://oauth2.googleapis.com/tokeninfo";

    // الجهات المُصدرة الصالحة لرموز Google (حسب وثائق Google).
    private static final Set<String> VALID_ISSUERS =
            Set.of("https://accounts.google.com", "accounts.google.com");

    private static final Duration HTTP_TIMEOUT = Duration.ofSeconds(10);

    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final HttpClient http;
    private final ObjectMapper mapper;

    public GoogleAuthService(@Value("${app.google-client-id:}") String clientId,
                             @Value("${app.google-client-secret:}") String clientSecret,
                             @Value("${app.google-redirect-uri:}") String redirectUri) {
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.http = HttpClient.newBuilder()
                .connectTimeout(HTTP_TIMEOUT)
                .build();
        this.mapper = new ObjectMapper();
    }

    // هل تسجيل الدخول بجوجل مفعّل؟ (كل الإعدادات الثلاثة مضبوطة).
    public boolean isEnabled() {
        return clientId != null && !clientId.isBlank()
                && clientSecret != null && !clientSecret.isBlank()
                && redirectUri != null && !redirectUri.isBlank();
    }

    // رابط تفويض Google الذي تُوجَّه إليه الواجهة الأمامية.
    // redirect_uri هو GOOGLE_REDIRECT_URI المضبوط في البيئة.
    public String authorizationUrl() {
        if (!isEnabled()) {
            throw new GoogleNotConfiguredException();
        }
        return AUTHORIZATION_ENDPOINT
                + "?client_id=" + encode(clientId)
                + "&redirect_uri=" + encode(redirectUri)
                + "&response_type=code"
                + "&scope=" + encode("openid email profile")
                + "&prompt=select_account";
    }

    // يتبادل code القادم من Google برمز id_token، ثم يتحقق منه،
    // ويعيد هوية المستخدم لدى Google. redirectUriOverride اختياري:
    // إن استعملت الواجهة الأمامية صفحة رد خاصة بها بدلاً من
    // GOOGLE_REDIRECT_URI، تمرّرها هنا، وإلا يُستعمل المضبوط في البيئة.
    public GoogleUser exchangeCode(String code, String redirectUriOverride) {
        if (!isEnabled()) {
            throw new GoogleNotConfiguredException();
        }
        if (code == null || code.isBlank()) {
            throw new GoogleAuthException("missing authorization code");
        }
        String redirect = (redirectUriOverride == null || redirectUriOverride.isBlank())
                ? redirectUri : redirectUriOverride.trim();
        String form = "code=" + encode(code.trim())
                + "&client_id=" + encode(clientId)
                + "&client_secret=" + encode(clientSecret)
                + "&redirect_uri=" + encode(redirect)
                + "&grant_type=authorization_code";
        String body = postForm(TOKEN_ENDPOINT, form);
        String idToken = readStringField(body, "id_token");
        if (idToken == null || idToken.isBlank()) {
            // لا نسجّل جسم الرد: قد يحتوي تفاصيل داخلية من Google.
            log.warn("Google token exchange returned no id_token");
            throw new GoogleAuthException("Google did not return an id_token");
        }
        return verifyIdToken(idToken);
    }

    // يتحقق من id_token عبر Google tokeninfo، ثم يعيد التحقق محلياً
    // من aud و iss و exp و email_verified. أي فشل = رفض آمن.
    public GoogleUser verifyIdToken(String idToken) {
        if (!isEnabled()) {
            throw new GoogleNotConfiguredException();
        }
        if (idToken == null || idToken.isBlank()) {
            throw new GoogleAuthException("missing id_token");
        }
        String url = TOKENINFO_ENDPOINT + "?id_token=" + encode(idToken.trim());
        String body = get(url);
        JsonNode info;
        try {
            info = mapper.readTree(body);
        } catch (IOException e) {
            log.warn("Could not parse Google tokeninfo response");
            throw new GoogleAuthException("invalid tokeninfo response");
        }
        return validateTokenInfo(info, clientId);
    }

    // التحقق المحلي من مطالبات tokeninfo. static لكي تُختبَر وحدها.
    // يرفض الرمز إن كان aud غير مطابق، أو iss غير معروف، أو منتهياً،
    // أو البريد غير موثّق، أو بلا بريد أو بلا معرّف مستخدم.
    static GoogleUser validateTokenInfo(JsonNode info, String expectedClientId) {
        String error = textOrNull(info, "error");
        if (error != null) {
            log.warn("Google tokeninfo reported an error");
            throw new GoogleAuthException("Google rejected the id_token");
        }
        String aud = textOrNull(info, "aud");
        if (aud == null || !aud.equals(expectedClientId)) {
            log.warn("Google id_token audience does not match this application");
            throw new GoogleAuthException("id_token audience mismatch");
        }
        String iss = textOrNull(info, "iss");
        if (iss == null || !VALID_ISSUERS.contains(iss)) {
            log.warn("Google id_token issuer is not recognised");
            throw new GoogleAuthException("id_token issuer mismatch");
        }
        String expRaw = textOrNull(info, "exp");
        long exp;
        try {
            exp = Long.parseLong(expRaw == null ? "" : expRaw);
        } catch (NumberFormatException e) {
            throw new GoogleAuthException("id_token has no valid expiry");
        }
        if (Instant.ofEpochSecond(exp).isBefore(Instant.now())) {
            throw new GoogleAuthException("id_token is expired");
        }
        String email = textOrNull(info, "email");
        if (email == null || email.isBlank()) {
            throw new GoogleAuthException("id_token has no email");
        }
        String verified = textOrNull(info, "email_verified");
        if (!"true".equalsIgnoreCase(verified)) {
            log.warn("Google account email is not verified");
            throw new GoogleAuthException("Google email is not verified");
        }
        String sub = textOrNull(info, "sub");
        if (sub == null || sub.isBlank()) {
            throw new GoogleAuthException("id_token has no subject");
        }
        String name = textOrNull(info, "name");
        return new GoogleUser(sub, email.trim().toLowerCase(), name);
    }

    private String postForm(String url, String form) {
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(HTTP_TIMEOUT)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form, StandardCharsets.UTF_8))
                .build();
        return send(request);
    }

    private String get(String url) {
        HttpRequest request = HttpRequest.newBuilder(URI.create(url))
                .timeout(HTTP_TIMEOUT)
                .GET()
                .build();
        return send(request);
    }

    private String send(HttpRequest request) {
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                // لا نسجّل جسم الرد ولا الرابط (قد يحتوي الرمز).
                log.warn("Google request failed with HTTP {}", response.statusCode());
                throw new GoogleAuthException("Google request failed");
            }
            return response.body();
        } catch (GoogleAuthException e) {
            throw e;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("Google request was interrupted");
            throw new GoogleAuthException("Google request failed");
        } catch (IOException e) {
            log.warn("Google request failed: {}", e.getClass().getSimpleName());
            throw new GoogleAuthException("Google request failed");
        }
    }

    private String readStringField(String json, String field) {
        try {
            JsonNode node = mapper.readTree(json);
            return textOrNull(node, field);
        } catch (IOException e) {
            log.warn("Could not parse Google response");
            throw new GoogleAuthException("invalid Google response");
        }
    }

    private static String textOrNull(JsonNode node, String field) {
        if (node == null || !node.has(field) || node.get(field).isNull()) return null;
        return node.get(field).asText();
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }

    // هوية مستخدم موثّقة من Google. sub هو المعرّف الثابت لدى Google.
    public record GoogleUser(String sub, String email, String name) {}

    // تُرمى عندما لا تكون إعدادات Google مضبوطة (الميزة معطّلة).
    public static class GoogleNotConfiguredException extends RuntimeException {
        public GoogleNotConfiguredException() {
            super("Google sign-in is not configured");
        }
    }

    // تُرمى عند أي فشل في تبادل code أو التحقق من id_token.
    // الرسالة داخلية فقط ولا تصل للمستخدم أبداً.
    public static class GoogleAuthException extends RuntimeException {
        public GoogleAuthException(String message) {
            super(message);
        }
    }
}
