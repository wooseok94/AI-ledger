package com.ailedger.auth.security;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * Pure Java 21 + Jackson 3 RFC 7519 HS256 JWT token issuer & validator.
 */
@Component
public class JwtTokenProvider {

	private static final String HMAC_ALG = "HmacSHA256";
	private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
	private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
	private static final SecureRandom SECURE_RANDOM = new SecureRandom();

	private final JwtProperties properties;
	private final ObjectMapper objectMapper;

	public JwtTokenProvider(JwtProperties properties, ObjectMapper objectMapper) {
		this.properties = properties;
		this.objectMapper = objectMapper;
	}

	public String createAccessToken(Long userId, String email, String name) {
		long nowSec = Instant.now().getEpochSecond();
		long expSec = nowSec + Math.max(60L, properties.accessExpirationSeconds());

		Map<String, Object> header = Map.of("alg", "HS256", "typ", "JWT");
		Map<String, Object> payload = new LinkedHashMap<>();
		payload.put("sub", String.valueOf(userId));
		payload.put("email", email);
		payload.put("name", name);
		payload.put("iat", nowSec);
		payload.put("exp", expSec);

		try {
			String headerEncoded = URL_ENCODER.encodeToString(
					objectMapper.writeValueAsBytes(header));
			String payloadEncoded = URL_ENCODER.encodeToString(
					objectMapper.writeValueAsBytes(payload));
			String signingInput = headerEncoded + "." + payloadEncoded;
			String signatureEncoded = URL_ENCODER.encodeToString(sign(signingInput));
			return signingInput + "." + signatureEncoded;
		} catch (Exception ex) {
			throw new IllegalStateException("JWT 액세스 토큰 생성에 실패했습니다.", ex);
		}
	}

	public Optional<AuthenticatedUser> parseAndValidate(String token) {
		if (token == null || token.isBlank()) {
			return Optional.empty();
		}
		String[] parts = token.split("\\.");
		if (parts.length != 3) {
			return Optional.empty();
		}
		try {
			String signingInput = parts[0] + "." + parts[1];
			byte[] expectedSig = sign(signingInput);
			byte[] providedSig = URL_DECODER.decode(parts[2]);
			if (!MessageDigest.isEqual(expectedSig, providedSig)) {
				return Optional.empty();
			}

			byte[] payloadBytes = URL_DECODER.decode(parts[1]);
			JsonNode claims = objectMapper.readTree(payloadBytes);
			long exp = claims.path("exp").asLong(0L);
			if (exp <= Instant.now().getEpochSecond()) {
				return Optional.empty();
			}

			long userId = Long.parseLong(claims.path("sub").asString());
			String email = claims.path("email").asString("");
			String name = claims.path("name").asString("");
			return Optional.of(new AuthenticatedUser(userId, email, name));
		} catch (Exception ex) {
			return Optional.empty();
		}
	}

	public String generateRefreshTokenValue() {
		byte[] bytes = new byte[48];
		SECURE_RANDOM.nextBytes(bytes);
		return URL_ENCODER.encodeToString(bytes);
	}

	public long refreshExpirationDays() {
		return Math.max(1L, properties.refreshExpirationDays());
	}

	private byte[] sign(String data) throws Exception {
		Mac mac = Mac.getInstance(HMAC_ALG);
		SecretKeySpec keySpec = new SecretKeySpec(
				properties.secret().getBytes(StandardCharsets.UTF_8), HMAC_ALG);
		mac.init(keySpec);
		return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
	}
}
