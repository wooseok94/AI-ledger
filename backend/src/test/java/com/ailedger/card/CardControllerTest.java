package com.ailedger.card;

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
class CardControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private CardRepository cardRepository;

	@Autowired
	private CreditCardPaymentRepository creditCardPaymentRepository;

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
		creditCardPaymentRepository.deleteAll();
		cardRepository.deleteAll();
		balanceHistoryRepository.deleteAll();
		assetRepository.deleteAll();
		memberRepository.deleteAll();
		bookRepository.deleteAll();
		refreshTokenRepository.deleteAll();
		userRepository.deleteAll();

		authHeader = TestAuthHelper.signup(
				mockMvc, objectMapper, "card@test.com", "pass1234", "테스터", null).bearer();
	}

	@Test
	void cardRequiredAccountCheckDeductionAndCreditBusinessDayBillPayment() throws Exception {
		mockMvc.perform(post("/api/cards")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "CHECK",
									"name": "무계좌 카드"
								}
								"""))
				.andExpect(status().isBadRequest());

		String assetRes = mockMvc.perform(post("/api/assets")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "DEPOSIT",
									"name": "카카오뱅크",
									"balance": 1000000
								}
								"""))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		long assetId = objectMapper.readTree(assetRes).get("id").asLong();

		String creditRes = mockMvc.perform(post("/api/cards")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "CREDIT",
									"name": "현대카드",
									"linkedAssetId": %d,
									"paymentDay": 25,
									"billingStartMonthOffset": -1,
									"billingStartDay": 1,
									"billingEndMonthOffset": -1,
									"billingEndDay": 0,
									"memo": "주력 카드"
								}
								""".formatted(assetId)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("신용카드 - 현대카드"))
				.andExpect(jsonPath("$.paymentDay").value(25))
				.andExpect(jsonPath("$.linkedAssetName").value("카카오뱅크"))
				.andReturn()
				.getResponse()
				.getContentAsString();

		long creditId = objectMapper.readTree(creditRes).get("id").asLong();

		mockMvc.perform(post("/api/cards")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "CHECK",
									"name": "카카오뱅크 체크",
									"linkedAssetId": %d
								}
								""".formatted(assetId)))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("체크카드 - 카카오뱅크 체크"));

		String entriesRes = mockMvc.perform(post("/api/ledger/entries")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"entries": [
										{
											"transactionDate": "2026-11-15",
											"type": "EXPENSE",
											"category": "식비",
											"item": "11월 외식",
											"amount": 100000,
											"paymentMethod": "신용카드 - 현대카드"
										},
										{
											"transactionDate": "2026-12-23",
											"type": "EXPENSE",
											"category": "카페/간식",
											"item": "커피",
											"amount": 5000,
											"paymentMethod": "체크카드 - 카카오뱅크 체크"
										}
									]
								}
								"""))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();

		long checkEntryId = objectMapper.readTree(entriesRes).get(1).get("id").asLong();

		mockMvc.perform(get("/api/assets").header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalBalance").value(995000));

		mockMvc.perform(delete("/api/ledger/entries/{id}", checkEntryId).header("Authorization", authHeader))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/assets").header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalBalance").value(1000000));

		mockMvc.perform(get("/api/cards/bills")
						.header("Authorization", authHeader)
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].billedAmount").value(100000))
				.andExpect(jsonPath("$[0].nominalPaymentDate").value("2026-12-25"))
				.andExpect(jsonPath("$[0].adjustedPaymentDate").value("2026-12-28"))
				.andExpect(jsonPath("$[0].shiftedToBusinessDay").value(true))
				.andExpect(jsonPath("$[0].paid").value(false));

		mockMvc.perform(post("/api/cards/{id}/pay", creditId)
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"billingMonth": "2026-12",
									"paidAmount": 90000
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.paid").value(true))
				.andExpect(jsonPath("$.paidAmount").value(90000));

		mockMvc.perform(get("/api/assets").header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalBalance").value(910000));

		mockMvc.perform(post("/api/cards/{id}/pay", creditId)
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"billingMonth": "2026-12",
									"paidAmount": 90000
								}
								"""))
				.andExpect(status().isBadRequest());

		mockMvc.perform(patch("/api/cards/{id}", creditId)
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "현대 M카드" }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("신용카드 - 현대 M카드"));

		mockMvc.perform(delete("/api/cards/{id}", creditId).header("Authorization", authHeader))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", authHeader)
						.param("year", "2026")
						.param("month", "11"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].paymentMethod").value("신용카드 - 현대카드"));
	}
}
