package com.ailedger.ledger;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.BDDMockito.given;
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
import com.ailedger.ledger.ai.LedgerParser;
import com.ailedger.ledger.domain.TransactionType;
import com.ailedger.ledger.dto.ParsedLedgerEntry;
import com.ailedger.ledger.repository.LedgerEntryRepository;
import com.ailedger.support.TestAuthHelper;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
class LedgerControllerTest {

	@Autowired
	private MockMvc mockMvc;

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

	@Autowired
	private ObjectMapper objectMapper;

	@MockitoBean
	private LedgerParser ledgerParser;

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
				mockMvc, objectMapper, "ledger@test.com", "pass1234", "테스터", null).bearer();
	}

	@Test
	void parseNaturalLanguage_returnsStructuredEntries() throws Exception {
		given(ledgerParser.parse(eq("오늘 점심 김치찌개 만원, 커피 4500원"), any(LocalDate.class), any()))
				.willReturn(List.of(
						new ParsedLedgerEntry(
								LocalDate.of(2026, 12, 9),
								TransactionType.EXPENSE,
								"식비",
								"김치찌개",
								10000L,
								"카드",
								null),
						new ParsedLedgerEntry(
								LocalDate.of(2026, 12, 9),
								TransactionType.EXPENSE,
								"카페/간식",
								"커피",
								4500L,
								"카드",
								null)));

		mockMvc.perform(post("/api/ledger/parse")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"message": "오늘 점심 김치찌개 만원, 커피 4500원",
									"referenceDate": "2026-12-09"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.rawInput").value("오늘 점심 김치찌개 만원, 커피 4500원"))
				.andExpect(jsonPath("$.entries", hasSize(2)))
				.andExpect(jsonPath("$.entries[0].item").value("김치찌개"))
				.andExpect(jsonPath("$.entries[0].amount").value(10000))
				.andExpect(jsonPath("$.entries[1].category").value("카페/간식"));
	}

	@Test
	void parseNaturalLanguage_rejectsBlankMessage() throws Exception {
		mockMvc.perform(post("/api/ledger/parse")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "message": "   " }
								"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
	}

	@Test
	void crudAndMonthlySummaryFlow() throws Exception {
		String createResponse = mockMvc.perform(post("/api/ledger/entries")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"rawInput": "점심 12000원, 월급 300만원",
									"entries": [
										{
											"transactionDate": "2026-12-09",
											"type": "EXPENSE",
											"category": "식비",
											"item": "김치찌개",
											"amount": 12000,
											"paymentMethod": "현대카드",
											"memo": "점심"
										},
										{
											"transactionDate": "2026-12-05",
											"type": "INCOME",
											"category": "급여",
											"item": "12월 급여",
											"amount": 3000000,
											"paymentMethod": "계좌이체",
											"memo": ""
										}
									]
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$", hasSize(2)))
				.andReturn()
				.getResponse()
				.getContentAsString();

		JsonNode createdArray = objectMapper.readTree(createResponse);
		long firstId = createdArray.get(0).get("id").asLong();

		mockMvc.perform(get("/api/ledger/entries")
						.header("Authorization", authHeader)
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].item").value("김치찌개"));

		mockMvc.perform(patch("/api/ledger/entries/{id}", firstId)
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"amount": 13500,
									"memo": "사리 추가"
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.amount").value(13500))
				.andExpect(jsonPath("$.memo").value("사리 추가"));

		mockMvc.perform(get("/api/ledger/summary")
						.header("Authorization", authHeader)
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalIncome").value(3000000))
				.andExpect(jsonPath("$.totalExpense").value(13500))
				.andExpect(jsonPath("$.netAmount").value(2986500))
				.andExpect(jsonPath("$.expenseByCategory[0].category").value("식비"))
				.andExpect(jsonPath("$.expenseByCategory[0].totalAmount").value(13500));

		mockMvc.perform(delete("/api/ledger/entries/{id}", firstId)
						.header("Authorization", authHeader))
				.andExpect(status().isNoContent());

		mockMvc.perform(delete("/api/ledger/entries/{id}", firstId)
						.header("Authorization", authHeader))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("NOT_FOUND"));
	}

	@Test
	void dailyAndYearlySummaryQueries() throws Exception {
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
											"item": "점심",
											"amount": 11000,
											"paymentMethod": "카드"
										},
										{
											"transactionDate": "2026-11-10",
											"type": "EXPENSE",
											"category": "교통",
											"item": "택시",
											"amount": 15000,
											"paymentMethod": "카드"
										}
									]
								}
								"""))
				.andExpect(status().isCreated());

		mockMvc.perform(get("/api/ledger/summary")
						.header("Authorization", authHeader)
						.param("period", "DAILY")
						.param("date", "2026-12-22"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.period").value("DAILY"))
				.andExpect(jsonPath("$.totalExpense").value(11000))
				.andExpect(jsonPath("$.entryCount").value(1));

		mockMvc.perform(get("/api/ledger/summary")
						.header("Authorization", authHeader)
						.param("period", "WEEKLY")
						.param("date", "2026-12-22"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.period").value("WEEKLY"))
				.andExpect(jsonPath("$.startDate").value("2026-12-21"))
				.andExpect(jsonPath("$.endDate").value("2026-12-27"))
				.andExpect(jsonPath("$.totalExpense").value(11000))
				.andExpect(jsonPath("$.entryCount").value(1));

		mockMvc.perform(get("/api/ledger/summary")
						.header("Authorization", authHeader)
						.param("period", "YEARLY")
						.param("year", "2026"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.period").value("YEARLY"))
				.andExpect(jsonPath("$.totalExpense").value(26000))
				.andExpect(jsonPath("$.monthlyTrend", hasSize(12)))
				.andExpect(jsonPath("$.monthlyTrend[10].totalExpense").value(15000))
				.andExpect(jsonPath("$.monthlyTrend[11].totalExpense").value(11000));
	}
}
