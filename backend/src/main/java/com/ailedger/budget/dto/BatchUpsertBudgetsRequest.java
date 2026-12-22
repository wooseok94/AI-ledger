package com.ailedger.budget.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record BatchUpsertBudgetsRequest(
		@NotEmpty(message = "저장할 예산 목록은 최소 1건 이상이어야 합니다.")
		@Valid
		List<UpsertBudgetRequest> budgets) {
}
