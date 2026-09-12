package com.tnt.hire_vn.common.exception;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {
    // 401
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuthentication(
            AuthenticationException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.UNAUTHORIZED;
        return error(
                status,
                ErrorCode.AUTHENTICATION_FAILED,
                "Invalid email or password",
                List.of(),
                request);
    }

    // 429
    @ExceptionHandler(TooManyRequestsException.class)
    public ResponseEntity<ErrorResponse> handleTooManyRequests(
            TooManyRequestsException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.TOO_MANY_REQUESTS;

        return error(status, ErrorCode.RATE_LIMITED, exception.getMessage(), List.of(), request);
    }

    // 400
    @ExceptionHandler(BadRequestException.class)
    public ResponseEntity<ErrorResponse> handleBadRequest(
            BadRequestException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.BAD_REQUEST;
        return error(
                status, ErrorCode.VALIDATION_FAILED, exception.getMessage(), List.of(), request);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.BAD_REQUEST;

        List<ErrorResponse.ErrorDetail> details =
                exception.getBindingResult().getFieldErrors().stream()
                        .map(
                                fieldError ->
                                        new ErrorResponse.ErrorDetail(
                                                fieldError.getField(),
                                                fieldError.getDefaultMessage()))
                        .toList();
        return error(status, ErrorCode.VALIDATION_FAILED, "Validation failed", details, request);
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleMaxUploadSize(
            MaxUploadSizeExceededException exception, HttpServletRequest request) {
        return error(
                HttpStatus.CONTENT_TOO_LARGE,
                ErrorCode.PAYLOAD_TOO_LARGE,
                "Resume file must not exceed 5MB",
                List.of(),
                request);
    }

    @ExceptionHandler(MissingServletRequestPartException.class)
    public ResponseEntity<ErrorResponse> handleMissingRequestPart(
            MissingServletRequestPartException exception, HttpServletRequest request) {
        return error(
                HttpStatus.BAD_REQUEST,
                ErrorCode.VALIDATION_FAILED,
                "Required request part is missing: " + exception.getRequestPartName(),
                List.of(),
                request);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleArgumentTypeMismatch(
            MethodArgumentTypeMismatchException exception, HttpServletRequest request) {
        return error(
                HttpStatus.BAD_REQUEST,
                ErrorCode.VALIDATION_FAILED,
                "Invalid value for: " + exception.getName(),
                List.of(),
                request);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadableMessage(
            HttpMessageNotReadableException exception, HttpServletRequest request) {
        return error(
                HttpStatus.BAD_REQUEST,
                ErrorCode.REQUEST_MALFORMED,
                "Request body is malformed",
                List.of(),
                request);
    }

    // 409
    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ErrorResponse> handleConflict(
            ConflictException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.CONFLICT;

        return error(status, ErrorCode.CONFLICT, exception.getMessage(), List.of(), request);
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    public ResponseEntity<ErrorResponse> handleOptimisticLockingFailure(
            OptimisticLockingFailureException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.CONFLICT;
        return error(
                status,
                ErrorCode.RESOURCE_UPDATED,
                "Resource has been updated. Reload it before saving changes.",
                List.of(),
                request);
    }

    // 404
    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleResourceNotFound(
            ResourceNotFoundException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.NOT_FOUND;
        return error(
                status, ErrorCode.RESOURCE_NOT_FOUND, exception.getMessage(), List.of(), request);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoResourceFound(
            NoResourceFoundException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.NOT_FOUND;
        return error(
                status, ErrorCode.RESOURCE_NOT_FOUND, "Resource not found", List.of(), request);
    }

    // 403
    @ExceptionHandler(ForbiddenActionException.class)
    public ResponseEntity<ErrorResponse> handleForbiddenAction(
            ForbiddenActionException exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.FORBIDDEN;
        return error(status, ErrorCode.FORBIDDEN, exception.getMessage(), List.of(), request);
    }

    // 500
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneral(
            Exception exception, HttpServletRequest request) {
        HttpStatus status = HttpStatus.INTERNAL_SERVER_ERROR;

        log.error(
                "Unhandled exception: method={}, path={}",
                request.getMethod(),
                request.getRequestURI(),
                exception);

        return error(status, ErrorCode.INTERNAL_ERROR, "Unexpected error", List.of(), request);
    }

    private ResponseEntity<ErrorResponse> error(
            HttpStatus status,
            ErrorCode code,
            String message,
            List<ErrorResponse.ErrorDetail> details,
            HttpServletRequest request) {
        ErrorResponse response =
                new ErrorResponse(
                        status.value(),
                        new ErrorResponse.Error(code, message, details),
                        request.getRequestURI(),
                        Instant.now());
        return ResponseEntity.status(status).body(response);
    }
}
