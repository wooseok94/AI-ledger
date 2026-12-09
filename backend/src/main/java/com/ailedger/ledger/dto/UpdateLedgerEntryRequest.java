package com.ailedger.ledger.dto;

import com.ailedger.ledger.domain.TransactionType;
import jakarta.validation.constraints.Positive;
import java.time.LocalDate;

public record UpdateLedgerEntryRequest(
		LocalDate transactionDate,
		TransactionType type,
		String category,
		String item,
		@Positive(message = "금액은 0보다 커야 합니다.")
		Long amount,
		String paymentMethod,
		String memo) {
}
