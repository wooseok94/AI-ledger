package com.ailedger.asset.dto;

import java.util.List;

public record AssetOverviewResponse(
		long totalBalance,
		long allTotalBalance,
		int includedCount,
		int assetCount,
		List<AssetResponse> assets) {
}
