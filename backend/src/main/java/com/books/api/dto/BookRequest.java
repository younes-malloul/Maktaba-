package com.books.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// إنشاء كتاب أو تعديله (للإدارة فقط).
// القاعدة القانونية: إن لم يكن الكتاب ملكية عامة، يُرفض أي نص كامل،
// فلا يُخزَّن أبداً نص كتاب حديث محمي بحقوق النشر.
public class BookRequest {

    @NotBlank(message = "title is required")
    @Size(max = 300, message = "title must be at most 300 characters")
    private String title;

    @Size(max = 200, message = "author must be at most 200 characters")
    private String author;

    @Min(value = 1000, message = "year must be 1000 or later")
    @Max(value = 2100, message = "year must be 2100 or earlier")
    private Integer year;

    @Size(max = 100, message = "category must be at most 100 characters")
    private String category;

    @Size(max = 10000, message = "summary must be at most 10000 characters")
    private String summary;

    private boolean publicDomain = false;

    // حد أقصى للنص الكامل: بلا حد كان يمكن إرسال نص ضخم بلا قيد.
    @Size(max = 5000000, message = "fullText must be at most 5000000 characters")
    private String fullText;

    // رابط شراء فقط: يجب أن يبدأ بـ http:// أو https://،
    // فلا يُقبل مخطط غريب (مثل javascript:) في رابط يُعرض للمستخدم.
    @Pattern(regexp = "^https?://.+", message = "buyLink must start with http:// or https://")
    @Size(max = 2000, message = "buyLink must be at most 2000 characters")
    private String buyLink;

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public Integer getYear() { return year; }
    public void setYear(Integer year) { this.year = year; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public boolean isPublicDomain() { return publicDomain; }
    public void setPublicDomain(boolean publicDomain) { this.publicDomain = publicDomain; }
    public String getFullText() { return fullText; }
    public void setFullText(String fullText) { this.fullText = fullText; }
    public String getBuyLink() { return buyLink; }
    public void setBuyLink(String buyLink) { this.buyLink = buyLink; }
}
