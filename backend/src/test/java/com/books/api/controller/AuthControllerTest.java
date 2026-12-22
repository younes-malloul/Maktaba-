package com.books.api.controller;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// اختبارات تكامل ضد H2 في الذاكرة: المصادقة، تغيير كلمة السر،
// ونقاط Google وهي معطّلة (لا إعدادات Google في الاختبارات).
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthControllerTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    @Autowired
    private MockMvc mvc;

    private String loginAs(String identifier, String password) throws Exception {
        MvcResult result = mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"" + identifier
                                + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode body = MAPPER.readTree(result.getResponse().getContentAsString());
        return body.get("token").asText();
    }

    private String registerUser(String email, String password) throws Exception {
        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password
                                + "\",\"name\":\"Test User\"}"))
                .andExpect(status().isCreated());
        return loginAs(email, password);
    }

    @Test
    void googleStatusIsDisabledWithoutConfiguration() throws Exception {
        mvc.perform(get("/api/auth/google/status"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false));
    }

    @Test
    void googleStartReturns503WithGenericMessageWhenDisabled() throws Exception {
        mvc.perform(get("/api/auth/google/start"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value("تسجيل الدخول بجوجل غير مفعّل بعد"));
    }

    @Test
    void googleCallbackReturns503WithGenericMessageWhenDisabled() throws Exception {
        mvc.perform(post("/api/auth/google/callback")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"test-code\"}"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value("تسجيل الدخول بجوجل غير مفعّل بعد"));
    }

    @Test
    void regularUserCanChangePasswordWithCurrentPassword() throws Exception {
        String token = registerUser("user@example.com", "oldpassword1");

        mvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"oldpassword1\","
                                + "\"newPassword\":\"newpassword2\","
                                + "\"confirmNewPassword\":\"newpassword2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));

        // الدخول بكلمة السر الجديدة ينجح، وبالقديمة يفشل.
        loginAs("user@example.com", "newpassword2");
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"user@example.com\",\"password\":\"oldpassword1\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void changePasswordRejectsWrongCurrentPassword() throws Exception {
        String token = registerUser("user2@example.com", "oldpassword1");

        mvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"wrongpassword\","
                                + "\"newPassword\":\"newpassword2\","
                                + "\"confirmNewPassword\":\"newpassword2\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void changePasswordRejectsMismatchedConfirmation() throws Exception {
        String token = registerUser("user3@example.com", "oldpassword1");

        mvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"oldpassword1\","
                                + "\"newPassword\":\"newpassword2\","
                                + "\"confirmNewPassword\":\"different99\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void changePasswordRequiresLogin() throws Exception {
        mvc.perform(post("/api/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"oldpassword1\","
                                + "\"newPassword\":\"newpassword2\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanStillChangePassword() throws Exception {
        String token = loginAs("admin", "test-admin-pass");

        mvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"test-admin-pass\","
                                + "\"newPassword\":\"admin-new-pass1\","
                                + "\"confirmNewPassword\":\"admin-new-pass1\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));
    }

    @Test
    void summaryWithNullTextIs400Not500() throws Exception {
        String token = registerUser("user4@example.com", "oldpassword1");

        mvc.perform(post("/api/summaries")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookId\":1,\"rating\":5}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void pdfUploadResponseDoesNotLeakStoredPath() throws Exception {
        String adminToken = loginAs("admin", "test-admin-pass");

        MvcResult created = mvc.perform(post("/api/books")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Public Book\",\"publicDomain\":true}"))
                .andExpect(status().isCreated())
                .andReturn();
        long bookId = MAPPER.readTree(created.getResponse().getContentAsString())
                .get("id").asLong();

        MockMultipartFile pdf = new MockMultipartFile("file", "book.pdf",
                "application/pdf", "%PDF-1.4 fake content".getBytes());
        mvc.perform(multipart("/api/books/" + bookId + "/pdf")
                        .file(pdf)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pdfUrl").value("/api/books/" + bookId + "/pdf"))
                .andExpect(content().string(not(containsString("pdfPath"))));
    }

    @Test
    void nonAdminCannotCreateBook() throws Exception {
        String token = registerUser("user5@example.com", "oldpassword1");

        mvc.perform(post("/api/books")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Nope\",\"publicDomain\":true}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void errorBodyCarriesErrorOnlySoArabicFallbackShows() throws Exception {
        // جسم الخطأ يحمل error وحده، بلا message: الواجهة الأمامية
        // تعرض رسالتها العربية العامة، ولا تعرض نص الخادم الإنجليزي.
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"nobody@example.com\",\"password\":\"wrongpass1\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("invalid credentials"))
                .andExpect(jsonPath("$.message").doesNotExist());
    }

    @Test
    void jwtContainsNameClaimReadByGoogleRedirectPage() throws Exception {
        String token = registerUser("user6@example.com", "oldpassword1");
        String payloadJson = new String(java.util.Base64.getUrlDecoder()
                .decode(token.split("\\.")[1]), java.nio.charset.StandardCharsets.UTF_8);
        JsonNode payload = MAPPER.readTree(payloadJson);
        org.junit.jupiter.api.Assertions.assertEquals("Test User", payload.get("name").asText());
        org.junit.jupiter.api.Assertions.assertEquals("user6@example.com", payload.get("email").asText());
    }

    @Test
    void changePasswordAcceptsBlankConfirmation() throws Exception {
        String token = registerUser("user7@example.com", "oldpassword1");

        mvc.perform(post("/api/auth/change-password")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"currentPassword\":\"oldpassword1\","
                                + "\"newPassword\":\"newpassword2\","
                                + "\"confirmNewPassword\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ok").value(true));
    }

    @Test
    void summaryUsesSubmittedAuthorName() throws Exception {
        String adminToken = loginAs("admin", "test-admin-pass");
        MvcResult created = mvc.perform(post("/api/books")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Summary Book\",\"publicDomain\":true}"))
                .andExpect(status().isCreated())
                .andReturn();
        long bookId = MAPPER.readTree(created.getResponse().getContentAsString())
                .get("id").asLong();

        String token = registerUser("user8@example.com", "oldpassword1");
        mvc.perform(post("/api/summaries")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookId\":" + bookId
                                + ",\"authorName\":\"قارئ مختلف\","
                                + "\"text\":\"هذا ملخص طويل بما يكفي للاختبار.\",\"rating\":5}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authorName").value("قارئ مختلف"));
    }

    @Test
    void adminSupportLinksListIncludesInactiveLinks() throws Exception {
        String adminToken = loginAs("admin", "test-admin-pass");
        mvc.perform(post("/api/support-links")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Hidden Link\",\"url\":\"https://example.com/x\","
                                + "\"category\":\"Books\",\"active\":false}"))
                .andExpect(status().isCreated());

        // المسؤول يرى الرابط غير النشط في القائمة نفسها.
        mvc.perform(get("/api/support-links")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Hidden Link")));

        // العامة لا يرونه.
        mvc.perform(get("/api/support-links"))
                .andExpect(status().isOk())
                .andExpect(content().string(not(containsString("Hidden Link"))));
    }

    @Test
    void pdfUploadAcceptsRealPdfWithOctetStreamContentType() throws Exception {
        String adminToken = loginAs("admin", "test-admin-pass");
        MvcResult created = mvc.perform(post("/api/books")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Pdf Book\",\"publicDomain\":true}"))
                .andExpect(status().isCreated())
                .andReturn();
        long bookId = MAPPER.readTree(created.getResponse().getContentAsString())
                .get("id").asLong();

        // عملاء كثيرون يرسلون application/octet-stream لملف PDF حقيقي؛
        // البصمة "%PDF" هي المرجع، لا نوع المحتوى المعلن.
        MockMultipartFile pdf = new MockMultipartFile("file", "book.pdf",
                "application/octet-stream", "%PDF-1.4 fake content".getBytes());
        mvc.perform(multipart("/api/books/" + bookId + "/pdf")
                        .file(pdf)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pdfUrl").value("/api/books/" + bookId + "/pdf"));
    }
}
