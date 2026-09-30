package com.tnt.hire_vn.matching.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;

class ExperienceDurationCalculatorTest {

    private static final Clock CLOCK =
            Clock.fixed(Instant.parse("2026-04-15T10:00:00Z"), ZoneOffset.UTC);

    private final ExperienceDurationCalculator calculator = new ExperienceDurationCalculator(CLOCK);

    @Test
    void calculateYears_withTenYearStructuredRange_shouldReturnTenYears() {
        assertEquals(
                new BigDecimal("10.00"),
                calculator.calculateYears(experiences(stringExperience("2015-01", "2025-01"))));
    }

    @Test
    void calculateYears_shouldParseYearYearMonthAndFullDate() {
        assertEquals(
                new BigDecimal("2.00"),
                calculator.calculateYears(experiences(stringExperience("2015", "2017"))));
        assertEquals(
                new BigDecimal("2.00"),
                calculator.calculateYears(experiences(stringExperience("2015-01", "2017-01"))));
        assertEquals(
                new BigDecimal("2.00"),
                calculator.calculateYears(
                        experiences(stringExperience("2015-01-20", "2017-01-01"))));
    }

    @Test
    void calculateYears_withAdjacentJobs_shouldAddTheirDurations() {
        assertEquals(
                new BigDecimal("5.00"),
                calculator.calculateYears(
                        experiences(
                                stringExperience("2015-01", "2017-01"),
                                stringExperience("2017-01", "2020-01"))));
    }

    @Test
    void calculateYears_withOverlappingJobs_shouldNotDoubleCount() {
        assertEquals(
                new BigDecimal("4.00"),
                calculator.calculateYears(
                        experiences(
                                stringExperience("2020-01", "2023-01"),
                                stringExperience("2022-01", "2024-01"))));
    }

    @Test
    void calculateYears_withGappedJobs_shouldNotCountTheGap() {
        assertEquals(
                new BigDecimal("5.00"),
                calculator.calculateYears(
                        experiences(
                                stringExperience("2015-01", "2017-01"),
                                stringExperience("2022-01", "2025-01"))));
    }

    @Test
    void calculateYears_withCurrentJob_shouldUseTheInjectedClock() {
        assertEquals(
                new BigDecimal("3.25"),
                calculator.calculateYears(experiences(stringExperience("2023-01", null))));
    }

    @Test
    void calculateYears_withInvalidDates_shouldIgnoreTheirIntervalsWithoutThrowing() {
        ArrayNode experiences =
                experiences(
                        stringExperience("abc", "2025-01"), stringExperience("2025-01", "2020-01"));

        assertDoesNotThrow(() -> calculator.calculateYears(experiences));
        assertNull(calculator.calculateYears(experiences));
    }

    @Test
    void calculateYears_withoutValidIntervals_shouldReturnNull() {
        assertNull(calculator.calculateYears(experiences(stringExperience(null, "2025-01"))));
    }

    @Test
    void calculateYears_shouldReadExtractedFieldObjectsAndReviewedStrings() {
        assertEquals(
                new BigDecimal("4.00"),
                calculator.calculateYears(experiences(extractedExperience("2015-01", "2019-01"))));
        assertEquals(
                new BigDecimal("4.00"),
                calculator.calculateYears(experiences(stringExperience("2015-01", "2019-01"))));
    }

    private ArrayNode experiences(ObjectNode... values) {
        ArrayNode experiences = JsonNodeFactory.instance.arrayNode();
        for (ObjectNode value : values) {
            experiences.add(value);
        }
        return experiences;
    }

    private ObjectNode stringExperience(String startDate, String endDate) {
        ObjectNode experience = JsonNodeFactory.instance.objectNode();
        setDate(experience, "startDate", startDate);
        setDate(experience, "endDate", endDate);
        return experience;
    }

    private ObjectNode extractedExperience(String startDate, String endDate) {
        ObjectNode experience = JsonNodeFactory.instance.objectNode();
        experience.set("startDate", extractedField(startDate));
        experience.set("endDate", extractedField(endDate));
        return experience;
    }

    private ObjectNode extractedField(String value) {
        return JsonNodeFactory.instance.objectNode().put("value", value).put("confidence", 0.9);
    }

    private void setDate(ObjectNode experience, String fieldName, String value) {
        if (value == null) {
            experience.putNull(fieldName);
        } else {
            experience.put(fieldName, value);
        }
    }
}
