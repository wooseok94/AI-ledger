package com.ailedger.auth.dto;

import com.ailedger.auth.domain.User;

public record UserProfileResponse(
		Long id,
		String email,
		String name,
		Long activeBookId) {

	public static UserProfileResponse from(User user) {
		return new UserProfileResponse(
				user.getId(),
				user.getEmail(),
				user.getName(),
				user.getActiveBookId());
	}
}
