package com.books.api.dto;

import com.books.api.model.SummaryStatus;
import com.books.api.model.UserSummary;

import java.time.Instant;

// ما يُعاد عن ملخص قارئ: لا يُسرَّب كيان Book الكامل ولا أي بيانات داخلية.
public class SummaryDto {

    private Long id;
    private Long bookId;
    private String bookTitle;
    private String authorName;
    private String text;
    private int rating;
    private SummaryStatus status;
    private Instant createdAt;

    public SummaryDto() {}

    public SummaryDto(UserSummary summary) {
        this.id = summary.getId();
        this.bookId = summary.getBook().getId();
        this.bookTitle = summary.getBook().getTitle();
        this.authorName = summary.getAuthorName();
        this.text = summary.getText();
        this.rating = summary.getRating();
        this.status = summary.getStatus();
        this.createdAt = summary.getCreatedAt();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getBookId() { return bookId; }
    public void setBookId(Long bookId) { this.bookId = bookId; }
    public String getBookTitle() { return bookTitle; }
    public void setBookTitle(String bookTitle) { this.bookTitle = bookTitle; }
    public String getAuthorName() { return authorName; }
    public void setAuthorName(String authorName) { this.authorName = authorName; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public int getRating() { return rating; }
    public void setRating(int rating) { this.rating = rating; }
    public SummaryStatus getStatus() { return status; }
    public void setStatus(SummaryStatus status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
