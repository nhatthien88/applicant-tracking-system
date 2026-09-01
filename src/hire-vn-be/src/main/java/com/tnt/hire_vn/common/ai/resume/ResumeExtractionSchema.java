package com.tnt.hire_vn.common.ai.resume;

import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.JsonNodeFactory;
import tools.jackson.databind.node.ObjectNode;

@Component
public class ResumeExtractionSchema {

    private static final JsonNodeFactory JSON = JsonNodeFactory.instance;

    /**
     * Creates the JSON schema used for structured resume extraction.
     *
     * @return JSON schema describing the expected AI response
     */
    public JsonNode create() {
        ObjectNode schema = objectSchema();
        ObjectNode properties = schema.putObject("properties");

        properties.set("fullName", fieldSchema());
        properties.set("email", fieldSchema());
        properties.set("phoneNumber", fieldSchema());
        properties.set("summary", fieldSchema());

        properties.set("skills", arraySchema(fieldSchema()));

        properties.set("experiences", arraySchema(experienceSchema()));

        properties.set("educations", arraySchema(educationSchema()));

        schema.set(
                "required",
                required(
                        "fullName",
                        "email",
                        "phoneNumber",
                        "summary",
                        "skills",
                        "experiences",
                        "educations"));

        return schema;
    }

    private ObjectNode fieldSchema() {
        ObjectNode schema = objectSchema();
        ObjectNode properties = schema.putObject("properties");

        properties.set("value", nullableType("string"));
        properties.set("confidence", confidenceSchema());
        properties.set("sourceText", nullableType("string"));

        schema.set("required", required("value", "confidence", "sourceText"));

        return schema;
    }

    private ObjectNode dateFieldSchema() {
        ObjectNode schema = objectSchema();
        ObjectNode properties = schema.putObject("properties");

        properties.set("value", nullableDateType());
        properties.set("confidence", confidenceSchema());
        properties.set("sourceText", nullableType("string"));

        schema.set("required", required("value", "confidence", "sourceText"));

        return schema;
    }

    private ObjectNode experienceSchema() {
        ObjectNode schema = objectSchema();
        ObjectNode properties = schema.putObject("properties");

        properties.set("company", fieldSchema());
        properties.set("position", fieldSchema());
        properties.set("startDate", dateFieldSchema());
        properties.set("endDate", dateFieldSchema());
        properties.set("description", fieldSchema());

        schema.set(
                "required", required("company", "position", "startDate", "endDate", "description"));

        return schema;
    }

    private ObjectNode educationSchema() {
        ObjectNode schema = objectSchema();
        ObjectNode properties = schema.putObject("properties");

        properties.set("school", fieldSchema());
        properties.set("degree", fieldSchema());
        properties.set("major", fieldSchema());
        properties.set("startDate", dateFieldSchema());
        properties.set("endDate", dateFieldSchema());

        schema.set("required", required("school", "degree", "major", "startDate", "endDate"));

        return schema;
    }

    private ObjectNode confidenceSchema() {
        ObjectNode schema = nullableType("number");

        schema.put("minimum", 0.0);
        schema.put("maximum", 1.0);

        return schema;
    }

    private ObjectNode nullableDateType() {
        ObjectNode schema = nullableType("string");

        schema.put("pattern", "^\\d{4}(-(0[1-9]|1[0-2]))?$");

        return schema;
    }

    private ObjectNode nullableType(String type) {
        ObjectNode schema = JSON.objectNode();

        schema.putArray("type").add(type).add("null");

        return schema;
    }

    private ObjectNode arraySchema(JsonNode itemSchema) {
        ObjectNode schema = JSON.objectNode();

        schema.put("type", "array");
        schema.set("items", itemSchema);

        return schema;
    }

    private ObjectNode objectSchema() {
        ObjectNode schema = JSON.objectNode();

        schema.put("type", "object");
        schema.put("additionalProperties", false);

        return schema;
    }

    private ArrayNode required(String... fieldNames) {
        ArrayNode required = JSON.arrayNode();

        for (String fieldName : fieldNames) {
            required.add(fieldName);
        }

        return required;
    }
}
