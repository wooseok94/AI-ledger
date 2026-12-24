package com.ailedger.auth;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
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
import tools.jackson.databind.JsonNode;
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
	void approvalWorkflowDataIsolationAndSharedBookInviteWork() throws Exception {
		// Protected API returns 401 without JWT
		mockMvc.perform(get("/api/ledger/entries"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("UNAUTHORIZED"));

		// Public health remains accessible
		mockMvc.perform(get("/api/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"));

		// 1st User (Admin) signs up -> auto-approved ADMIN
		TestAuthHelper.AuthTokens admin = TestAuthHelper.signup(
				mockMvc, objectMapper, "a@test.com", "pass1234", "우석", null);

		mockMvc.perform(post("/api/ledger/entries")
						.header("Authorization", admin.bearer())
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

		// 2nd User signs up with localhost:3000 Origin header (Docker/Nginx) -> PENDING approval
		String pendingRes = mockMvc.perform(post("/api/auth/signup")
						.header("Origin", "http://localhost:3000")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"email": "b@test.com",
									"password": "pass1234",
									"name": "지민"
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.pendingApproval").value(true))
				.andExpect(jsonPath("$.accessToken").value(nullValue()))
				.andExpect(jsonPath("$.user.status").value("PENDING"))
				.andReturn()
				.getResponse()
				.getContentAsString();
		long userBId = objectMapper.readTree(pendingRes).get("user").get("id").asLong();

		// Duplicate signup with PENDING email clearly informs user it is already awaiting approval
		mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"email": "b@test.com",
									"password": "pass1234",
									"name": "지민"
								}
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message", containsString("이미 가입 승인 대기 중")));

		// PENDING user cannot login yet
		mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "email": "b@test.com", "password": "pass1234" }
								"""))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message", containsString("승인 대기")));

		// Admin lists users and approves User B
		mockMvc.perform(get("/api/admin/users")
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].status").value("PENDING"));

		mockMvc.perform(post("/api/admin/users/{id}/approve", userBId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("APPROVED"));

		// Now User B can login and has isolated data
		String userBLoginRes = mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "email": "b@test.com", "password": "pass1234" }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.pendingApproval").value(false))
				.andExpect(jsonPath("$.accessToken").isNotEmpty())
				.andReturn()
				.getResponse()
				.getContentAsString();
		JsonNode userBNode = objectMapper.readTree(userBLoginRes);
		String userBBearer = "Bearer " + userBNode.get("accessToken").asString();

		// Non-admin cannot access admin endpoints
		mockMvc.perform(get("/api/admin/users")
						.header("Authorization", userBBearer))
				.andExpect(status().isForbidden());

		// User B must NOT see Admin's private data before joining
		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", userBBearer)
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));

		// User B joins Admin's book via inviteCode -> now shares the book and sees Admin's entry
		mockMvc.perform(post("/api/books/join")
						.header("Authorization", userBBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "inviteCode": "%s" }
								""".formatted(admin.inviteCode())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.memberCount").value(2));

		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", userBBearer)
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].item").value("저녁 외식"))
				.andExpect(jsonPath("$[0].createdByName").value("우석"));

		// Admin rejects User B -> immediate API block, then Admin deletes rejected account
		mockMvc.perform(post("/api/admin/users/{id}/reject", userBId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("REJECTED"));

		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", userBBearer))
				.andExpect(status().isForbidden());

		mockMvc.perform(delete("/api/admin/users/{id}", userBId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isNoContent());

		// Refresh token rotates and logout invalidates it
		String refreshed = mockMvc.perform(post("/api/auth/refresh")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "refreshToken": "%s" }
								""".formatted(admin.refreshToken())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").isNotEmpty())
				.andReturn()
				.getResponse()
				.getContentAsString();

		String rotatedRefresh = objectMapper.readTree(refreshed).get("refreshToken").asString();

		mockMvc.perform(post("/api/auth/logout")
						.header("Authorization", admin.bearer())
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
