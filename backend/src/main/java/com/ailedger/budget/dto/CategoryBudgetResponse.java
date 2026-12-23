package com.ailedger.budget.dto;

import com.ailedger.budget.domain.CategoryBudget;
import com.ailedger.ledger.domain.StatsPeriod;
import java.time.OffsetDateTime;

public record CategoryBudgetResponse(
		Long id,
		StatsPeriod period,
		String periodKey,
		String category,
		Long amount,
		OffsetDateTime updatedAt) {

	public static CategoryBudgetResponse from(CategoryBudget entity) {
		return new CategoryBudgetResponse(
				entity.getId(),
				entity.getPeriod(),
				entity.getPeriodKey(),
				entity.getCategory(),
				entity.getAmount(),
				entity.getUpdatedAt());
	}

	public static CategoryBudgetResponse cleared(StatsPeriod period, String periodKey, String category) {
		return new CategoryBudgetResponse(null, period, periodKey, category, 0L, null);
	}
}
