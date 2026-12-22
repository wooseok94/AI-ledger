package com.ailedger.card.dto;

import com.ailedger.card.domain.Card;
import com.ailedger.card.domain.CardType;
import java.time.OffsetDateTime;

public record CardResponse(
		Long id,
		CardType type,
		String name,
		String linkedPaymentMethod,
		Long linkedAssetId,
		String linkedAssetName,
		String memo,
		OffsetDateTime createdAt,
		OffsetDateTime updatedAt) {

	public static CardResponse from(Card card, String linkedAssetName) {
		return new CardResponse(
				card.getId(),
				card.getType(),
				card.getName(),
				card.linkedPaymentMethod(),
				card.getLinkedAssetId(),
				linkedAssetName,
				card.getMemo(),
				card.getCreatedAt(),
				card.getUpdatedAt());
	}
}
