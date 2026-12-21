package com.books.api.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// تغيير كلمة السر: لأي مستخدم مسجّل (عادي أو مسؤول — تغيير كلمة سر
// المسؤول يبقى في صفحة إعدادات المسؤول في الواجهة الأمامية).
// كلمة السر الحالية مطلوبة وتُتحقَّق منها، إلا لحساب أُنشئ بتسجيل
// دخول Google فقط ولم تُضبط له كلمة سر بعد: فهو بلا كلمة سر حالية،
// فيُسمح له بتعيين أول كلمة سر دونها (وهو مسجّل دخول برمز صالح).
// confirmNewPassword اختياري في الطلب، لكن الواجهة الأمامية ترسله
// دائماً؛ وإن أُرسل يجب أن يطابق كلمة السر الجديدة.
public class ChangePasswordRequest {

    // مطلوب فقط لمن لديه كلمة سر أصلاً.
    private String currentPassword;

    @NotBlank(message = "newPassword is required")
    @Size(min = 8, message = "newPassword must be at least 8 characters")
    private String newPassword;

    @Size(min = 8, message = "confirmNewPassword must be at least 8 characters")
    private String confirmNewPassword;

    public String getCurrentPassword() { return currentPassword; }
    public void setCurrentPassword(String currentPassword) { this.currentPassword = currentPassword; }
    public String getNewPassword() { return newPassword; }
    public void setNewPassword(String newPassword) { this.newPassword = newPassword; }
    public String getConfirmNewPassword() { return confirmNewPassword; }
    public void setConfirmNewPassword(String confirmNewPassword) { this.confirmNewPassword = confirmNewPassword; }
}
