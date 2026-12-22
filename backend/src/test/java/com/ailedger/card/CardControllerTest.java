package com.ailedger.card;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ailedger.card.repository.CardRepository;
import com.ailedger.ledger.repository.LedgerEntryRepository;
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
	private LedgerEntryRepository ledgerEntryRepository;

	@Autowired
	private ObjectMapper objectMapper;

	@BeforeEach
	void setUp() {
		ledgerEntryRepository.deleteAll();
		cardRepository.deleteAll();
	}

	@Test
	void cardCrudAndCreditSummarySplitAndSafeDelete() throws Exception {
		String creditRes = mockMvc.perform(post("/api/cards")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "CREDIT",
									"name": "현대카드",
									"memo": "주력 카드"
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("신용카드 - 현대카드"))
				.andReturn()
				.getResponse()
				.getContentAsString();

		long creditId = objectMapper.readTree(creditRes).get("id").asLong();

		mockMvc.perform(post("/api/cards")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "CHECK",
									"name": "카카오뱅크 체크"
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("체크카드 - 카카오뱅크 체크"));

		mockMvc.perform(get("/api/cards"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)));

		// Create one credit card expense and one regular (check card) expense
		mockMvc.perform(post("/api/ledger/entries")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"entries": [
										{
											"transactionDate": "2026-12-23",
											"type": "EXPENSE",
											"category": "식비",
											"item": "저녁 외식",
											"amount": 50000,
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
				.andExpect(status().isCreated());

		mockMvc.perform(get("/api/ledger/summary")
						.param("period", "MONTHLY")
						.param("year", "2026")
						.param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalExpense").value(55000))
				.andExpect(jsonPath("$.creditCardExpense").value(50000))
				.andExpect(jsonPath("$.regularExpense").value(5000));

		// Update card name and delete card -> historical ledger entry must remain intact
		mockMvc.perform(patch("/api/cards/{id}", creditId)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{ "name": "현대 M카드" }
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.linkedPaymentMethod").value("신용카드 - 현대 M카드"));

		mockMvc.perform(delete("/api/cards/{id}", creditId))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/ledger/entries").param("year", "2026").param("month", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[1].paymentMethod").value("신용카드 - 현대카드"));
	}
}
