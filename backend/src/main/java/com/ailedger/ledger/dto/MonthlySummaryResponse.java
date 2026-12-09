package com.ailedger.ledger.dto;

import java.util.List;

public record MonthlySummaryResponse(
		int year,
		int month,
		long totalIncome,
		long totalExpense,
		long netAmount,
		long entryCount,
		List<CategoryBreakdown> expenseByCategory) {

	public record CategoryBreakdown(
			String category,
			long totalAmount,
			long count) {
	}
}
