package com.tnt.hire_vn.resume.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.databind.node.TextNode;
import java.util.Map;
import org.springframework.stereotype.Component;

/**
 * Normalizes text that enters the resume parsing pipeline before it is sent to an AI provider or
 * persisted in PostgreSQL.
 */
@Component
public class ResumeTextSanitizer {
    private static final int NULL_CHARACTER = 0;
    private static final int TAB_CHARACTER = '\t';
    private static final int LINE_FEED_CHARACTER = '\n';
    private static final int CARRIAGE_RETURN_CHARACTER = '\r';
    private static final int REPLACEMENT_CHARACTER = 0xFFFD;

    /**
     * Removes database-incompatible control characters while preserving ordinary Unicode text,
     * tabs, and line breaks.
     *
     * @param value text from a PDF extractor or AI response
     * @return normalized text, or {@code null} when the input is {@code null}
     */
    public String sanitize(String value) {
        if (value == null) {
            return null;
        }

        StringBuilder sanitized = new StringBuilder(value.length());
        for (int index = 0; index < value.length(); ) {
            char current = value.charAt(index);
            int codePoint;

            if (Character.isHighSurrogate(current)) {
                if (index + 1 < value.length()
                        && Character.isLowSurrogate(value.charAt(index + 1))) {
                    codePoint = Character.toCodePoint(current, value.charAt(index + 1));
                    index += 2;
                } else {
                    codePoint = REPLACEMENT_CHARACTER;
                    index++;
                }
            } else if (Character.isLowSurrogate(current)) {
                codePoint = REPLACEMENT_CHARACTER;
                index++;
            } else {
                codePoint = current;
                index++;
            }

            if (codePoint == CARRIAGE_RETURN_CHARACTER
                    && index < value.length()
                    && value.charAt(index) == LINE_FEED_CHARACTER) {
                index++;
            }

            appendSanitizedCodePoint(sanitized, codePoint);
        }

        return sanitized.toString();
    }

    /**
     * Recursively sanitizes JSON object keys and string values while preserving its shape and
     * non-text values.
     *
     * @param value JSON data returned by an AI provider
     * @return a safe JSON tree for PostgreSQL JSONB persistence
     */
    public JsonNode sanitizeJson(JsonNode value) {
        if (value == null || value.isNull()) {
            return JsonNodeFactory.instance.nullNode();
        }
        if (value.isTextual()) {
            return TextNode.valueOf(sanitize(value.textValue()));
        }
        if (value.isArray()) {
            ArrayNode sanitized = JsonNodeFactory.instance.arrayNode();
            value.elements().forEachRemaining(element -> sanitized.add(sanitizeJson(element)));
            return sanitized;
        }
        if (value.isObject()) {
            ObjectNode sanitized = JsonNodeFactory.instance.objectNode();
            var fields = value.properties().iterator();
            while (fields.hasNext()) {
                Map.Entry<String, JsonNode> field = fields.next();
                sanitized.set(sanitize(field.getKey()), sanitizeJson(field.getValue()));
            }
            return sanitized;
        }
        return value.deepCopy();
    }

    private void appendSanitizedCodePoint(StringBuilder output, int codePoint) {
        if (codePoint == CARRIAGE_RETURN_CHARACTER) {
            output.append('\n');
            return;
        }
        if (codePoint == TAB_CHARACTER || codePoint == LINE_FEED_CHARACTER) {
            output.appendCodePoint(codePoint);
            return;
        }
        if (codePoint == NULL_CHARACTER || Character.getType(codePoint) == Character.CONTROL) {
            output.append(' ');
            return;
        }
        output.appendCodePoint(codePoint);
    }
}
