package com.ailedger.asset;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.ailedger.asset.repository.AssetRepository;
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
	private ObjectMapper objectMapper;

	@BeforeEach
	void setUp() {
		assetRepository.deleteAll();
	}

	@Test
	void assetCrudAndTotalBalanceFlow() throws Exception {
		String bankRes = mockMvc.perform(post("/api/assets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "BANK",
									"name": "카카오뱅크 입출금",
									"balance": 2500000,
									"memo": "생활비 계좌"
								}
								"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.name").value("카카오뱅크 입출금"))
				.andReturn()
				.getResponse()
				.getContentAsString();

		long bankId = objectMapper.readTree(bankRes).get("id").asLong();

		mockMvc.perform(post("/api/assets")
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"type": "PAY",
									"name": "카카오페이",
									"balance": 120000
								}
								"""))
				.andExpect(status().isCreated());

		mockMvc.perform(get("/api/assets"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalBalance").value(2620000))
				.andExpect(jsonPath("$.assetCount").value(2))
				.andExpect(jsonPath("$.assets", hasSize(2)));

		mockMvc.perform(patch("/api/assets/{id}", bankId)
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{
									"balance": 3000000
								}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.balance").value(3000000));

		mockMvc.perform(delete("/api/assets/{id}", bankId))
				.andExpect(status().isNoContent());

		mockMvc.perform(get("/api/assets"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalBalance").value(120000))
				.andExpect(jsonPath("$.assetCount").value(1));
	}
}
