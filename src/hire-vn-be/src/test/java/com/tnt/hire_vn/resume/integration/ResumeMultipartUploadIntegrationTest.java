package com.tnt.hire_vn.resume.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.tnt.hire_vn.resume.repository.ResumeParseJobRepository;
import com.tnt.hire_vn.resume.repository.ResumeRepository;
import com.tnt.hire_vn.security.jwt.JwtService;
import com.tnt.hire_vn.security.userdetails.CustomUserDetails;
import com.tnt.hire_vn.storage.StorageService;
import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import com.tnt.hire_vn.support.PdfTestData;
import com.tnt.hire_vn.user.entity.User;
import com.tnt.hire_vn.user.enums.UserRole;
import com.tnt.hire_vn.user.repository.UserRepository;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.json.JsonMapper;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ResumeMultipartUploadIntegrationTest extends AbstractPostgresIntegrationTest {
    private static final String RESUMES_PATH = "/api/v1/candidate/resumes";
    private static final String PASSWORD = "Password123!";
    private static final String STORED_FILE_PATH = "test-storage/multipart-resume.pdf";
    private static final int TWO_MB = 2 * 1024 * 1024;
    private static final int FIVE_MB = 5 * 1024 * 1024;

    private final HttpClient httpClient = HttpClient.newHttpClient();

    @Value("${local.server.port}")
    private int port;

    @Autowired private UserRepository userRepository;
    @Autowired private ResumeRepository resumeRepository;
    @Autowired private ResumeParseJobRepository resumeParseJobRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JwtService jwtService;
    @Autowired private JsonMapper jsonMapper;

    @MockitoBean private StorageService storageService;

    @BeforeEach
    void setUp() {
        cleanTestDatabase();
        when(storageService.upload(
                        anyString(), any(InputStream.class), anyLong(), eq("application/pdf")))
                .thenReturn(STORED_FILE_PATH);
    }

    @Test
    void uploadResume_withTwoMbPdf_shouldBeAccepted() throws Exception {
        User candidate = createCandidate("candidate.multipart-2mb@example.com");

        HttpResponse<String> response =
                uploadResume(candidate, "resume-2mb.pdf", PdfTestData.paddedEmptyPdf(TWO_MB));

        assertEquals(201, response.statusCode());
        assertEquals(1, resumeRepository.count());
        assertEquals(1, resumeParseJobRepository.count());
        verify(storageService)
                .upload(
                        anyString(),
                        any(InputStream.class),
                        eq((long) TWO_MB),
                        eq("application/pdf"));
    }

    @Test
    void uploadResume_withExactlyFiveMbPdf_shouldBeAccepted() throws Exception {
        User candidate = createCandidate("candidate.multipart-5mb@example.com");

        HttpResponse<String> response =
                uploadResume(candidate, "resume-5mb.pdf", PdfTestData.paddedEmptyPdf(FIVE_MB));

        assertEquals(201, response.statusCode());
        assertEquals(1, resumeRepository.count());
        assertEquals(1, resumeParseJobRepository.count());
        verify(storageService)
                .upload(
                        anyString(),
                        any(InputStream.class),
                        eq((long) FIVE_MB),
                        eq("application/pdf"));
    }

    @Test
    void uploadResume_withFileLargerThanFiveMb_shouldReturnPayloadTooLarge() throws Exception {
        User candidate = createCandidate("candidate.multipart-oversized@example.com");

        HttpResponse<String> response =
                uploadResume(candidate, "resume-oversized.pdf", new byte[FIVE_MB + 1]);

        assertEquals(413, response.statusCode());
        var responseBody = jsonMapper.readTree(response.body());
        assertEquals(413, responseBody.path("status").asInt());
        assertEquals("PAYLOAD_TOO_LARGE", responseBody.path("error").path("code").asText());
        assertEquals(
                "Resume file must not exceed 5MB",
                responseBody.path("error").path("message").asText());
        assertEquals(RESUMES_PATH, responseBody.path("path").asText());
        assertEquals(0, resumeRepository.count());
        assertEquals(0, resumeParseJobRepository.count());
        verifyNoInteractions(storageService);
    }

    private User createCandidate(String email) {
        return userRepository.save(
                User.builder()
                        .email(email)
                        .passwordHash(passwordEncoder.encode(PASSWORD))
                        .role(UserRole.CANDIDATE)
                        .isActive(true)
                        .build());
    }

    private HttpResponse<String> uploadResume(User candidate, String fileName, byte[] fileBytes)
            throws Exception {
        String boundary = "----HireVnResumeBoundary";
        HttpRequest request =
                HttpRequest.newBuilder(URI.create("http://localhost:" + port + RESUMES_PATH))
                        .header("Authorization", bearerTokenFor(candidate))
                        .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                        .POST(
                                HttpRequest.BodyPublishers.ofByteArray(
                                        multipartBody(boundary, fileName, fileBytes)))
                        .build();
        return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private byte[] multipartBody(String boundary, String fileName, byte[] fileBytes)
            throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        write(output, "--" + boundary + "\r\n");
        write(
                output,
                "Content-Disposition: form-data; name=\"file\"; filename=\"" + fileName + "\"\r\n");
        write(output, "Content-Type: application/pdf\r\n\r\n");
        output.write(fileBytes);
        write(output, "\r\n--" + boundary + "--\r\n");
        return output.toByteArray();
    }

    private void write(ByteArrayOutputStream output, String value) throws Exception {
        output.write(value.getBytes(StandardCharsets.UTF_8));
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
