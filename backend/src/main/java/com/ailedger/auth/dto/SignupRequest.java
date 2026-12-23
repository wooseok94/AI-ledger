package com.ailedger.auth.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupRequest(
		@NotBlank(message = "이메일을 입력해 주세요.")
		@Email(message = "올바른 이메일 형식이 아닙니다.")
		@Size(max = 120)
		String email,
		@NotBlank(message = "비밀번호를 입력해 주세요.")
		@Size(min = 6, max = 72, message = "비밀번호는 6자 이상 72자 이하로 입력해 주세요.")
		String password,
		@NotBlank(message = "표시 이름을 입력해 주세요.")
		@Size(max = 40, message = "표시 이름은 40자 이하로 입력해 주세요.")
		String name,
		@Size(max = 16)
		String inviteCode) {
}
