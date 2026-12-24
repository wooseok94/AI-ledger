package com.ailedger.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ailedger.auth.security.AuthenticatedUser;
import com.ailedger.auth.security.JwtProperties;
import com.ailedger.auth.security.JwtTokenProvider;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import tools.jackson.databind.ObjectMapper;

class JwtTokenProviderTest {

	private final ObjectMapper objectMapper = new ObjectMapper();

	@Test
	void issuesValidatesHashesAndRejectsTamperedOrShortSecretTokens() {
		JwtProperties props = new JwtProperties(
				"unit-test-strong-secret-key-at-least-32-bytes-long-2026", 3600, 30);
		JwtTokenProvider provider = new JwtTokenProvider(props, objectMapper, new MockEnvironment());

		String token = provider.createAccessToken(42L, "user@test.com", "우석");
		Optional<AuthenticatedUser> parsed = provider.parseAndValidate(token);
		assertThat(parsed).isPresent();
		assertThat(parsed.get().userId()).isEqualTo(42L);
		assertThat(parsed.get().email()).isEqualTo("user@test.com");

		// Tampered signature rejected
		String tampered = token.substring(0, token.length() - 2) + "xx";
		assertThat(provider.parseAndValidate(tampered)).isEmpty();

		// Refresh token hashing is deterministic SHA-256 hex (64 chars)
		String rawRefresh = provider.generateRefreshTokenValue();
		String hash1 = provider.hashRefreshToken(rawRefresh);
		String hash2 = provider.hashRefreshToken(rawRefresh);
		assertThat(hash1).hasSize(64).isEqualTo(hash2).isNotEqualTo(rawRefresh);

		// Short secret rejected
		assertThatThrownBy(() -> new JwtProperties("too-short-secret", 3600, 30))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
