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
		@Size(max = 50, message = "지출 카테고리는 최대 50개까지 전달할 수 있습니다.")
		List<@Size(max = 50) String> expenseCategories,
		@Size(max = 50, message = "수입 카테고리는 최대 50개까지 전달할 수 있습니다.")
		List<@Size(max = 50) String> incomeCategories,
		@Size(max = 50, message = "결제수단은 최대 50개까지 전달할 수 있습니다.")
		List<@Size(max = 100) String> paymentMethods,
		@Size(max = 100, message = "기본 결제수단은 100자 이하로 입력해 주세요.")
		String defaultPaymentMethod) {
}
