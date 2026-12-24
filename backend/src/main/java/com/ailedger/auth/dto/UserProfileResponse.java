package com.ailedger.auth.dto;

import com.ailedger.auth.domain.User;
import com.ailedger.auth.domain.UserRole;
import com.ailedger.auth.domain.UserStatus;

public record UserProfileResponse(
		Long id,
		String email,
		String name,
		UserRole role,
		UserStatus status,
		Long activeBookId) {

	public static UserProfileResponse from(User user) {
		return new UserProfileResponse(
				user.getId(),
				user.getEmail(),
				user.getName(),
				user.getRole(),
				user.getStatus(),
				user.getActiveBookId());
	}
}
