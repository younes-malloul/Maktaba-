package com.books.api.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class CorsConfig {

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    @Bean
    public WebMvcConfigurer corsConfigurer() {
        // إزالة أي شرطة مائلة أخيرة من FRONTEND_URL: الأصل (Origin)
        // لا يحمل شرطة أخيرة أبداً، فقيمة "https://x.com/" كانت
        // لا تطابق أي طلب فيردّ المتصفح CORS بالرفض.
        String origin = frontendUrl == null ? "" : frontendUrl.replaceAll("/+$", "");
        return new WebMvcConfigurer() {
            @Override
            public void addCorsMappings(CorsRegistry registry) {
                // المصدر الوحيد المسموح: رابط الواجهة الأمامية من متغير البيئة
                // FRONTEND_URL. لا "*" أبداً.
                registry.addMapping("/api/**")
                        .allowedOrigins(origin)
                        .allowedMethods("GET", "POST", "PUT", "DELETE")
                        .allowedHeaders("*");
            }
        };
    }
}
