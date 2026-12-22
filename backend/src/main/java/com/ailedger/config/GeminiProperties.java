package com.ailedger.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "gemini")
public record GeminiProperties(
		String apiKey,
		String model,
		String baseUrl,
		Integer dailyLimit) {

	public GeminiProperties {
		if (model == null || model.isBlank()) {
			model = "gemini-3.5-flash-lite";
		}
		if (baseUrl == null || baseUrl.isBlank()) {
			baseUrl = "https://generativelanguage.googleapis.com/v1beta";
		}
		if (dailyLimit == null || dailyLimit <= 0) {
			dailyLimit = 1500;
		}
	}

	public boolean isConfigured() {
		return apiKey != null && !apiKey.isBlank();
	}
}
