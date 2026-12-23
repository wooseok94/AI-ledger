package com.ailedger.budget.dto;

import com.ailedger.ledger.domain.StatsPeriod;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpsertCategoryBudgetRequest(
		@NotNull(message = "예산 기간 유형은 필수입니다.")
		StatsPeriod period,
		@NotBlank(message = "기간 키는 필수입니다.")
		@Size(max = 16, message = "기간 키는 16자 이하입니다.")
		String periodKey,
		@NotBlank(message = "카테고리명은 필수입니다.")
		@Size(max = 50, message = "카테고리명은 50자 이하입니다.")
		String category,
		@NotNull(message = "카테고리 예산 금액은 필수입니다.")
		@Min(value = 0, message = "카테고리 예산 금액은 0원 이상이어야 합니다.")
		Long amount) {
}
