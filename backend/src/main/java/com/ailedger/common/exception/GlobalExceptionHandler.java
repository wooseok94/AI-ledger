package com.ailedger.common.exception;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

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

	@ExceptionHandler(GeminiParseException.class)
	public ResponseEntity<ApiErrorResponse> handleGeminiParse(GeminiParseException ex) {
		return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
				.body(ApiErrorResponse.of(
						HttpStatus.BAD_GATEWAY.value(),
						"GEMINI_PARSE_ERROR",
						ex.getMessage(),
						List.of()));
	}
}
