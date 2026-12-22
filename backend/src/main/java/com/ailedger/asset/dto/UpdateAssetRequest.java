package com.ailedger.asset.dto;

import com.ailedger.asset.domain.AssetType;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record UpdateAssetRequest(
		AssetType type,
		@Size(max = 80, message = "자산 이름은 80자 이하로 입력해 주세요.")
		String name,
		@PositiveOrZero(message = "잔액은 0원 이상이어야 합니다.")
		Long balance,
		Boolean includedInTotal,
		@Size(max = 200, message = "메모는 200자 이하로 입력해 주세요.")
		String memo,
		@Size(max = 200, message = "수정 사유는 200자 이하로 입력해 주세요.")
		String adjustmentReason) {
}
