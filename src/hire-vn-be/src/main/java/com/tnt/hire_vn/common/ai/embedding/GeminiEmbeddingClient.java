package com.tnt.hire_vn.common.ai.embedding;

import com.tnt.hire_vn.common.ai.embedding.config.GeminiEmbeddingProperties;
import com.tnt.hire_vn.common.ai.gemini.config.GeminiProperties;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

@Component
public class GeminiEmbeddingClient implements EmbeddingClient {

    private static final String EMBEDDING_PATH = "/v1beta/models/{model}:embedContent";
    private static final String PROVIDER = "GEMINI";

    private final RestClient restClient;
    private final JsonMapper jsonMapper;
    private final GeminiEmbeddingProperties embeddingProperties;

    public GeminiEmbeddingClient(
            GeminiProperties geminiProperties,
            GeminiEmbeddingProperties embeddingProperties,
            JsonMapper jsonMapper) {
        this.restClient =
                RestClient.builder()
                        .baseUrl(geminiProperties.baseUrl())
                        .defaultHeader("x-goog-api-key", geminiProperties.apiKey())
                        .requestFactory(requestFactory(geminiProperties))
                        .build();
        this.embeddingProperties = embeddingProperties;
        this.jsonMapper = jsonMapper;
    }

    /**
     * Creates one bounded semantic embedding with Gemini's text embedding endpoint.
     *
     * @param text prepared job or reviewed resume content
     * @return provider metadata and a vector with the configured dimension
     * @throws EmbeddingException when Gemini returns an invalid result or the request fails
     */
    @Override
    public EmbeddingResult embed(String text) {
        validateInput(text);

        try {
            JsonNode response =
                    restClient
                            .post()
                            .uri(EMBEDDING_PATH, embeddingProperties.model())
                            .contentType(MediaType.APPLICATION_JSON)
                            .body(createRequest(text))
                            .retrieve()
                            .body(JsonNode.class);

            List<Float> values = extractValues(response);
            return new EmbeddingResult(PROVIDER, embeddingProperties.model(), values);
        } catch (RestClientException exception) {
            throw new EmbeddingException("Gemini embedding request failed", exception);
        }
    }

    @Override
    public EmbeddingDescriptor descriptor() {
        return new EmbeddingDescriptor(
                PROVIDER, embeddingProperties.model(), embeddingProperties.dimensions());
    }

    private ObjectNode createRequest(String text) {
        ObjectNode request = jsonMapper.createObjectNode();
        request.put("taskType", "SEMANTIC_SIMILARITY");
        request.put("outputDimensionality", embeddingProperties.dimensions());
        request.putObject("content").putArray("parts").addObject().put("text", text);
        return request;
    }

    private List<Float> extractValues(JsonNode response) {
        JsonNode valuesNode = response == null ? null : response.path("embedding").path("values");
        if (valuesNode == null || !valuesNode.isArray()) {
            throw new EmbeddingException("Gemini returned an invalid embedding response");
        }

        List<Float> values = new ArrayList<>();
        for (JsonNode value : valuesNode) {
            if (!value.isNumber()) {
                throw new EmbeddingException("Gemini embedding contains a non-numeric value");
            }
            values.add(value.floatValue());
        }

        if (values.size() != embeddingProperties.dimensions()) {
            throw new EmbeddingException(
                    "Gemini returned an embedding with an unexpected dimension");
        }
        return List.copyOf(values);
    }

    private void validateInput(String text) {
        if (text == null || text.isBlank()) {
            throw new EmbeddingException("Embedding input must not be empty");
        }
        if (text.length() > embeddingProperties.maxInputChars()) {
            throw new EmbeddingException("Embedding input exceeds the configured character limit");
        }
    }

    private SimpleClientHttpRequestFactory requestFactory(GeminiProperties properties) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(Duration.ofMillis(properties.connectTimeoutMs()));
        requestFactory.setReadTimeout(Duration.ofMillis(properties.readTimeoutMs()));
        return requestFactory;
    }
}
