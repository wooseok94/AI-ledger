package com.ailedger.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

public final class TestAuthHelper {

	private TestAuthHelper() {
	}

	public static AuthTokens signup(
			MockMvc mockMvc,
			ObjectMapper objectMapper,
			String email,
			String password,
			String name,
			String inviteCode) throws Exception {
		String body = inviteCode == null
				? """
				{ "email": "%s", "password": "%s", "name": "%s" }
				""".formatted(email, password, name)
				: """
				{ "email": "%s", "password": "%s", "name": "%s", "inviteCode": "%s" }
				""".formatted(email, password, name, inviteCode);

		String res = mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content(body))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();

		JsonNode node = objectMapper.readTree(res);
		String accessToken = node.get("accessToken").asText();
		String refreshToken = node.get("refreshToken").asText();
		String code = node.get("books").get(0).get("inviteCode").asText();
		long bookId = node.get("books").get(0).get("id").asLong();
		return new AuthTokens(accessToken, refreshToken, bookId, code);
	}

	public record AuthTokens(
			String accessToken,
			String refreshToken,
			long bookId,
			String inviteCode) {

		public String bearer() {
			return "Bearer " + accessToken;
		}
	}
}
