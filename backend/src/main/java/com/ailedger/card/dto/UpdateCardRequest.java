package com.ailedger.card.dto;

import com.ailedger.card.domain.CardType;
import jakarta.validation.constraints.Size;

public record UpdateCardRequest(
		CardType type,
		@Size(max = 80, message = "카드 이름은 80자 이하로 입력해 주세요.")
		String name,
		Long linkedAssetId,
		Boolean clearLinkedAsset,
		@Size(max = 200, message = "메모는 200자 이하로 입력해 주세요.")
		String memo) {
}
