package com.books.api.controller;

import com.books.api.security.GoogleAuthService.GoogleAuthException;
import com.books.api.security.GoogleAuthService.GoogleNotConfiguredException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartException;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

// كل خطأ يصل للمستخدم رسالة عامة واحدة، بلا أي تفصيل داخلي أبداً:
// لا Stack Trace، ولا رسائل SQL، ولا أسماء جداول أو أعمدة،
// ولا أسماء أصناف استثناءات. التفاصيل الكاملة تُسجَّل في سجلات
// الخادم فقط (log)، لكي تُشخَّص دون أن تُكشف.
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    // رسالة الخطأ العام الوحيدة للفشل غير المتوقع.
    private static final String UNEXPECTED_ERROR = "حدث خطأ غير متوقع، حاول لاحقاً";

    private static ResponseEntity<Map<String, Object>> errorBody(HttpStatus status, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", message);
        return ResponseEntity.status(status).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> validationError(MethodArgumentNotValidException e) {
        Map<String, String> fieldErrors = e.getBindingResult().getFieldErrors().stream()
                .collect(Collectors.toMap(
                        error -> error.getField(),
                        error -> error.getDefaultMessage() == null ? "invalid" : error.getDefaultMessage(),
                        (first, second) -> first,
                        LinkedHashMap::new));
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", "validation failed");
        body.put("fields", fieldErrors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> statusError(ResponseStatusException e) {
        // كل أسباب ResponseStatusException في الكود رسائل عامة مقصودة
        // (مثل "invalid credentials")، فهي آمنة كما هي.
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", e.getReason() == null ? e.getStatusCode().toString() : e.getReason());
        return ResponseEntity.status(e.getStatusCode()).body(body);
    }

    // جسم طلب غير صالح (JSON مكسور مثلاً)، أو معامل مسار/استعلام
    // من نوع خاطئ، أو معامل مفقود: 400 عام، دون تفصيل داخلي.
    @ExceptionHandler({HttpMessageNotReadableException.class,
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class})
    public ResponseEntity<Map<String, Object>> badRequest(Exception e) {
        log.warn("Bad request: {}", e.getClass().getSimpleName());
        return errorBody(HttpStatus.BAD_REQUEST, "invalid request");
    }

    // ملف أكبر من الحد: 400 عام، دون ذكر حدود الخادم الداخلية.
    @ExceptionHandler({MaxUploadSizeExceededException.class, MultipartException.class})
    public ResponseEntity<Map<String, Object>> uploadTooLarge(Exception e) {
        log.warn("Upload rejected: {}", e.getClass().getSimpleName());
        return errorBody(HttpStatus.BAD_REQUEST, "file is too large");
    }

    // تعارض في قاعدة البيانات (مثلاً سباق تسجيل بنفس البريد):
    // 409 عام، دون رسالة SQL أو اسم قيد.
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> conflict(DataIntegrityViolationException e) {
        log.warn("Data integrity conflict: {}", e.getClass().getSimpleName());
        return errorBody(HttpStatus.CONFLICT, "conflict");
    }

    // تسجيل الدخول بجوجل غير مفعّل (إعدادات البيئة غائبة): 503 عام.
    @ExceptionHandler(GoogleNotConfiguredException.class)
    public ResponseEntity<Map<String, Object>> googleNotConfigured(GoogleNotConfiguredException e) {
        return errorBody(HttpStatus.SERVICE_UNAVAILABLE, "تسجيل الدخول بجوجل غير مفعّل بعد");
    }

    // أي فشل في تبادل code أو التحقق من id_token لدى Google: 503 عام.
    // لا يُكشف إن كان السبب شبكة أم رمزاً مرفوضاً أم إعداداً خاطئاً.
    @ExceptionHandler(GoogleAuthException.class)
    public ResponseEntity<Map<String, Object>> googleAuthFailed(GoogleAuthException e) {
        log.warn("Google sign-in failed: {}", e.getMessage());
        return errorBody(HttpStatus.SERVICE_UNAVAILABLE, "تعذّر تسجيل الدخول بجوجل حالياً، حاول لاحقاً");
    }

    // أي استثناء آخر غير معالَج: 500 بالرسالة العامة الوحيدة،
    // والتفاصيل الكاملة في سجلات الخادم فقط.
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> unexpected(Exception e) {
        log.error("Unexpected server error", e);
        return errorBody(HttpStatus.INTERNAL_SERVER_ERROR, UNEXPECTED_ERROR);
    }
}
