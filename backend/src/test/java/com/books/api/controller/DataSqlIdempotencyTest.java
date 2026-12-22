package com.books.api.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DataSourceUtils;
import org.springframework.jdbc.datasource.init.ScriptUtils;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.Connection;

import static org.junit.jupiter.api.Assertions.assertEquals;

// data.sql يُشغَّل عند كل إقلاع (spring.sql.init.mode=always)،
// فيجب أن يكون آمناً عند التكرار: تشغيله مرتين لا يضيف إلا
// الكتب الثلاثة مرة واحدة، لا ستة صفوف.
@SpringBootTest
@Transactional
class DataSqlIdempotencyTest {

    @Autowired
    private DataSource dataSource;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void runningDataSqlTwiceSeedsOnlyThreeBooks() throws Exception {
        Connection connection = DataSourceUtils.getConnection(dataSource);
        try {
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("data.sql"));
            ScriptUtils.executeSqlScript(connection, new ClassPathResource("data.sql"));
        } finally {
            DataSourceUtils.releaseConnection(connection, dataSource);
        }
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM books", Integer.class);
        assertEquals(3, count);
    }
}
