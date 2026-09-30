package com.tnt.hire_vn.security.config;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;

class CorsIntegrationTest extends AbstractPostgresIntegrationTest {

    private static final String CANDIDATE_RESUMES_PATH = "/api/v1/candidate/resumes";
    private static final String ALLOWED_ORIGIN = "http://localhost:3000";
    private static final String REJECTED_ORIGIN = "https://unapproved.example.com";

    @Autowired private MockMvc mockMvc;

    @Test
    void preflight_fromAllowedOrigin_shouldReturnConfiguredCorsHeaders() throws Exception {
        mockMvc.perform(
                        options(CANDIDATE_RESUMES_PATH)
                                .header(HttpHeaders.ORIGIN, ALLOWED_ORIGIN)
                                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                                .header(
                                        HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS,
                                        HttpHeaders.AUTHORIZATION + "," + HttpHeaders.CONTENT_TYPE))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ALLOWED_ORIGIN))
                .andExpect(
                        header().string(
                                        HttpHeaders.ACCESS_CONTROL_ALLOW_METHODS,
                                        containsString("POST")))
                .andExpect(
                        header().string(
                                        HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS,
                                        containsString(HttpHeaders.AUTHORIZATION)))
                .andExpect(
                        header().string(
                                        HttpHeaders.ACCESS_CONTROL_ALLOW_HEADERS,
                                        containsString(HttpHeaders.CONTENT_TYPE)));
    }

    @Test
    void preflight_fromUnapprovedOrigin_shouldBeRejected() throws Exception {
        mockMvc.perform(
                        options(CANDIDATE_RESUMES_PATH)
                                .header(HttpHeaders.ORIGIN, REJECTED_ORIGIN)
                                .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN));
    }
}
