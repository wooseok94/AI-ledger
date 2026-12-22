package com.ailedger.asset.dto;

import java.util.List;

public record AssetOverviewResponse(
		long totalBalance,
		int assetCount,
		List<AssetResponse> assets) {
}
