package com.ailedger.asset.dto;

import com.ailedger.ledger.dto.LedgerEntryResponse;
import java.util.List;

public record AssetTimelineResponse(
		AssetResponse asset,
		long totalIncome,
		long totalExpense,
		List<LedgerEntryResponse> transactions,
		List<AssetBalanceHistoryResponse> balanceHistories) {
}
