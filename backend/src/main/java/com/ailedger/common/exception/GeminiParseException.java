package com.ailedger.common.exception;

public class GeminiParseException extends RuntimeException {

	public GeminiParseException(String message) {
		super(message);
	}

	public GeminiParseException(String message, Throwable cause) {
		super(message, cause);
	}
}
