package com.ailedger.asset.dto;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.domain.AssetType;
import java.time.OffsetDateTime;

public record AssetResponse(
		Long id,
		AssetType type,
		String name,
		Long balance,
		String memo,
		OffsetDateTime createdAt,
		OffsetDateTime updatedAt) {

	public static AssetResponse from(Asset asset) {
		return new AssetResponse(
				asset.getId(),
				asset.getType(),
				asset.getName(),
				asset.getBalance(),
				asset.getMemo(),
				asset.getCreatedAt(),
				asset.getUpdatedAt());
	}
}
