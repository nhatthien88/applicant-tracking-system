package com.tnt.hire_vn.resume.integration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;

import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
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
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

class ResumeUploadConcurrencyIntegrationTest extends AbstractPostgresIntegrationTest {
    private static final String RESUMES_PATH = "/api/v1/candidate/resumes";
    private static final String PASSWORD = "Password123!";

    @Autowired private MockMvc mockMvc;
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
    }

    @Test
    void uploadResume_whenTwoRequestsRaceForLastSlot_shouldPersistOneAndDeleteLoserObject()
            throws Exception {
        User candidate = createCandidate("candidate.upload-race@example.com");
        createResume(candidate, "existing-one.pdf");
        createResume(candidate, "existing-two.pdf");

        CyclicBarrier storageBarrier = new CyclicBarrier(2);
        List<String> uploadedObjectKeys = new ArrayList<>();
        when(storageService.upload(
                        anyString(), any(InputStream.class), anyLong(), eq("application/pdf")))
                .thenAnswer(
                        invocation -> {
                            String objectKey = invocation.getArgument(0);
                            synchronized (uploadedObjectKeys) {
                                uploadedObjectKeys.add(objectKey);
                            }
                            storageBarrier.await(10, TimeUnit.SECONDS);
                            return objectKey;
                        });

        List<MockHttpServletResponse> responses =
                executeConcurrently(
                        () -> upload(candidate, "concurrent-one.pdf"),
                        () -> upload(candidate, "concurrent-two.pdf"));

        List<MockHttpServletResponse> createdResponses =
                responses.stream().filter(response -> response.getStatus() == 201).toList();
        List<MockHttpServletResponse> rejectedResponses =
                responses.stream().filter(response -> response.getStatus() == 400).toList();

        assertEquals(1, createdResponses.size());
        assertEquals(1, rejectedResponses.size());
        assertEquals(
                "Candidate can upload up to 3 resumes",
                jsonMapper
                        .readTree(rejectedResponses.getFirst().getContentAsString())
                        .path("error")
                        .path("message")
                        .asText());
        assertEquals(3, resumeRepository.countByCandidate_IdAndDeletedAtIsNull(candidate.getId()));
        assertEquals(1, resumeParseJobRepository.count());

        String successfulObjectPath =
                jsonMapper
                        .readTree(createdResponses.getFirst().getContentAsString())
                        .path("filePath")
                        .asText();
        assertEquals(2, uploadedObjectKeys.size());
        String losingObjectPath =
                uploadedObjectKeys.stream()
                        .filter(objectKey -> !objectKey.equals(successfulObjectPath))
                        .findFirst()
                        .orElseThrow();
        assertTrue(!losingObjectPath.isBlank());
        verify(storageService).delete(losingObjectPath);
    }

    @SafeVarargs
    private final List<MockHttpServletResponse> executeConcurrently(
            Callable<MockHttpServletResponse>... requests) throws Exception {
        ExecutorService executor = Executors.newFixedThreadPool(requests.length);
        try {
            List<Future<MockHttpServletResponse>> futures = new ArrayList<>();
            for (Callable<MockHttpServletResponse> request : requests) {
                futures.add(executor.submit(request));
            }

            List<MockHttpServletResponse> responses = new ArrayList<>();
            for (Future<MockHttpServletResponse> future : futures) {
                responses.add(future.get(20, TimeUnit.SECONDS));
            }
            return responses;
        } finally {
            executor.shutdownNow();
            executor.awaitTermination(5, TimeUnit.SECONDS);
        }
    }

    private MockHttpServletResponse upload(User candidate, String fileName) throws Exception {
        MockMultipartHttpServletRequestBuilder request =
                multipart(RESUMES_PATH)
                        .file(
                                new MockMultipartFile(
                                        "file",
                                        fileName,
                                        "application/pdf",
                                        PdfTestData.emptyPdf()))
                        .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate));
        return mockMvc.perform(request).andReturn().getResponse();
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

    private void createResume(User candidate, String fileName) {
        resumeRepository.save(
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/" + candidate.getId() + "/" + fileName)
                        .fileName(fileName)
                        .fileType("PDF")
                        .fileSize(100L)
                        .parsingStatus(ParsingStatus.PENDING)
                        .build());
    }

    private String bearerTokenFor(User user) {
        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
