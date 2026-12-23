package com.ailedger.card.dto;

import com.ailedger.card.domain.CardType;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateCardRequest(
		@NotNull(message = "카드 유형(CREDIT/CHECK)은 필수입니다.")
		CardType type,
		@NotBlank(message = "카드 이름은 필수입니다.")
		@Size(max = 80, message = "카드 이름은 80자 이하로 입력해 주세요.")
		String name,
		@NotNull(message = "결제 계좌는 필수입니다.")
		Long linkedAssetId,
		@Min(value = 1, message = "결제일은 1일 이상이어야 합니다.")
		@Max(value = 31, message = "결제일은 31일 이하이어야 합니다.")
		Integer paymentDay,
		@Min(value = -2) @Max(value = 0)
		Integer billingStartMonthOffset,
		@Min(value = 1) @Max(value = 31)
		Integer billingStartDay,
		@Min(value = -2) @Max(value = 0)
		Integer billingEndMonthOffset,
		@Min(value = 0) @Max(value = 31)
		Integer billingEndDay,
		@Size(max = 200, message = "메모는 200자 이하로 입력해 주세요.")
		String memo) {
}
