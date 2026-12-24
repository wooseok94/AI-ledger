package com.ailedger.auth;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ailedger.asset.repository.AssetBalanceHistoryRepository;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.auth.repository.RefreshTokenRepository;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.book.repository.LedgerBookMemberRepository;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.card.repository.CardRepository;
import com.ailedger.card.repository.CreditCardPaymentRepository;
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
class SecurityHardeningAndIntegrityTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private LedgerEntryRepository ledgerEntryRepository;

	@Autowired
	private CreditCardPaymentRepository paymentRepository;

	@Autowired
	private CardRepository cardRepository;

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
		paymentRepository.deleteAll();
		cardRepository.deleteAll();
		balanceHistoryRepository.deleteAll();
		assetRepository.deleteAll();
		memberRepository.deleteAll();
		bookRepository.deleteAll();
		refreshTokenRepository.deleteAll();
		userRepository.deleteAll();
	}

	@Test
	void securityBoundariesHealthSplitValidationAndBalanceReversalWork() throws Exception {
		// 1. Public /api/health hides internal telemetry; /api/system/status requires auth
		mockMvc.perform(get("/api/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"))
				.andExpect(jsonPath("$.geminiModel").doesNotExist())
				.andExpect(jsonPath("$.dailyTokens").doesNotExist());

		mockMvc.perform(get("/api/system/status"))
				.andExpect(status().isUnauthorized());

		TestAuthHelper.AuthTokens admin = TestAuthHelper.signup(
				mockMvc, objectMapper, "owner@test.com", "pass1234", "방장", null);

		mockMvc.perform(get("/api/system/status")
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.database").isNotEmpty())
				.andExpect(jsonPath("$.geminiModel").isNotEmpty());

		// 2. Bad query params return 400 (not 500)
		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", admin.bearer())
						.param("period", "INVALID_PERIOD"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));

		mockMvc.perform(get("/api/cards/bills")
						.header("Authorization", admin.bearer())
						.param("year", "2026")
						.param("month", "13"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_DATE"));

		// 3. Asset overdraft + delete reverses cleanly back to exact original balance (no clamping phantom money)
		String assetRes = mockMvc.perform(post("/api/assets")
						.header("Authorization", admin.bearer())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "DEPOSIT",
									"name": "생활통장",
									"balance": 10000
								}
								"""))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		long assetId = objectMapper.readTree(assetRes).get("id").asLong();

		String entryRes = mockMvc.perform(post("/api/ledger/entries")
						.header("Authorization", admin.bearer())
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"entries": [
										{
											"transactionDate": "2026-12-24",
											"type": "EXPENSE",
											"category": "식비",
											"item": "초과지출",
											"amount": 30000,
											"paymentMethod": "계좌이체 - 생활통장"
										}
									]
								}
								"""))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		long entryId = objectMapper.readTree(entryRes).get(0).get("id").asLong();

		mockMvc.perform(get("/api/assets/{id}/timeline", assetId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.asset.balance").value(-20000));

		mockMvc.perform(delete("/api/ledger/entries/{id}", entryId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/assets/{id}/timeline", assetId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.asset.balance").value(10000));

		// 4. MEMBER cannot rename book or regenerate invite code; REJECTED user blocked from /api/ledger/parse
		String pendingMember = mockMvc.perform(post("/api/auth/signup")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"email": "member@test.com",
									"password": "pass1234",
									"name": "멤버",
									"inviteCode": "%s"
								}
								""".formatted(admin.inviteCode())))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		long memberId = objectMapper.readTree(pendingMember).get("user").get("id").asLong();

		mockMvc.perform(post("/api/admin/users/{id}/approve", memberId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk());

		String memberLogin = mockMvc.perform(post("/api/auth/login")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "email": "member@test.com", "password": "pass1234" }
								"""))
				.andExpect(status().isOk())
				.andReturn()
				.getResponse()
				.getContentAsString();
		String memberBearer = "Bearer " + objectMapper.readTree(memberLogin).get("accessToken").asString();

		mockMvc.perform(patch("/api/books/{id}", admin.bookId())
						.header("Authorization", memberBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "해킹된 가계부" }
								"""))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message", containsString("OWNER")));

		mockMvc.perform(post("/api/books/{id}/regenerate-invite", admin.bookId())
						.header("Authorization", memberBearer))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message", containsString("OWNER")));

		// Reject member -> even with existing valid JWT, /api/ledger/parse is blocked (403)
		mockMvc.perform(post("/api/admin/users/{id}/reject", memberId)
						.header("Authorization", admin.bearer()))
				.andExpect(status().isOk());

		mockMvc.perform(post("/api/ledger/parse")
						.header("Authorization", memberBearer)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "message": "점심 10000원" }
								"""))
				.andExpect(status().isForbidden());
	}
}
