package com.tnt.hire_vn.common.ai.resume;

import com.tnt.hire_vn.common.ai.gemini.config.GeminiProperties;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

@Component
public class GeminiResumeExtractionClient implements ResumeExtractionClient {

    private final int maxInputChars;
    private final int maxOutputTokens;

    private static final String INTERACTIONS_PATH = "/v1beta/interactions";

    private static final String PROMPT_RESOURCE = "ai/prompts/resume-extraction-prompt.txt";

    private final RestClient restClient;
    private final JsonMapper jsonMapper;
    private final ResumeExtractionSchema resumeExtractionSchema;
    private final String model;
    private final String promptTemplate;

    public GeminiResumeExtractionClient(
            GeminiProperties properties,
            JsonMapper jsonMapper,
            ResumeExtractionSchema resumeExtractionSchema) {
        this.restClient =
                RestClient.builder()
                        .baseUrl(properties.baseUrl())
                        .defaultHeader("x-goog-api-key", properties.apiKey())
                        .requestFactory(requestFactory(properties))
                        .build();

        this.model = properties.model();
        this.maxInputChars = properties.maxInputChars();
        this.maxOutputTokens = properties.maxOutputTokens();
        this.jsonMapper = jsonMapper;
        this.resumeExtractionSchema = resumeExtractionSchema;
        this.promptTemplate = loadPromptTemplate();
    }

    /**
     * Extracts structured information from raw resume text using Gemini.
     *
     * @param rawText text extracted from the resume file
     * @return structured resume extraction result
     * @throws ResumeExtractionException when the request fails or Gemini returns invalid data
     */
    @Override
    public ResumeExtractionResult extract(String rawText) {
        validateRawText(rawText);

        JsonNode response;

        try {
            response =
                    restClient
                            .post()
                            .uri(INTERACTIONS_PATH)
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(createRequest(rawText))
                            .retrieve()
                            .body(JsonNode.class);

        } catch (RestClientException exception) {
            throw new ResumeExtractionException(
                    "Gemini resume extraction request failed",
                    classifyFailure(exception),
                    exception);
        }

        String outputText = extractOutputText(response);

        return parseResult(outputText);
    }

    private ObjectNode createRequest(String rawText) {
        ObjectNode request = jsonMapper.createObjectNode();

        request.put("model", model);
        request.put("store", false);
        request.put("input", buildPrompt(rawText));

        ObjectNode generationConfig = request.putObject("generation_config");
        generationConfig.put("max_output_tokens", maxOutputTokens);

        ObjectNode responseFormat = request.putObject("response_format");

        responseFormat.put("type", "text");
        responseFormat.put("mime_type", "application/json");
        responseFormat.set("schema", resumeExtractionSchema.create());

        return request;
    }

    private String buildPrompt(String rawText) {
        return promptTemplate.formatted(rawText);
    }

    private ResumeExtractionResult parseResult(String outputText) {
        try {
            return jsonMapper.readValue(outputText, ResumeExtractionResult.class);

        } catch (JacksonException exception) {
            throw new ResumeExtractionException(
                    "Gemini returned invalid resume extraction data",
                    ResumeExtractionException.FailureType.MALFORMED_RESPONSE,
                    exception);
        }
    }

    private String extractOutputText(JsonNode response) {
        if (response == null || response.isNull()) {
            throw new ResumeExtractionException("Gemini returned an empty response");
        }

        JsonNode steps = response.path("steps");

        if (!steps.isArray()) {
            throw new ResumeExtractionException("Gemini response does not contain valid steps");
        }

        for (JsonNode step : steps) {
            if (!"model_output".equals(step.path("type").asString())) {
                continue;
            }

            JsonNode contents = step.path("content");

            if (!contents.isArray()) {
                continue;
            }

            for (JsonNode content : contents) {
                if (!"text".equals(content.path("type").asString())) {
                    continue;
                }

                String text = content.path("text").asString();

                if (!text.isBlank()) {
                    return text;
                }
            }
        }

        throw new ResumeExtractionException("Gemini response does not contain model output");
    }

    private String loadPromptTemplate() {
        ClassPathResource resource = new ClassPathResource(PROMPT_RESOURCE);

        try (InputStream inputStream = resource.getInputStream()) {
            return new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);

        } catch (IOException exception) {
            throw new IllegalStateException(
                    "Resume extraction prompt resource is missing", exception);
        }
    }

    private void validateRawText(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            throw new ResumeExtractionException(
                    "Resume text must not be empty",
                    ResumeExtractionException.FailureType.INVALID_INPUT);
        }

        if (rawText.length() > maxInputChars) {
            throw new ResumeExtractionException(
                    "Resume text exceeds the configured input limit",
                    ResumeExtractionException.FailureType.INPUT_TOO_LARGE);
        }
    }

    private SimpleClientHttpRequestFactory requestFactory(GeminiProperties properties) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(properties.connectTimeoutMs()));
        requestFactory.setReadTimeout(Duration.ofMillis(properties.readTimeoutMs()));
        return requestFactory;
    }

    private ResumeExtractionException.FailureType classifyFailure(RestClientException exception) {
        if (exception instanceof RestClientResponseException responseException
                && responseException.getStatusCode().value() == 429) {
            return ResumeExtractionException.FailureType.RATE_LIMITED;
        }
        if (exception.getCause() instanceof java.net.SocketTimeoutException) {
            return ResumeExtractionException.FailureType.TIMEOUT;
        }
        return ResumeExtractionException.FailureType.PROVIDER_FAILURE;
    }
}
