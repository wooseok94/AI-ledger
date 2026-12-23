package com.ailedger.book.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateBookRequest(
		@NotBlank(message = "가계부 이름을 입력해 주세요.")
		@Size(max = 80, message = "가계부 이름은 80자 이하로 입력해 주세요.")
		String name) {
}
