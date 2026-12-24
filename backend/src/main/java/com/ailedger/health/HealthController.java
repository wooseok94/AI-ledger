package com.ailedger.health;

import java.sql.Connection;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Minimal public health check endpoint for Docker / Kubernetes probes and pre-login demo detection.
 * Detailed DB & Gemini telemetry is served exclusively via authenticated GET /api/system/status.
 */
@RestController
@RequestMapping("/api/health")
public class HealthController {

	private final DataSource dataSource;
	private final boolean seedDummyData;

	public HealthController(
			DataSource dataSource,
			@Value("${app.seed-dummy-data:false}") boolean seedDummyData) {
		this.dataSource = dataSource;
		this.seedDummyData = seedDummyData;
	}

	@GetMapping
	public ResponseEntity<Map<String, Object>> health() {
		boolean dbUp = isDatabaseReachable();
		Map<String, Object> response = new LinkedHashMap<>();
		response.put("status", dbUp ? "UP" : "DOWN");
		response.put("service", "ai-ledger-backend");
		response.put("demoAccountAvailable", seedDummyData);
		response.put("timestamp", OffsetDateTime.now().toString());
		return ResponseEntity
				.status(dbUp ? HttpStatus.OK : HttpStatus.SERVICE_UNAVAILABLE)
				.body(response);
	}

	private boolean isDatabaseReachable() {
		try (Connection conn = dataSource.getConnection()) {
			return conn.isValid(2);
		} catch (Exception ex) {
			return false;
		}
	}
}
