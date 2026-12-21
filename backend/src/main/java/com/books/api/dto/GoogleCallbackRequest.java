package com.books.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// طلب إكمال تسجيل الدخول بجوجل: code الذي أعادته Google بعد التفويض.
// redirectUri اختياري: إن استعملت الواجهة الأمامية صفحة رد خاصة بها
// بدلاً من GOOGLE_REDIRECT_URI، تمرّرها هنا، وإلا يُستعمل المضبوط
// في متغيرات البيئة.
public class GoogleCallbackRequest {

    @NotBlank(message = "code is required")
    @Size(max = 2000, message = "code must be at most 2000 characters")
    private String code;

    @Size(max = 2000, message = "redirectUri must be at most 2000 characters")
    private String redirectUri;

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getRedirectUri() { return redirectUri; }
    public void setRedirectUri(String redirectUri) { this.redirectUri = redirectUri; }
}
