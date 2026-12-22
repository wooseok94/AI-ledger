package com.ailedger.ledger.ai;

import com.ailedger.common.exception.GeminiParseException;
import com.ailedger.config.GeminiProperties;
import com.ailedger.ledger.domain.TransactionType;
import com.ailedger.ledger.dto.ParsedLedgerEntry;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Component
public class GeminiLedgerParser implements LedgerParser {

	private static final String DEFAULT_PAYMENT_METHOD = "카드";
	private static final String DEFAULT_CATEGORY = "기타";
	private static final List<String> DEFAULT_EXPENSE_CATEGORIES = List.of(
			"식비", "카페/간식", "생활/마트", "교통", "주거/통신", "의료/건강", "쇼핑", "문화/여가", "경조사/선물", "기타");
	private static final List<String> DEFAULT_INCOME_CATEGORIES = List.of(
			"급여", "부수입", "용돈", "환급/이자", "기타수입");

	private final RestClient geminiRestClient;
	private final GeminiProperties properties;
	private final ObjectMapper objectMapper;
	private final GeminiUsageTracker usageTracker;

	public GeminiLedgerParser(
			RestClient geminiRestClient,
			GeminiProperties properties,
			ObjectMapper objectMapper,
			GeminiUsageTracker usageTracker) {
		this.geminiRestClient = geminiRestClient;
		this.properties = properties;
		this.objectMapper = objectMapper;
		this.usageTracker = usageTracker;
	}

	@Override
	public List<ParsedLedgerEntry> parse(String message, LocalDate referenceDate, ParseContext context) {
		if (!properties.isConfigured()) {
			throw new GeminiParseException("Gemini API 키가 설정되지 않았습니다. application-local.yml 또는 GEMINI_API_KEY를 확인해 주세요.");
		}

		ParseContext safeContext = context != null ? context : ParseContext.empty();
		String defaultPayment = nonBlankOrDefault(safeContext.defaultPaymentMethod(), DEFAULT_PAYMENT_METHOD);
		Map<String, Object> requestBody = buildRequestBody(message, referenceDate, safeContext, defaultPayment);

		String rawResponse;
		try {
			rawResponse = geminiRestClient.post()
					.uri(uriBuilder -> uriBuilder
							.path("/models/{model}:generateContent")
							.queryParam("key", properties.apiKey())
							.build(properties.model()))
					.contentType(MediaType.APPLICATION_JSON)
					.body(requestBody)
					.retrieve()
					.body(String.class);
		} catch (RestClientException ex) {
			throw new GeminiParseException("Gemini API 호출 중 오류가 발생했습니다: " + ex.getMessage(), ex);
		}

		return extractEntries(rawResponse, referenceDate, defaultPayment);
	}

	private Map<String, Object> buildRequestBody(
			String message,
			LocalDate referenceDate,
			ParseContext context,
			String defaultPayment) {

		List<String> expenseCats = (context.expenseCategories() != null && !context.expenseCategories().isEmpty())
				? context.expenseCategories()
				: DEFAULT_EXPENSE_CATEGORIES;
		List<String> incomeCats = (context.incomeCategories() != null && !context.incomeCategories().isEmpty())
				? context.incomeCategories()
				: DEFAULT_INCOME_CATEGORIES;
		String paymentHint = (context.paymentMethods() != null && !context.paymentMethods().isEmpty())
				? "등록된 결제수단 목록: " + String.join(", ", context.paymentMethods())
				: "예: 카드, 현금, 계좌이체";

		String systemPrompt = """
				당신은 한국어 가계부 자연어 파서입니다.
				사용자의 일상 문장에서 지출(EXPENSE) 또는 수입(INCOME) 내역을 모두 추출해 JSON으로 반환하세요.

				규칙:
				1. 기준 날짜(오늘)는 %s 입니다. "오늘", "어제", "그제", "지난주 토요일" 같은 상대 날짜를 YYYY-MM-DD 형식으로 계산하세요. 날짜 언급이 없으면 기준 날짜를 사용합니다.
				2. 한 문장에 여러 항목이 있으면 entries 배열에 각각 분리해 담으세요.
				3. 카테고리는 다음 목록 중 가장 알맞은 하나를 우선 선택하세요:
				   - 지출: %s
				   - 수입: %s
				4. 금액은 숫자(원 단위 정수)로 변환하세요. 예: "만원" -> 10000, "2만3천원" -> 23000, "4.5천원" -> 4500.
				5. 결제수단 언급이 없으면 "%s"를 기본값으로 사용하세요. (%s)
				6. 문장에 거래 내역이 전혀 없으면 entries를 빈 배열([])로 반환하세요.
				""".formatted(
				referenceDate,
				String.join(", ", expenseCats),
				String.join(", ", incomeCats),
				defaultPayment,
				paymentHint);

		Map<String, Object> entryProperties = new LinkedHashMap<>();
		entryProperties.put("transactionDate", Map.of("type", "STRING", "description", "YYYY-MM-DD 형식의 날짜"));
		entryProperties.put("type", Map.of("type", "STRING", "enum", List.of("EXPENSE", "INCOME")));
		entryProperties.put("category", Map.of("type", "STRING"));
		entryProperties.put("item", Map.of("type", "STRING", "description", "지출/수입 항목명"));
		entryProperties.put("amount", Map.of("type", "INTEGER", "description", "원 단위 양의 정수 금액"));
		entryProperties.put("paymentMethod", Map.of("type", "STRING", "description", "결제수단"));
		entryProperties.put("memo", Map.of("type", "STRING", "description", "부가 메모 (없으면 빈 문자열)"));

		Map<String, Object> entrySchema = Map.of(
				"type", "OBJECT",
				"properties", entryProperties,
				"required", List.of("transactionDate", "type", "category", "item", "amount", "paymentMethod"));

		Map<String, Object> responseSchema = Map.of(
				"type", "OBJECT",
				"properties", Map.of(
						"entries", Map.of(
								"type", "ARRAY",
								"items", entrySchema)),
				"required", List.of("entries"));

		Map<String, Object> body = new LinkedHashMap<>();
		body.put("systemInstruction", Map.of("parts", List.of(Map.of("text", systemPrompt))));
		body.put("contents", List.of(Map.of(
				"role", "user",
				"parts", List.of(Map.of("text", message)))));
		body.put("generationConfig", Map.of(
				"temperature", 0.1,
				"responseMimeType", "application/json",
				"responseSchema", responseSchema));
		return body;
	}

	private List<ParsedLedgerEntry> extractEntries(
			String rawResponse, LocalDate fallbackDate, String defaultPayment) {
		if (rawResponse == null || rawResponse.isBlank()) {
			throw new GeminiParseException("Gemini API 응답이 비어 있습니다.");
		}

		try {
			JsonNode root = objectMapper.readTree(rawResponse);
			long totalTokens = root.path("usageMetadata").path("totalTokenCount").asLong(0L);
			usageTracker.recordUsage(totalTokens);

			JsonNode textNode = root.path("candidates").path(0).path("content").path("parts").path(0).path("text");
			if (textNode.isMissingNode() || textNode.asString().isBlank()) {
				throw new GeminiParseException("Gemini 응답에서 파싱 결과를 찾지 못했습니다.");
			}

			String cleanedJson = stripCodeFences(textNode.asString());
			JsonNode payload = objectMapper.readTree(cleanedJson);
			JsonNode entriesNode = payload.path("entries");
			if (!entriesNode.isArray()) {
				throw new GeminiParseException("Gemini 응답 JSON에 entries 배열이 없습니다.");
			}

			List<ParsedLedgerEntry> results = new ArrayList<>();
			for (JsonNode node : entriesNode) {
				long amount = node.path("amount").asLong(0L);
				String item = node.path("item").asString("").trim();
				if (amount <= 0 || item.isEmpty()) {
					continue;
				}

				LocalDate date = parseDateOrFallback(node.path("transactionDate").asString(""), fallbackDate);
				TransactionType type = parseType(node.path("type").asString("EXPENSE"));
				String category = nonBlankOrDefault(node.path("category").asString(""), DEFAULT_CATEGORY);
				String paymentMethod = nonBlankOrDefault(node.path("paymentMethod").asString(""), defaultPayment);
				String memo = node.path("memo").asString("").trim();

				results.add(new ParsedLedgerEntry(
						date,
						type,
						category,
						item,
						amount,
						paymentMethod,
						memo.isEmpty() ? null : memo));
			}

			return results;
		} catch (JacksonException ex) {
			throw new GeminiParseException("Gemini 응답 JSON 파싱에 실패했습니다.", ex);
		}
	}

	private String stripCodeFences(String text) {
		String trimmed = text.trim();
		if (trimmed.startsWith("```")) {
			int firstNewline = trimmed.indexOf('\n');
			int lastFence = trimmed.lastIndexOf("```");
			if (firstNewline > 0 && lastFence > firstNewline) {
				return trimmed.substring(firstNewline + 1, lastFence).trim();
			}
		}
		return trimmed;
	}

	private LocalDate parseDateOrFallback(String rawDate, LocalDate fallback) {
		if (rawDate == null || rawDate.isBlank()) {
			return fallback;
		}
		try {
			return LocalDate.parse(rawDate.trim());
		} catch (DateTimeParseException ex) {
			return fallback;
		}
	}

	private TransactionType parseType(String rawType) {
		if ("INCOME".equalsIgnoreCase(rawType)) {
			return TransactionType.INCOME;
		}
		return TransactionType.EXPENSE;
	}

	private String nonBlankOrDefault(String value, String fallback) {
		return (value == null || value.isBlank()) ? fallback : value.trim();
	}
}
