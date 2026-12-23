package com.ailedger.auth.dto;

import com.ailedger.book.dto.LedgerBookResponse;
import java.util.List;

public record MeResponse(
		UserProfileResponse user,
		List<LedgerBookResponse> books) {
}
