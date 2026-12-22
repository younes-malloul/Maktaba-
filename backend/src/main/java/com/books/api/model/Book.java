package com.books.api.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "books")
public class Book {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // الطول 300 مطابق لحدّ التحقق في BookRequest؛ بدونه كان العمود
    // varchar(255) فيقطع قاعدة البيانات أي عنوان بين 256 و300 حرفاً
    // بخطأ بعد أن يقبله التحقق.
    @Column(nullable = false, length = 300)
    private String title;

    private String author;

    // اسم العمود في قاعدة البيانات publication_year وليس year، لأن year
    // كلمة محجوزة في H2 وMySQL وتكسر إنشاء الجدول (DDL). JSON يبقى year.
    @Column(name = "publication_year")
    private Integer year;

    private String category;

    @Column(columnDefinition = "TEXT")
    private String summary;

    // true = الكتاب ملكية عامة (نص كامل مسموح)، false = ملخص فقط
    private boolean publicDomain = false;

    @Column(columnDefinition = "TEXT")
    private String fullText;

    // رابط شراء بالعمولة (أمازون أو غيره) للكتب الحديثة فقط.
    // يبقى فارغاً للكتب ذات الملكية العامة. لا يحتاج دوميناً مملوكاً.
    // الطول 2000 مطابق لحدّ التحقق في BookRequest.
    @Column(length = 2000)
    private String buyLink;

    // المسار النسبي لملف PDF المخزّن (للكتب ذات الملكية العامة فقط).
    // الملف نفسه يعيش خارج شجرة الكود، في المجلد المحدد بـ PDF_STORAGE_DIR.
    // لا يُكشف المسار الخام في الواجهة أبداً — انظر pdfUrl أدناه.
    @JsonIgnore
    private String pdfPath;

    // رابط التنزيل العام للملف، لكي يستخدمه القارئ في الواجهة الأمامية.
    // يُبنى من معرّف الكتاب فقط، لا من مسار نظام الملفات.
    @JsonProperty("pdfUrl")
    public String getPdfUrl() {
        if (pdfPath == null || pdfPath.isBlank() || id == null) return null;
        return "/api/books/" + id + "/pdf";
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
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
    public String getPdfPath() { return pdfPath; }
    public void setPdfPath(String pdfPath) { this.pdfPath = pdfPath; }
}
