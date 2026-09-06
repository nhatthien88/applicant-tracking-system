package com.tnt.hire_vn.common.ai.embedding;

import java.util.List;

public interface EmbeddingClient {

    /** Returns the metadata expected for newly generated embeddings. */
    EmbeddingDescriptor descriptor();

    /**
     * Creates one semantic embedding for a bounded text input.
     *
     * @param text text prepared from reviewed resume data or a job description
     * @return provider metadata and vector values
     * @throws EmbeddingException when the provider cannot create a valid vector
     */
    EmbeddingResult embed(String text);

    record EmbeddingDescriptor(String provider, String model, int dimensions) {}

    record EmbeddingResult(String provider, String model, List<Float> values) {}
}
