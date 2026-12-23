package com.ailedger.auth.security;

public record AuthenticatedUser(
		Long userId,
		String email,
		String name) {
}
