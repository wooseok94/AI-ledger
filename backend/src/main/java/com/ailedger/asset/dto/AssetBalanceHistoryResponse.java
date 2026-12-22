package com.ailedger.asset.dto;

import com.ailedger.asset.domain.AssetBalanceHistory;
import java.time.OffsetDateTime;

public record AssetBalanceHistoryResponse(
		Long id,
		Long assetId,
		Long previousBalance,
		Long newBalance,
		Long diffAmount,
		String reason,
		OffsetDateTime createdAt) {

	public static AssetBalanceHistoryResponse from(AssetBalanceHistory history) {
		return new AssetBalanceHistoryResponse(
				history.getId(),
				history.getAssetId(),
				history.getPreviousBalance(),
				history.getNewBalance(),
				history.getDiffAmount(),
				history.getReason(),
				history.getCreatedAt());
	}
}
