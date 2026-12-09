package com.ailedger.health;

import java.time.OffsetDateTime;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

	private final String geminiModel;
	private final boolean geminiConfigured;

	public HealthController(
			@Value("${gemini.model:gemini-3.5-flash-lite}") String geminiModel,
			@Value("${gemini.api-key:}") String geminiApiKey) {
		this.geminiModel = geminiModel;
		this.geminiConfigured = geminiApiKey != null && !geminiApiKey.isBlank();
	}

	@GetMapping
	public Map<String, Object> health() {
		return Map.of(
				"status", "UP",
				"service", "ai-ledger-backend",
				"geminiModel", geminiModel,
				"geminiConfigured", geminiConfigured,
				"timestamp", OffsetDateTime.now().toString());
	}
}
