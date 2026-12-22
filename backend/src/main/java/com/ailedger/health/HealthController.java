package com.ailedger.health;

import com.ailedger.config.GeminiProperties;
import com.ailedger.ledger.ai.GeminiUsageTracker;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
public class HealthController {

	private final GeminiProperties geminiProperties;
	private final GeminiUsageTracker usageTracker;

	public HealthController(GeminiProperties geminiProperties, GeminiUsageTracker usageTracker) {
		this.geminiProperties = geminiProperties;
		this.usageTracker = usageTracker;
	}

	@GetMapping
	public Map<String, Object> health() {
		GeminiUsageTracker.UsageSnapshot usage = usageTracker.snapshot();
		Map<String, Object> response = new LinkedHashMap<>();
		response.put("status", "UP");
		response.put("service", "ai-ledger-backend");
		response.put("geminiModel", geminiProperties.model());
		response.put("geminiConfigured", geminiProperties.isConfigured());
		response.put("dailyUsed", usage.dailyUsed());
		response.put("dailyLimit", usage.dailyLimit());
		response.put("dailyRemaining", usage.dailyRemaining());
		response.put("dailyTokens", usage.dailyTokens());
		response.put("timestamp", OffsetDateTime.now().toString());
		return response;
	}
}
