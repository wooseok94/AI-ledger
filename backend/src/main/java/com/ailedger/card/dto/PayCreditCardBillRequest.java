package com.ailedger.card.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record PayCreditCardBillRequest(
		@NotBlank(message = "청구 월(YYYY-MM)은 필수입니다.")
		@Pattern(regexp = "^\\d{4}-\\d{2}$", message = "청구 월은 YYYY-MM 형식이어야 합니다.")
		String billingMonth,
		@NotNull(message = "납부 금액은 필수입니다.")
		@Min(value = 0, message = "납부 금액은 0원 이상이어야 합니다.")
		Long paidAmount) {
}
