package com.ailedger.asset;

import static org.hamcrest.Matchers.hasSize;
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
class AssetControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private AssetRepository assetRepository;

	@Autowired
	private AssetBalanceHistoryRepository balanceHistoryRepository;

	@Autowired
	private LedgerEntryRepository ledgerEntryRepository;

	@Autowired
	private LedgerBookMemberRepository memberRepository;

	@Autowired
	private LedgerBookRepository bookRepository;

	@Autowired
	private RefreshTokenRepository refreshTokenRepository;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private ObjectMapper objectMapper;

	private String authHeader;

	@BeforeEach
	void setUp() throws Exception {
		ledgerEntryRepository.deleteAll();
		balanceHistoryRepository.deleteAll();
		assetRepository.deleteAll();
		memberRepository.deleteAll();
		bookRepository.deleteAll();
		refreshTokenRepository.deleteAll();
		userRepository.deleteAll();

		authHeader = TestAuthHelper.signup(
				mockMvc, objectMapper, "asset@test.com", "pass1234", "테스터", null).bearer();
	}

	@Test
	void assetCheckboxBalanceHistoryTimelineAndSafeDelete() throws Exception {
		String depositRes = mockMvc.perform(post("/api/assets")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "DEPOSIT",
									"name": "카카오뱅크",
									"balance": 2500000,
									"memo": "생활비 통장"
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("계좌이체 - 카카오뱅크"))
				.andExpect(jsonPath("$.includedInTotal").value(true))
				.andReturn()
				.getResponse()
				.getContentAsString();

		long depositId = objectMapper.readTree(depositRes).get("id").asLong();

		String payRes = mockMvc.perform(post("/api/assets")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "PAY",
									"name": "카카오페이",
									"balance": 120000
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("페이결제(이체) - 카카오페이"))
				.andReturn()
				.getResponse()
				.getContentAsString();

		long payId = objectMapper.readTree(payRes).get("id").asLong();

		// Exclude pay asset from total balance
		mockMvc.perform(patch("/api/assets/{id}", payId)
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "includedInTotal": false }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.includedInTotal").value(false));

		// Note: signup automatically created 1 base CASH ("현금", 0원) asset -> 3 assets total, 2 included
		mockMvc.perform(get("/api/assets").header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalBalance").value(2500000))
				.andExpect(jsonPath("$.includedCount").value(2))
				.andExpect(jsonPath("$.assetCount").value(3));

		// Adjust deposit balance -> records balance history
		mockMvc.perform(patch("/api/assets/{id}", depositId)
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"balance": 2650000,
									"adjustmentReason": "실제 통장 잔액 맞춤"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.balance").value(2650000));

		// Create ledger entry with linked payment method
		mockMvc.perform(post("/api/ledger/entries")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"entries": [
										{
											"transactionDate": "2026-12-22",
											"type": "EXPENSE",
											"category": "식비",
											"item": "장보기",
											"amount": 43000,
											"paymentMethod": "계좌이체 - 카카오뱅크"
										}
									]
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$[0].assetId").value(depositId));

		// Check asset timeline returns both linked transactions and balance histories (initial + manual adjustment)
		mockMvc.perform(get("/api/assets/{id}/timeline", depositId).header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalExpense").value(43000))
				.andExpect(jsonPath("$.transactions", hasSize(1)))
				.andExpect(jsonPath("$.transactions[0].item").value("장보기"))
				.andExpect(jsonPath("$.balanceHistories", hasSize(2)))
				.andExpect(jsonPath("$.balanceHistories[0].previousBalance").value(2500000))
				.andExpect(jsonPath("$.balanceHistories[0].newBalance").value(2650000))
				.andExpect(jsonPath("$.balanceHistories[0].diffAmount").value(150000))
				.andExpect(jsonPath("$.balanceHistories[0].reason").value("실제 통장 잔액 맞춤"))
				.andExpect(jsonPath("$.balanceHistories[1].previousBalance").value(0))
				.andExpect(jsonPath("$.balanceHistories[1].newBalance").value(2500000))
				.andExpect(jsonPath("$.balanceHistories[1].reason").value("처음 금액 입력"));

		// Registering an asset with 0 balance must NOT create an initial balance history record
		String zeroRes = mockMvc.perform(post("/api/assets")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "OTHER",
									"name": "빈 지갑",
									"balance": 0
								}
								"""))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		long zeroId = objectMapper.readTree(zeroRes).get("id").asLong();

		mockMvc.perform(get("/api/assets/{id}/timeline", zeroId).header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.balanceHistories", hasSize(0)));

		// Deleting the asset must preserve historical ledger entries
		mockMvc.perform(delete("/api/assets/{id}", depositId).header("Authorization", authHeader))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", authHeader)
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].paymentMethod").value("계좌이체 - 카카오뱅크"));
	}
}
