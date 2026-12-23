package com.ailedger.budget;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ailedger.budget.repository.BudgetRepository;
import com.ailedger.budget.repository.BudgetRolloverLogRepository;
import com.ailedger.budget.repository.CategoryBudgetRepository;
import java.time.YearMonth;
import java.time.ZoneId;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class BudgetControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private BudgetRepository budgetRepository;

	@Autowired
	private CategoryBudgetRepository categoryBudgetRepository;

	@Autowired
	private BudgetRolloverLogRepository rolloverLogRepository;

	@BeforeEach
	void setUp() {
		rolloverLogRepository.deleteAll();
		categoryBudgetRepository.deleteAll();
		budgetRepository.deleteAll();
	}

	@Test
	void upsertBatchClearCategoryBudgetsAndMonthlyAutoRollover() throws Exception {
		YearMonth currentYm = YearMonth.now(ZoneId.of("Asia/Seoul"));
		YearMonth prevYm = currentYm.minusMonths(1);

		// Register previous month's total + category budgets
		mockMvc.perform(put("/api/budgets")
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

		// Reading budgets automatically rolls over previous month into current month (total + categories)
		mockMvc.perform(get("/api/budgets").param("period", "MONTHLY"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[1].periodKey").value(currentYm.toString()))
				.andExpect(jsonPath("$[1].amount").value(1500000));

		mockMvc.perform(get("/api/budgets/categories")
						.param("period", "MONTHLY")
						.param("periodKey", currentYm.toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].category").value("식비"))
				.andExpect(jsonPath("$[0].amount").value(450000));

		// Batch upsert weekly + daily
		mockMvc.perform(put("/api/budgets/batch")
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

		mockMvc.perform(get("/api/budgets").param("period", "DAILY"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)));

		// Clearing current month budget must NOT re-trigger auto-rollover
		mockMvc.perform(put("/api/budgets")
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

		mockMvc.perform(get("/api/budgets").param("period", "MONTHLY"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].periodKey").value(prevYm.toString()));

		// Deleting all budgets clears budgets, category budgets, and rollover logs
		mockMvc.perform(delete("/api/budgets/all"))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/budgets"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));

		mockMvc.perform(get("/api/budgets/categories"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}
}
