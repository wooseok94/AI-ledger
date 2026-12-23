package com.ailedger.book.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record JoinBookRequest(
		@NotBlank(message = "초대 코드를 입력해 주세요.")
		@Size(max = 16, message = "초대 코드는 16자 이하입니다.")
		String inviteCode) {
}
