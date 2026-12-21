package com.books.api.security;

import com.books.api.security.GoogleAuthService.GoogleAuthException;
import com.books.api.security.GoogleAuthService.GoogleUser;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.time.Instant;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

// اختبارات وحدة للتحقق المحلي من مطالبات Google tokeninfo.
// لا تتصل هذه الاختبارات بـ Google إطلاقاً.
class GoogleAuthServiceTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String CLIENT_ID = "test-client-id.apps.googleusercontent.com";

    private static JsonNode info(String json) throws Exception {
        return MAPPER.readTree(json);
    }

    private static String validJson() {
        long exp = Instant.now().getEpochSecond() + 3600;
        return "{"
                + "\"iss\": \"https://accounts.google.com\","
                + "\"aud\": \"" + CLIENT_ID + "\","
                + "\"sub\": \"110123456789012345678\","
                + "\"email\": \"Test@Example.com\","
                + "\"email_verified\": \"true\","
                + "\"name\": \"Test User\","
                + "\"exp\": \"" + exp + "\""
                + "}";
    }

    @Test
    void validTokenInfoIsAcceptedAndEmailIsLowercased() throws Exception {
        GoogleUser user = GoogleAuthService.validateTokenInfo(info(validJson()), CLIENT_ID);
        assertEquals("110123456789012345678", user.sub());
        assertEquals("test@example.com", user.email());
        assertEquals("Test User", user.name());
    }

    @Test
    void wrongAudienceIsRejected() throws Exception {
        String json = validJson().replace(CLIENT_ID, "other-client.apps.googleusercontent.com");
        assertThrows(GoogleAuthException.class,
                () -> GoogleAuthService.validateTokenInfo(info(json), CLIENT_ID));
    }

    @Test
    void unknownIssuerIsRejected() throws Exception {
        String json = validJson().replace("https://accounts.google.com", "https://evil.example.com");
        assertThrows(GoogleAuthException.class,
                () -> GoogleAuthService.validateTokenInfo(info(json), CLIENT_ID));
    }

    @Test
    void expiredTokenIsRejected() throws Exception {
        long exp = Instant.now().getEpochSecond() - 10;
        String json = validJson().replaceAll("\"exp\": \"[0-9]+\"", "\"exp\": \"" + exp + "\"");
        assertThrows(GoogleAuthException.class,
                () -> GoogleAuthService.validateTokenInfo(info(json), CLIENT_ID));
    }

    @Test
    void unverifiedEmailIsRejected() throws Exception {
        String json = validJson().replace("\"email_verified\": \"true\"", "\"email_verified\": \"false\"");
        assertThrows(GoogleAuthException.class,
                () -> GoogleAuthService.validateTokenInfo(info(json), CLIENT_ID));
    }

    @Test
    void missingEmailIsRejected() throws Exception {
        String json = validJson().replace("\"email\": \"Test@Example.com\",", "");
        assertThrows(GoogleAuthException.class,
                () -> GoogleAuthService.validateTokenInfo(info(json), CLIENT_ID));
    }

    @Test
    void errorFieldIsRejected() throws Exception {
        String json = "{\"error\": \"invalid_token\", \"error_description\": \"Invalid Value\"}";
        assertThrows(GoogleAuthException.class,
                () -> GoogleAuthService.validateTokenInfo(info(json), CLIENT_ID));
    }

    @Test
    void shortIssuerFormIsAccepted() throws Exception {
        String json = validJson().replace("https://accounts.google.com", "accounts.google.com");
        GoogleUser user = GoogleAuthService.validateTokenInfo(info(json), CLIENT_ID);
        assertEquals("test@example.com", user.email());
    }
}
