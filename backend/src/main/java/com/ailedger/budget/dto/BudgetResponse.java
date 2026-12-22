package com.ailedger.budget.dto;

import com.ailedger.budget.domain.Budget;
import com.ailedger.ledger.domain.StatsPeriod;
import java.time.OffsetDateTime;

public record BudgetResponse(
		Long id,
		StatsPeriod period,
		String periodKey,
		Long amount,
		OffsetDateTime updatedAt) {

	public static BudgetResponse from(Budget budget) {
		return new BudgetResponse(
				budget.getId(),
				budget.getPeriod(),
				budget.getPeriodKey(),
				budget.getAmount(),
				budget.getUpdatedAt());
	}

	public static BudgetResponse cleared(StatsPeriod period, String periodKey) {
		return new BudgetResponse(null, period, periodKey, 0L, null);
	}
}
