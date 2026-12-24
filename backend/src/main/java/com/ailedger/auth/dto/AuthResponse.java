package com.ailedger.auth.dto;

import com.ailedger.book.dto.LedgerBookResponse;
import java.util.List;

public record AuthResponse(
		String accessToken,
		String refreshToken,
		boolean pendingApproval,
		String message,
		UserProfileResponse user,
		List<LedgerBookResponse> books) {
}
