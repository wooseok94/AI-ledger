package com.ailedger.auth.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.admin")
public record AdminProperties(String email) {

	public boolean hasConfiguredEmail() {
		return email != null && !email.isBlank();
	}

	public boolean isConfiguredAdmin(String candidateEmail) {
		return hasConfiguredEmail()
				&& candidateEmail != null
				&& email.trim().equalsIgnoreCase(candidateEmail.trim());
	}
}
