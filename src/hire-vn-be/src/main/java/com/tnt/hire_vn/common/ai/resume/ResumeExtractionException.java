package com.tnt.hire_vn.common.ai.resume;

public class ResumeExtractionException extends RuntimeException {
    public enum FailureType {
        TIMEOUT,
        RATE_LIMITED,
        INVALID_INPUT,
        INPUT_TOO_LARGE,
        MALFORMED_RESPONSE,
        PROVIDER_FAILURE
    }

    private final FailureType failureType;

    public ResumeExtractionException(String message, Throwable cause) {
        this(message, FailureType.PROVIDER_FAILURE, cause);
    }

    public ResumeExtractionException(String message, FailureType failureType, Throwable cause) {
        super(message, cause);
        this.failureType = failureType;
    }

    public ResumeExtractionException(String message) {
        this(message, FailureType.MALFORMED_RESPONSE, null);
    }

    public ResumeExtractionException(String message, FailureType failureType) {
        this(message, failureType, null);
    }

    public FailureType getFailureType() {
        return failureType;
    }
}
