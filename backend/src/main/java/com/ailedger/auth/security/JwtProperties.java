package com.ailedger.auth.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(
		String secret,
		long accessExpirationSeconds,
		long refreshExpirationDays) {

	private static final String DEFAULT_SECRET =
			"ai-ledger-local-dev-jwt-secret-key-please-change-in-prod-32bytes!";

	public JwtProperties {
		if (secret == null || secret.isBlank()) {
			secret = DEFAULT_SECRET;
		}
		if (accessExpirationSeconds <= 0) {
			accessExpirationSeconds = 3600L;
		}
		if (refreshExpirationDays <= 0) {
			refreshExpirationDays = 30L;
		}
	}
}
