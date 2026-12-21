package com.books.api.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class SummaryRequest {

    @NotNull(message = "bookId is required")
    private Long bookId;

    // NotBlank إلزامي: Size وحده يسمح بـ null، وكان null يسبب
    // NullPointerException عند trim() في نقاط النهاية (خطأ 500).
    @NotBlank(message = "text is required")
    @Size(min = 20, max = 2000, message = "text must be between 20 and 2000 characters")
    private String text;

    @Min(value = 1, message = "rating must be between 1 and 5")
    @Max(value = 5, message = "rating must be between 1 and 5")
    private int rating;

    public Long getBookId() { return bookId; }
    public void setBookId(Long bookId) { this.bookId = bookId; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public int getRating() { return rating; }
    public void setRating(int rating) { this.rating = rating; }
}
