package com.tnt.hire_vn.resume.integration;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.common.audit.entity.AuditLog;
import com.tnt.hire_vn.common.audit.enums.AuditAction;
import com.tnt.hire_vn.common.audit.repository.AuditLogRepository;
import com.tnt.hire_vn.resume.entity.Resume;
import com.tnt.hire_vn.resume.entity.ResumeParseJob;
import com.tnt.hire_vn.resume.enums.ParsingStatus;
import com.tnt.hire_vn.resume.enums.ResumeParseJobErrorCode;
import com.tnt.hire_vn.resume.enums.ResumeParseJobStatus;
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
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

class ResumeApiIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String RESUMES_PATH = "/api/v1/candidate/resumes";

    private static final String PASSWORD = "Password123!";

    private static final String STORED_FILE_PATH = "test-storage/resume.pdf";

    private static final Instant DELETED_AT = Instant.parse("2026-01-01T00:00:00Z");

    private static final byte[] PDF_BYTES = PdfTestData.textPdf("Candidate resume");

    @Autowired private MockMvc mockMvc;

    @Autowired private UserRepository userRepository;

    @Autowired private ResumeRepository resumeRepository;

    @Autowired private ResumeParseJobRepository resumeParseJobRepository;

    @Autowired private PasswordEncoder passwordEncoder;

    @Autowired private JwtService jwtService;

    @Autowired private AuditLogRepository auditLogRepository;

    /*
     * External object-storage boundary only.
     * ResumeService, repositories, Security and PostgreSQL remain real.
     */
    @MockitoBean private StorageService storageService;

    @BeforeEach
    void setUp() {
        cleanTestDatabase();

        when(storageService.upload(
                        anyString(), any(InputStream.class), anyLong(), eq("application/pdf")))
                .thenReturn(STORED_FILE_PATH);
    }

    @Test
    void uploadResume_withValidPdf_shouldCreateResumeAndQueueParseJob() throws Exception {

        // Arrange
        User candidate = createUser("candidate.upload@example.com", UserRole.CANDIDATE);

        MockMultipartFile file = pdfFile("candidate-resume.pdf");

        // Act + Assert API
        uploadResume(candidate, file)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.candidateId").value(candidate.getId()))
                .andExpect(jsonPath("$.fileName").value("candidate-resume.pdf"))
                .andExpect(jsonPath("$.fileType").value("PDF"))
                .andExpect(jsonPath("$.filePath").value(STORED_FILE_PATH))
                .andExpect(jsonPath("$.parsingStatus").value("PENDING"));

        // Assert resume persisted
        assertEquals(1, resumeRepository.count());

        Resume resume = resumeRepository.findAll().stream().findFirst().orElseThrow();

        assertEquals(candidate.getId(), resume.getCandidate().getId());

        assertEquals("candidate-resume.pdf", resume.getFileName());

        assertEquals("PDF", resume.getFileType());

        assertEquals(STORED_FILE_PATH, resume.getFilePath());

        assertEquals(ParsingStatus.PENDING, resume.getParsingStatus());

        assertNull(resume.getDeletedAt());

        // Assert parsing job persisted
        assertEquals(1, resumeParseJobRepository.count());

        ResumeParseJob parseJob =
                resumeParseJobRepository.findAll().stream().findFirst().orElseThrow();

        assertEquals(ResumeParseJobStatus.QUEUED, parseJob.getStatus());

        assertEquals(1, parseJob.getAttemptNumber());

        assertNull(parseJob.getStartedAt());
        assertNull(parseJob.getCompletedAt());
        assertNull(parseJob.getErrorCode());

        // Assert external storage boundary was called
        ArgumentCaptor<String> objectKeyCaptor = ArgumentCaptor.forClass(String.class);

        verify(storageService)
                .upload(
                        objectKeyCaptor.capture(),
                        any(InputStream.class),
                        eq((long) PDF_BYTES.length),
                        eq("application/pdf"));

        String objectKey = objectKeyCaptor.getValue();

        assertTrue(objectKey.startsWith("resumes/" + candidate.getId() + "/"));

        assertTrue(objectKey.endsWith(".pdf"));

        assertFalse(objectKey.endsWith("/candidate-resume.pdf"));

        String storedFileName = objectKey.substring(objectKey.lastIndexOf('/') + 1);

        assertNotEquals("candidate-resume.pdf", storedFileName);
    }

    @Test
    void uploadResume_withInvalidFileType_shouldReturnBadRequest() throws Exception {

        // Arrange
        User candidate = createUser("candidate.invalid-file@example.com", UserRole.CANDIDATE);

        MockMultipartFile file =
                new MockMultipartFile(
                        "file",
                        "resume.txt",
                        "text/plain",
                        "not a pdf".getBytes(StandardCharsets.UTF_8));

        // Act + Assert
        uploadResume(candidate, file)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.message").value("Only PDF resume files are allowed"))
                .andExpect(jsonPath("$.path").value(RESUMES_PATH));

        assertEquals(0, resumeRepository.count());

        assertEquals(0, resumeParseJobRepository.count());
    }

    @Test
    void uploadResume_withFakePdfBytes_shouldRejectBeforeStorageOrPersistence() throws Exception {
        User candidate = createUser("candidate.fake-pdf@example.com", UserRole.CANDIDATE);
        MockMultipartFile file =
                new MockMultipartFile(
                        "file",
                        "fake.pdf",
                        "application/pdf",
                        "this is not a PDF container".getBytes(StandardCharsets.UTF_8));

        uploadResume(candidate, file)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.message").value("Resume file must be a valid PDF"));

        assertEquals(0, resumeRepository.count());
        assertEquals(0, resumeParseJobRepository.count());
        verify(storageService, org.mockito.Mockito.never())
                .upload(anyString(), any(InputStream.class), anyLong(), eq("application/pdf"));
    }

    @Test
    void uploadResume_withMalformedPdfContainer_shouldRejectBeforeStorageOrPersistence()
            throws Exception {
        User candidate = createUser("candidate.malformed-pdf@example.com", UserRole.CANDIDATE);
        MockMultipartFile file =
                new MockMultipartFile(
                        "file",
                        "malformed.pdf",
                        "application/pdf",
                        "%PDF-1.7\nnot-a-complete-pdf".getBytes(StandardCharsets.UTF_8));

        uploadResume(candidate, file)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.error.message").value("Resume file must be a valid PDF"));

        assertEquals(0, resumeRepository.count());
        assertEquals(0, resumeParseJobRepository.count());
        verify(storageService, org.mockito.Mockito.never())
                .upload(anyString(), any(InputStream.class), anyLong(), eq("application/pdf"));
    }

    @Test
    void uploadResume_withValidEmptyPdf_shouldBeAcceptedWithoutTextExtraction() throws Exception {
        User candidate = createUser("candidate.empty-pdf@example.com", UserRole.CANDIDATE);
        MockMultipartFile file =
                new MockMultipartFile(
                        "file", "scanned.pdf", "application/pdf", PdfTestData.emptyPdf());

        uploadResume(candidate, file).andExpect(status().isCreated());

        assertEquals(1, resumeRepository.count());
        assertEquals(1, resumeParseJobRepository.count());
    }

    @Test
    void uploadResume_whenCandidateAlreadyHasThreeActiveResumes_shouldReturnBadRequest()
            throws Exception {

        // Arrange
        User candidate = createUser("candidate.limit@example.com", UserRole.CANDIDATE);

        createResume(candidate, "resume-1.pdf", null);
        createResume(candidate, "resume-2.pdf", null);
        createResume(candidate, "resume-3.pdf", null);

        // Act + Assert
        uploadResume(candidate, pdfFile("resume-4.pdf"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.error.code").value("VALIDATION_FAILED"))
                .andExpect(
                        jsonPath("$.error.message").value("Candidate can upload up to 3 resumes"))
                .andExpect(jsonPath("$.path").value(RESUMES_PATH));

        assertEquals(3, resumeRepository.count());

        assertEquals(0, resumeParseJobRepository.count());
    }

    @Test
    void uploadResume_withHrToken_shouldReturnForbidden() throws Exception {

        // Arrange
        User hr = createUser("hr.resume@example.com", UserRole.HR);

        // Act + Assert
        uploadResume(hr, pdfFile("resume.pdf")).andExpect(status().isForbidden());

        assertEquals(0, resumeRepository.count());

        assertEquals(0, resumeParseJobRepository.count());
    }

    @Test
    void getResumes_shouldReturnOnlyActiveResumesOwnedByCandidate() throws Exception {

        // Arrange
        User candidate = createUser("candidate.list@example.com", UserRole.CANDIDATE);

        User anotherCandidate = createUser("candidate.other@example.com", UserRole.CANDIDATE);

        createResume(candidate, "first.pdf", null);

        createResume(candidate, "second.pdf", null);

        createResume(candidate, "deleted.pdf", DELETED_AT);

        createResume(anotherCandidate, "other-candidate.pdf", null);

        // Act + Assert
        mockMvc.perform(
                        get(RESUMES_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.pageSize").value(2))
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.data.length()").value(2))
                .andExpect(jsonPath("$.data[0].candidateId").value(candidate.getId()))
                .andExpect(jsonPath("$.data[1].candidateId").value(candidate.getId()))
                .andExpect(jsonPath("$.data[?(@.fileName == 'deleted.pdf')]").isEmpty())
                .andExpect(jsonPath("$.data[?(@.fileName == 'other-candidate.pdf')]").isEmpty());
    }

    @Test
    void deleteResume_withOwnerToken_shouldSoftDeleteResumeAndFailQueuedParseJob()
            throws Exception {

        // Arrange
        User candidate = createUser("candidate.delete@example.com", UserRole.CANDIDATE);

        uploadResume(candidate, pdfFile("delete-me.pdf")).andExpect(status().isCreated());

        Resume resume = resumeRepository.findAll().stream().findFirst().orElseThrow();

        Long resumeId = resume.getId();

        assertEquals(1, resumeParseJobRepository.count());

        // Act
        mockMvc.perform(
                        delete(RESUMES_PATH + "/{resumeId}", resumeId)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isNoContent());

        // Assert resume is soft deleted, not physically removed
        assertEquals(1, resumeRepository.count());

        Resume deletedResume = resumeRepository.findById(resumeId).orElseThrow();

        assertNotNull(deletedResume.getDeletedAt());

        assertEquals(ParsingStatus.FAILED, deletedResume.getParsingStatus());

        assertEquals(
                ResumeParseJobErrorCode.RESUME_DELETED.name(), deletedResume.getParsingError());

        // Assert queued parse job was invalidated
        assertEquals(1, resumeParseJobRepository.count());

        ResumeParseJob parseJob =
                resumeParseJobRepository.findAll().stream().findFirst().orElseThrow();

        assertEquals(ResumeParseJobStatus.FAILED, parseJob.getStatus());

        assertEquals(ResumeParseJobErrorCode.RESUME_DELETED.name(), parseJob.getErrorCode());

        assertNotNull(parseJob.getCompletedAt());

        assertEquals(1, auditLogRepository.count());

        AuditLog auditLog = auditLogRepository.findAll().stream().findFirst().orElseThrow();

        assertEquals(AuditAction.RESUME_SOFT_DELETED, auditLog.getAction());

        assertEquals(resumeId, auditLog.getEntityId());

        assertEquals(candidate.getId(), auditLog.getActor().getId());

        assertNotNull(auditLog.getCreatedAt());

        assertNotNull(auditLog.getBeforeState());

        assertNotNull(auditLog.getAfterState());

        assertFalse(auditLog.getBeforeState().get("deleted").asBoolean());

        assertTrue(auditLog.getAfterState().get("deleted").asBoolean());

        assertEquals(1, auditLog.getMetadata().get("interruptedParseJobCount").asInt());

        mockMvc.perform(
                        get(RESUMES_PATH)
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0))
                .andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void deleteResume_withAnotherCandidateToken_shouldReturnNotFound() throws Exception {

        // Arrange
        User owner = createUser("candidate.owner@example.com", UserRole.CANDIDATE);

        User anotherCandidate = createUser("candidate.attacker@example.com", UserRole.CANDIDATE);

        Resume resume = createResume(owner, "private-resume.pdf", null);

        // Act + Assert
        mockMvc.perform(
                        delete(RESUMES_PATH + "/{resumeId}", resume.getId())
                                .header(
                                        HttpHeaders.AUTHORIZATION,
                                        bearerTokenFor(anotherCandidate)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Resume not found with id: " + resume.getId()))
                .andExpect(jsonPath("$.path").value(RESUMES_PATH + "/" + resume.getId()));

        Resume unchangedResume = resumeRepository.findById(resume.getId()).orElseThrow();

        assertNull(unchangedResume.getDeletedAt());
    }

    @Test
    void deleteResume_whenResumeAlreadyDeleted_shouldReturnNotFound() throws Exception {

        // Arrange
        User candidate = createUser("candidate.deleted@example.com", UserRole.CANDIDATE);

        Resume deletedResume = createResume(candidate, "already-deleted.pdf", DELETED_AT);

        // Act + Assert
        mockMvc.perform(
                        delete(RESUMES_PATH + "/{resumeId}", deletedResume.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.error.code").value("RESOURCE_NOT_FOUND"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("Resume not found with id: " + deletedResume.getId()));

        Resume resume = resumeRepository.findById(deletedResume.getId()).orElseThrow();

        assertEquals(DELETED_AT, resume.getDeletedAt());
    }

    @Test
    void retryResumeParsing_withOwnedFailedResume_shouldQueueNewAttemptAndWriteAudit()
            throws Exception {

        // Arrange
        User candidate = createUser("candidate.retry@example.com", UserRole.CANDIDATE);
        Resume resume = createResume(candidate, "retry.pdf", null);
        resume.setParsingStatus(ParsingStatus.FAILED);
        resume.setParsingError(ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT.name());
        resumeRepository.save(resume);

        ResumeParseJob failedJob =
                ResumeParseJob.builder()
                        .resume(resume)
                        .requestedBy(candidate)
                        .attemptNumber(1)
                        .status(ResumeParseJobStatus.FAILED)
                        .aiProvider("GEMINI")
                        .aiModel("gemini-test")
                        .promptVersion("resume-extraction-v1")
                        .errorCode(ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT.name())
                        .completedAt(Instant.parse("2026-09-08T05:00:00Z"))
                        .build();
        resumeParseJobRepository.save(failedJob);

        // Act + Assert API
        mockMvc.perform(
                        post(RESUMES_PATH + "/{resumeId}/parse/retry", resume.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.id").value(resume.getId()))
                .andExpect(jsonPath("$.parsingStatus").value("PENDING"));

        // Assert immutable attempt history and safe audit data.
        assertEquals(2, resumeParseJobRepository.count());
        ResumeParseJob retryJob =
                resumeParseJobRepository
                        .findTopByResume_IdOrderByAttemptNumberDesc(resume.getId())
                        .orElseThrow();
        assertEquals(2, retryJob.getAttemptNumber());
        assertEquals(ResumeParseJobStatus.QUEUED, retryJob.getStatus());
        assertEquals(ResumeParseJobStatus.FAILED, failedJob.getStatus());

        Resume retriedResume = resumeRepository.findById(resume.getId()).orElseThrow();
        assertEquals(ParsingStatus.PENDING, retriedResume.getParsingStatus());
        assertNull(retriedResume.getParsingError());

        AuditLog auditLog = auditLogRepository.findAll().stream().findFirst().orElseThrow();
        assertEquals(AuditAction.RESUME_PARSE_RETRY_REQUESTED, auditLog.getAction());
        assertEquals(resume.getId(), auditLog.getEntityId());
        assertEquals(candidate.getId(), auditLog.getActor().getId());
        assertEquals(
                ResumeParseJobErrorCode.INVALID_EXTRACTED_TEXT.name(),
                auditLog.getMetadata().path("previousErrorCode").asText());
    }

    @Test
    void retryResumeParsing_withAnotherCandidateToken_shouldReturnNotFound() throws Exception {

        // Arrange
        User owner = createUser("candidate.retry-owner@example.com", UserRole.CANDIDATE);
        User attacker = createUser("candidate.retry-attacker@example.com", UserRole.CANDIDATE);
        Resume resume = createResume(owner, "private-retry.pdf", null);

        // Act + Assert
        mockMvc.perform(
                        post(RESUMES_PATH + "/{resumeId}/parse/retry", resume.getId())
                                .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(attacker)))
                .andExpect(status().isNotFound());

        assertEquals(0, resumeParseJobRepository.count());
        assertEquals(0, auditLogRepository.count());
    }

    private ResultActions uploadResume(User candidate, MockMultipartFile file) throws Exception {

        return mockMvc.perform(
                multipart(RESUMES_PATH)
                        .file(file)
                        .header(HttpHeaders.AUTHORIZATION, bearerTokenFor(candidate)));
    }

    private MockMultipartFile pdfFile(String fileName) {

        return new MockMultipartFile("file", fileName, "application/pdf", PDF_BYTES);
    }

    private User createUser(String email, UserRole role) {

        User user =
                User.builder()
                        .email(email)
                        .passwordHash(passwordEncoder.encode(PASSWORD))
                        .role(role)
                        .isActive(true)
                        .build();

        return userRepository.save(user);
    }

    private Resume createResume(User candidate, String fileName, Instant deletedAt) {

        Resume resume =
                Resume.builder()
                        .candidate(candidate)
                        .filePath("resumes/" + candidate.getId() + "/" + fileName)
                        .fileName(fileName)
                        .fileType("PDF")
                        .fileSize(100L)
                        .parsingStatus(ParsingStatus.PENDING)
                        .deletedAt(deletedAt)
                        .build();

        return resumeRepository.save(resume);
    }

    private String bearerTokenFor(User user) {

        return "Bearer " + jwtService.generateAccessToken(new CustomUserDetails(user));
    }
}
