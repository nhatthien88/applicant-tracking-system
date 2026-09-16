package com.tnt.hire_vn.common.exception;

import java.time.Instant;
import java.util.List;

public record ErrorResponse(int status, Error error, String path, Instant timestamp) {
    public record Error(ErrorCode code, String message, List<ErrorDetail> details) {}

    public record ErrorDetail(String field, String issue) {}
}
