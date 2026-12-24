package com.ailedger.auth.dto;

import com.ailedger.auth.domain.User;
import com.ailedger.auth.domain.UserRole;
import com.ailedger.auth.domain.UserStatus;
import java.time.OffsetDateTime;

public record AdminUserResponse(
		Long id,
		String email,
		String name,
		UserRole role,
		UserStatus status,
		String pendingInviteCode,
		OffsetDateTime createdAt,
		OffsetDateTime updatedAt) {

	public static AdminUserResponse from(User user) {
		return new AdminUserResponse(
				user.getId(),
				user.getEmail(),
				user.getName(),
				user.getRole(),
				user.getStatus(),
				user.getPendingInviteCode(),
				user.getCreatedAt(),
				user.getUpdatedAt());
	}
}
