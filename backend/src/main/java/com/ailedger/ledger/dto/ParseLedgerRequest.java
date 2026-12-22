package com.ailedger.ledger.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.util.List;

public record ParseLedgerRequest(
		@NotBlank(message = "입력 문장은 비어 있을 수 없습니다.")
		@Size(max = 500, message = "입력 문장은 500자 이하로 입력해 주세요.")
		String message,
		LocalDate referenceDate,
		List<String> expenseCategories,
		List<String> incomeCategories,
		List<String> paymentMethods,
		String defaultPaymentMethod) {
}
