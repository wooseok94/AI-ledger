package com.ailedger.auth;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ailedger.asset.repository.AssetBalanceHistoryRepository;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.auth.repository.RefreshTokenRepository;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.book.repository.LedgerBookMemberRepository;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.ledger.repository.LedgerEntryRepository;
import com.ailedger.support.TestAuthHelper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class AuthAndBookControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private LedgerEntryRepository ledgerEntryRepository;

	@Autowired
	private AssetBalanceHistoryRepository balanceHistoryRepository;

	@Autowired
	private AssetRepository assetRepository;

	@Autowired
	private LedgerBookMemberRepository memberRepository;

	@Autowired
	private LedgerBookRepository bookRepository;

	@Autowired
	private RefreshTokenRepository refreshTokenRepository;

	@Autowired
	private UserRepository userRepository;

	@BeforeEach
	void setUp() {
		ledgerEntryRepository.deleteAll();
		balanceHistoryRepository.deleteAll();
		assetRepository.deleteAll();
		memberRepository.deleteAll();
		bookRepository.deleteAll();
		refreshTokenRepository.deleteAll();
		userRepository.deleteAll();
	}

	@Test
	void unauthenticatedBlockedDataIsolatedAndSharedBookInviteWorks() throws Exception {
		// Protected API returns 401 without JWT
		mockMvc.perform(get("/api/ledger/entries"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

		// Public health remains accessible
		mockMvc.perform(get("/api/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"));

		// User A signs up and records an entry
		TestAuthHelper.AuthTokens userA = TestAuthHelper.signup(
				mockMvc, objectMapper, "a@test.com", "pass1234", "우석", null);

		mockMvc.perform(post("/api/ledger/entries")
						.header("Authorization", userA.bearer())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"entries": [
										{
											"transactionDate": "2026-12-23",
											"type": "EXPENSE",
											"category": "식비",
											"item": "저녁 외식",
											"amount": 32000,
											"paymentMethod": "현금"
										}
									]
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$[0].createdByName").value("우석"));

		// User B signs up separately -> must NOT see User A's data
		TestAuthHelper.AuthTokens userB = TestAuthHelper.signup(
				mockMvc, objectMapper, "b@test.com", "pass1234", "지민", null);

		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", userB.bearer())
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));

		// User B joins User A's book via inviteCode -> now shares the book and sees User A's entry!
		mockMvc.perform(post("/api/books/join")
						.header("Authorization", userB.bearer())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "inviteCode": "%s" }
								""".formatted(userA.inviteCode())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.memberCount").value(2));

		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", userB.bearer())
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].item").value("저녁 외식"))
				.andExpect(jsonPath("$[0].createdByName").value("우석"));

		// Refresh token rotates and logout invalidates it
		String refreshed = mockMvc.perform(post("/api/auth/refresh")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "refreshToken": "%s" }
								""".formatted(userA.refreshToken())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").isNotEmpty())
				.andReturn()
				.getResponse()
				.getContentAsString();

		String rotatedRefresh = objectMapper.readTree(refreshed).get("refreshToken").asText();

		mockMvc.perform(post("/api/auth/logout")
						.header("Authorization", userA.bearer())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "refreshToken": "%s" }
								""".formatted(rotatedRefresh)))
				.andExpect(status().isNoContent());

		mockMvc.perform(post("/api/auth/refresh")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "refreshToken": "%s" }
								""".formatted(rotatedRefresh)))
				.andExpect(status().isUnauthorized());
	}
}
