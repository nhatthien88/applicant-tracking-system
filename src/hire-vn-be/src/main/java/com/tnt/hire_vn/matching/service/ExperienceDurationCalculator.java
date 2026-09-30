package com.tnt.hire_vn.matching.service;

import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.time.Year;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Component;

/** Calculates total non-overlapping experience duration from structured resume dates. */
@Component
public class ExperienceDurationCalculator {

    private static final BigDecimal MONTHS_PER_YEAR = BigDecimal.valueOf(12);

    private final Clock clock;

    public ExperienceDurationCalculator(Clock clock) {
        this.clock = clock;
    }

    /**
     * Calculates the total duration of valid, non-overlapping experience intervals.
     *
     * @param experiences resume experience JSON with string or extracted-field date values
     * @return years rounded to two decimal places, or {@code null} when no valid interval exists
     */
    public BigDecimal calculateYears(JsonNode experiences) {
        if (experiences == null || !experiences.isArray()) {
            return null;
        }

        List<Interval> intervals = new ArrayList<>();
        for (JsonNode experience : experiences) {
            Interval interval = readInterval(experience);
            if (interval != null) {
                intervals.add(interval);
            }
        }
        if (intervals.isEmpty()) {
            return null;
        }

        intervals.sort(Comparator.comparing(Interval::start));
        List<Interval> mergedIntervals = mergeIntervals(intervals);
        long totalMonths =
                mergedIntervals.stream()
                        .mapToLong(
                                interval ->
                                        ChronoUnit.MONTHS.between(interval.start(), interval.end()))
                        .sum();
        return BigDecimal.valueOf(totalMonths).divide(MONTHS_PER_YEAR, 2, RoundingMode.HALF_UP);
    }

    private Interval readInterval(JsonNode experience) {
        if (experience == null || !experience.isObject()) {
            return null;
        }

        YearMonth start = parse(readDateInput(experience.get("startDate")));
        if (start == null) {
            return null;
        }
        DateInput endInput = readDateInput(experience.get("endDate"));
        YearMonth end = endInput.supplied() ? parse(endInput) : YearMonth.now(clock);
        if (end == null || end.isBefore(start)) {
            return null;
        }
        return new Interval(start, end);
    }

    private List<Interval> mergeIntervals(List<Interval> intervals) {
        List<Interval> merged = new ArrayList<>();
        Interval current = intervals.getFirst();
        for (int index = 1; index < intervals.size(); index++) {
            Interval next = intervals.get(index);
            if (next.start().isAfter(current.end())) {
                merged.add(current);
                current = next;
            } else if (next.end().isAfter(current.end())) {
                current = new Interval(current.start(), next.end());
            }
        }
        merged.add(current);
        return merged;
    }

    private DateInput readDateInput(JsonNode field) {
        if (field == null || field.isNull()) {
            return DateInput.absent();
        }
        if (field.isTextual()) {
            return DateInput.supplied(field.textValue());
        }
        if (field.isObject()) {
            JsonNode value = field.get("value");
            if (value == null || value.isNull()) {
                return DateInput.absent();
            }
            return value.isTextual() ? DateInput.supplied(value.textValue()) : DateInput.invalid();
        }
        return DateInput.invalid();
    }

    private YearMonth parse(DateInput input) {
        if (!input.supplied() || input.value() == null) {
            return null;
        }

        String value = input.value().trim();
        try {
            if (value.matches("\\d{4}")) {
                return Year.parse(value).atMonth(1);
            }
            if (value.matches("\\d{4}-\\d{2}")) {
                return YearMonth.parse(value);
            }
            if (value.matches("\\d{4}-\\d{2}-\\d{2}")) {
                return YearMonth.from(LocalDate.parse(value));
            }
        } catch (DateTimeParseException exception) {
            return null;
        }
        return null;
    }

    private record Interval(YearMonth start, YearMonth end) {}

    private record DateInput(String value, boolean supplied) {
        private static DateInput absent() {
            return new DateInput(null, false);
        }

        private static DateInput supplied(String value) {
            return new DateInput(value, true);
        }

        private static DateInput invalid() {
            return new DateInput(null, true);
        }
    }
}
