package com.ailedger.book.dto;

import com.ailedger.book.domain.BookRole;
import java.time.OffsetDateTime;
import java.util.List;

public record LedgerBookResponse(
		Long id,
		String name,
		String inviteCode,
		BookRole myRole,
		boolean active,
		int memberCount,
		List<BookMemberResponse> members,
		OffsetDateTime createdAt) {

	public record BookMemberResponse(
			Long userId,
			String name,
			String email,
			BookRole role,
			OffsetDateTime joinedAt) {
	}
}
