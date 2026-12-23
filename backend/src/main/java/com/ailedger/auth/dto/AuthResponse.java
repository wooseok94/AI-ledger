package com.ailedger.auth.dto;

import com.ailedger.book.dto.LedgerBookResponse;
import java.util.List;

public record AuthResponse(
		String accessToken,
		String refreshToken,
		UserProfileResponse user,
		List<LedgerBookResponse> books) {
}
