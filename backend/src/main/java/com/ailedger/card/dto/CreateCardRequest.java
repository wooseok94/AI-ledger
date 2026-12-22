package com.ailedger.card.dto;

import com.ailedger.card.domain.CardType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateCardRequest(
		@NotNull(message = "카드 유형(CREDIT/CHECK)은 필수입니다.")
		CardType type,
		@NotBlank(message = "카드 이름은 필수입니다.")
		@Size(max = 80, message = "카드 이름은 80자 이하로 입력해 주세요.")
		String name,
		Long linkedAssetId,
		@Size(max = 200, message = "메모는 200자 이하로 입력해 주세요.")
		String memo) {
}
