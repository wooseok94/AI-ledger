package com.ailedger.common.exception;

import java.time.DateTimeException;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {

	private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
		List<String> details = ex.getBindingResult().getFieldErrors().stream()
				.map(err -> err.getField() + ": " + err.getDefaultMessage())
				.toList();
		return ResponseEntity.badRequest()
				.body(ApiErrorResponse.of(
						HttpStatus.BAD_REQUEST.value(),
						"VALIDATION_ERROR",
						"요청 값이 올바르지 않습니다.",
						details));
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiErrorResponse> handleUnreadable(HttpMessageNotReadableException ex) {
		return ResponseEntity.badRequest()
				.body(ApiErrorResponse.of(
						HttpStatus.BAD_REQUEST.value(),
						"INVALID_JSON",
						"요청 JSON 형식이 올바르지 않습니다.",
						List.of()));
	}

	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	public ResponseEntity<ApiErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
		String paramName = ex.getName();
		return ResponseEntity.badRequest()
				.body(ApiErrorResponse.of(
						HttpStatus.BAD_REQUEST.value(),
						"INVALID_PARAMETER",
						"요청 파라미터 '" + paramName + "' 형식이 올바르지 않습니다.",
						List.of()));
	}

	@ExceptionHandler(DateTimeException.class)
	public ResponseEntity<ApiErrorResponse> handleDateTime(DateTimeException ex) {
		return ResponseEntity.badRequest()
				.body(ApiErrorResponse.of(
						HttpStatus.BAD_REQUEST.value(),
						"INVALID_DATE",
						"날짜 또는 연/월 값이 올바르지 않습니다.",
						List.of()));
	}

	@ExceptionHandler(IllegalArgumentException.class)
	public ResponseEntity<ApiErrorResponse> handleIllegalArgument(IllegalArgumentException ex) {
		return ResponseEntity.badRequest()
				.body(ApiErrorResponse.of(
						HttpStatus.BAD_REQUEST.value(),
						"BAD_REQUEST",
						ex.getMessage(),
						List.of()));
	}

	@ExceptionHandler(UnauthorizedException.class)
	public ResponseEntity<ApiErrorResponse> handleUnauthorized(UnauthorizedException ex) {
		return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
				.body(ApiErrorResponse.of(
						HttpStatus.UNAUTHORIZED.value(),
						"UNAUTHORIZED",
						ex.getMessage(),
						List.of()));
	}

	@ExceptionHandler(ForbiddenException.class)
	public ResponseEntity<ApiErrorResponse> handleForbidden(ForbiddenException ex) {
		return ResponseEntity.status(HttpStatus.FORBIDDEN)
				.body(ApiErrorResponse.of(
						HttpStatus.FORBIDDEN.value(),
						"FORBIDDEN",
						ex.getMessage(),
						List.of()));
	}

	@ExceptionHandler(ResourceNotFoundException.class)
	public ResponseEntity<ApiErrorResponse> handleNotFound(ResourceNotFoundException ex) {
		return ResponseEntity.status(HttpStatus.NOT_FOUND)
				.body(ApiErrorResponse.of(
						HttpStatus.NOT_FOUND.value(),
						"NOT_FOUND",
						ex.getMessage(),
						List.of()));
	}

	@ExceptionHandler(DataIntegrityViolationException.class)
	public ResponseEntity<ApiErrorResponse> handleConflict(DataIntegrityViolationException ex) {
		log.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
		return ResponseEntity.status(HttpStatus.CONFLICT)
				.body(ApiErrorResponse.of(
						HttpStatus.CONFLICT.value(),
						"CONFLICT",
						"이미 처리되었거나 중복된 데이터입니다. 새로고침 후 다시 시도해 주세요.",
						List.of()));
	}

	@ExceptionHandler(RateLimitExceededException.class)
	public ResponseEntity<ApiErrorResponse> handleRateLimit(RateLimitExceededException ex) {
		return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
				.body(ApiErrorResponse.of(
						HttpStatus.TOO_MANY_REQUESTS.value(),
						"RATE_LIMIT_EXCEEDED",
						ex.getMessage(),
						List.of()));
	}

	@ExceptionHandler(GeminiParseException.class)
	public ResponseEntity<ApiErrorResponse> handleGeminiParse(GeminiParseException ex) {
		return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
				.body(ApiErrorResponse.of(
						HttpStatus.BAD_GATEWAY.value(),
						"GEMINI_PARSE_ERROR",
						ex.getMessage(),
						List.of()));
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiErrorResponse> handleUnexpected(Exception ex) {
		log.error("Unhandled server exception", ex);
		return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
				.body(ApiErrorResponse.of(
						HttpStatus.INTERNAL_SERVER_ERROR.value(),
						"INTERNAL_SERVER_ERROR",
						"서버 처리 중 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
						List.of()));
	}
}
