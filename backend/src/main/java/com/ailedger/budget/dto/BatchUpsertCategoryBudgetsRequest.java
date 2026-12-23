package com.ailedger.budget.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record BatchUpsertCategoryBudgetsRequest(
		@NotEmpty(message = "저장할 카테고리 예산 목록은 최소 1건 이상이어야 합니다.")
		@Valid
		List<UpsertCategoryBudgetRequest> budgets) {
}
