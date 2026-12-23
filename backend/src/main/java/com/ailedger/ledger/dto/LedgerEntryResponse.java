package com.ailedger.ledger.dto;

import com.ailedger.ledger.domain.LedgerEntry;
import com.ailedger.ledger.domain.TransactionType;
import java.time.LocalDate;
import java.time.OffsetDateTime;

public record LedgerEntryResponse(
		Long id,
		LocalDate transactionDate,
		TransactionType type,
		String category,
		String item,
		Long amount,
		String paymentMethod,
		Long assetId,
		Long createdByUserId,
		String createdByName,
		String memo,
		String rawInput,
		OffsetDateTime createdAt,
		OffsetDateTime updatedAt) {

	public static LedgerEntryResponse from(LedgerEntry entry) {
		return new LedgerEntryResponse(
				entry.getId(),
				entry.getTransactionDate(),
				entry.getType(),
				entry.getCategory(),
				entry.getItem(),
				entry.getAmount(),
				entry.getPaymentMethod(),
				entry.getAssetId(),
				entry.getCreatedByUserId(),
				entry.getCreatedByName(),
				entry.getMemo(),
				entry.getRawInput(),
				entry.getCreatedAt(),
				entry.getUpdatedAt());
	}
}
