package com.ailedger.ledger.dto;

import java.util.List;

public record ParseLedgerResponse(
		String rawInput,
		List<ParsedLedgerEntry> entries) {
}
