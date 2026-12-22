package com.ailedger.ledger.dto;

import com.ailedger.ledger.domain.StatsPeriod;
import java.time.LocalDate;
import java.util.List;

public record MonthlySummaryResponse(
		StatsPeriod period,
		LocalDate startDate,
		LocalDate endDate,
		int year,
		Integer month,
		long totalIncome,
		long totalExpense,
		long regularExpense,
		long creditCardExpense,
		long netAmount,
		long entryCount,
		List<CategoryBreakdown> expenseByCategory,
		List<MonthlyTrend> monthlyTrend) {

	public record CategoryBreakdown(
			String category,
			long totalAmount,
			long count) {
	}

	public record MonthlyTrend(
			int month,
			long totalIncome,
			long totalExpense) {
	}
}
