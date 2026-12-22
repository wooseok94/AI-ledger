package com.ailedger.budget;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ailedger.budget.repository.BudgetRepository;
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

	@BeforeEach
	void setUp() {
		budgetRepository.deleteAll();
	}

	@Test
	void upsertBatchAndClearBudgets() throws Exception {
		mockMvc.perform(put("/api/budgets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"period": "MONTHLY",
									"periodKey": "2026-11",
									"amount": 1500000
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.period").value("MONTHLY"))
				.andExpect(jsonPath("$.periodKey").value("2026-11"))
				.andExpect(jsonPath("$.amount").value(1500000));

		// Batch upsert (e.g., weekly -> daily distribution)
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

		// Amount 0 clears the budget row
		mockMvc.perform(put("/api/budgets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"period": "MONTHLY",
									"periodKey": "2026-11",
									"amount": 0
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.amount").value(0));

		mockMvc.perform(get("/api/budgets").param("period", "MONTHLY"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}
}
