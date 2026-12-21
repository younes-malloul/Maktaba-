package com.books.api.repository;

import com.books.api.model.SupportLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SupportLinkRepository extends JpaRepository<SupportLink, Long> {
    List<SupportLink> findByActiveTrue();
}
