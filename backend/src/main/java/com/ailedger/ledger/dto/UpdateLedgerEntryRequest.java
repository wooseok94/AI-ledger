package com.ailedger.ledger.dto;

import com.ailedger.ledger.domain.TransactionType;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record UpdateLedgerEntryRequest(
		LocalDate transactionDate,
		TransactionType type,
		@Size(max = 50, message = "카테고리는 50자 이하로 입력해 주세요.")
		String category,
		@Size(max = 120, message = "항목명은 120자 이하로 입력해 주세요.")
		String item,
		@Positive(message = "금액은 0보다 커야 합니다.")
		Long amount,
		@Size(max = 100, message = "결제수단은 100자 이하로 입력해 주세요.")
		String paymentMethod,
		@Size(max = 300, message = "메모는 300자 이하로 입력해 주세요.")
		String memo) {
}
