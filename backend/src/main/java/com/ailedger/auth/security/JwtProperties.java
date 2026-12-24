package com.ailedger.auth.security;

import java.nio.charset.StandardCharsets;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(
		String secret,
		long accessExpirationSeconds,
		long refreshExpirationDays) {

	public static final String DEFAULT_DEV_SECRET =
			"ai-ledger-local-dev-jwt-secret-key-please-change-in-prod-32bytes!";
	private static final String COMPOSE_DEV_SECRET =
			"ai-ledger-dev-only-jwt-secret-key-please-override-in-production-2026";
	public static final int MIN_SECRET_BYTES = 32;

	public JwtProperties {
		if (secret == null || secret.isBlank()) {
			secret = DEFAULT_DEV_SECRET;
		}
		if (secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
			throw new IllegalArgumentException(
					"JWT_SECRET must be at least " + MIN_SECRET_BYTES + " bytes long for HS256.");
		}
		if (accessExpirationSeconds <= 0) {
			accessExpirationSeconds = 3600L;
		}
		if (refreshExpirationDays <= 0) {
			refreshExpirationDays = 30L;
		}
	}

	public boolean isUsingDefaultSecret() {
		return DEFAULT_DEV_SECRET.equals(secret) || COMPOSE_DEV_SECRET.equals(secret);
	}
}
