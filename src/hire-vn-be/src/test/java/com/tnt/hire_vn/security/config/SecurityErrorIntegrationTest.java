package com.tnt.hire_vn.security.config;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.tnt.hire_vn.support.AbstractPostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.web.servlet.MockMvc;

class SecurityErrorIntegrationTest extends AbstractPostgresIntegrationTest {

    @Autowired private MockMvc mockMvc;

    @Test
    void unauthenticatedApiRequest_shouldUseTheGlobalErrorContract() throws Exception {
        mockMvc.perform(get("/api/v1/candidate/resumes"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHENTICATED"))
                .andExpect(jsonPath("$.error.message").value("Authentication is required"));
    }

    @Test
    void forbiddenApiRequest_shouldUseTheGlobalErrorContract() throws Exception {
        mockMvc.perform(get("/api/v1/hr/jobs").with(user("candidate").roles("CANDIDATE")))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error.code").value("ACCESS_DENIED"))
                .andExpect(
                        jsonPath("$.error.message")
                                .value("You are not allowed to access this resource"));
    }
}
