package com.ailedger.common.exception;

import java.time.OffsetDateTime;
import java.util.List;

public record ApiErrorResponse(
		int status,
		String code,
		String message,
		List<String> details,
		OffsetDateTime timestamp) {

	public static ApiErrorResponse of(int status, String code, String message, List<String> details) {
		return new ApiErrorResponse(status, code, message, details, OffsetDateTime.now());
	}
}
