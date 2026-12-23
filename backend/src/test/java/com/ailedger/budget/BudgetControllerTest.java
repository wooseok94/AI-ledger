package com.ailedger.budget;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.auth.repository.RefreshTokenRepository;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.book.repository.LedgerBookMemberRepository;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.budget.repository.BudgetRepository;
import com.ailedger.budget.repository.BudgetRolloverLogRepository;
import com.ailedger.budget.repository.CategoryBudgetRepository;
import com.ailedger.support.TestAuthHelper;
import java.time.YearMonth;
import java.time.ZoneId;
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
class BudgetControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private ObjectMapper objectMapper;

	@Autowired
	private BudgetRepository budgetRepository;

	@Autowired
	private CategoryBudgetRepository categoryBudgetRepository;

	@Autowired
	private BudgetRolloverLogRepository rolloverLogRepository;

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

	private String authHeader;

	@BeforeEach
	void setUp() throws Exception {
		rolloverLogRepository.deleteAll();
		categoryBudgetRepository.deleteAll();
		budgetRepository.deleteAll();
		assetRepository.deleteAll();
		memberRepository.deleteAll();
		bookRepository.deleteAll();
		refreshTokenRepository.deleteAll();
		userRepository.deleteAll();

		authHeader = TestAuthHelper.signup(
				mockMvc, objectMapper, "budget@test.com", "pass1234", "테스터", null).bearer();
	}

	@Test
	void upsertBatchClearCategoryBudgetsAndMonthlyAutoRollover() throws Exception {
		YearMonth currentYm = YearMonth.now(ZoneId.of("Asia/Seoul"));
		YearMonth prevYm = currentYm.minusMonths(1);

		mockMvc.perform(put("/api/budgets")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"period": "MONTHLY",
									"periodKey": "%s",
									"amount": 1500000
								}
								""".formatted(prevYm.toString())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.amount").value(1500000));

		mockMvc.perform(put("/api/budgets/categories/batch")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"budgets": [
										{ "period": "MONTHLY", "periodKey": "%s", "category": "식비", "amount": 450000 },
										{ "period": "MONTHLY", "periodKey": "%s", "category": "교통", "amount": 150000 }
									]
								}
								""".formatted(prevYm.toString(), prevYm.toString())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)));

		mockMvc.perform(get("/api/budgets")
						.header("Authorization", authHeader)
						.param("period", "MONTHLY"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[1].periodKey").value(currentYm.toString()))
				.andExpect(jsonPath("$[1].amount").value(1500000));

		mockMvc.perform(get("/api/budgets/categories")
						.header("Authorization", authHeader)
						.param("period", "MONTHLY")
						.param("periodKey", currentYm.toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].category").value("식비"))
				.andExpect(jsonPath("$[0].amount").value(450000));

		mockMvc.perform(put("/api/budgets/batch")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"budgets": [
										{ "period": "WEEKLY", "periodKey": "2026-12-21", "amount": 210000 },
										{ "period": "DAILY", "periodKey": "2026-12-21", "amount": 30000 },
										{ "period": "DAILY", "periodKey": "2026-12-22", "amount": 30000 }
									]
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(3)));

		mockMvc.perform(get("/api/budgets")
						.header("Authorization", authHeader)
						.param("period", "DAILY"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)));

		mockMvc.perform(put("/api/budgets")
						.header("Authorization", authHeader)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"period": "MONTHLY",
									"periodKey": "%s",
									"amount": 0
								}
								""".formatted(currentYm.toString())))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.amount").value(0));

		mockMvc.perform(get("/api/budgets")
						.header("Authorization", authHeader)
						.param("period", "MONTHLY"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].periodKey").value(prevYm.toString()));

		mockMvc.perform(delete("/api/budgets/all").header("Authorization", authHeader))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/budgets").header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));

		mockMvc.perform(get("/api/budgets/categories").header("Authorization", authHeader))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}
}
