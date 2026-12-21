package com.books.api.repository;

import com.books.api.model.SummaryStatus;
import com.books.api.model.UserSummary;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UserSummaryRepository extends JpaRepository<UserSummary, Long> {
    List<UserSummary> findByBookIdAndStatusOrderByCreatedAtDesc(Long bookId, SummaryStatus status);
    List<UserSummary> findByStatusOrderByCreatedAtDesc(SummaryStatus status);
}
