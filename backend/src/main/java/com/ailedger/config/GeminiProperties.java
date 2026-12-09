package com.ailedger.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "gemini")
public record GeminiProperties(
		String apiKey,
		String model,
		String baseUrl) {

	public GeminiProperties {
		if (model == null || model.isBlank()) {
			model = "gemini-3.5-flash-lite";
		}
		if (baseUrl == null || baseUrl.isBlank()) {
			baseUrl = "https://generativelanguage.googleapis.com/v1beta";
		}
	}

	public boolean isConfigured() {
		return apiKey != null && !apiKey.isBlank();
	}
}
