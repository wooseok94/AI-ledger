package com.ailedger.ledger.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record CreateLedgerEntriesRequest(
		String rawInput,
		@NotEmpty(message = "저장할 거래 항목이 최소 1개 이상 필요합니다.")
		List<@Valid ParsedLedgerEntry> entries) {
}
