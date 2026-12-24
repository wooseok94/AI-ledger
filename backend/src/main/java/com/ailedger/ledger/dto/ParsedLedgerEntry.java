package com.ailedger.ledger.dto;

import com.ailedger.ledger.domain.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record ParsedLedgerEntry(
		@NotNull(message = "거래 날짜는 필수입니다.")
		LocalDate transactionDate,
		@NotNull(message = "거래 유형(EXPENSE/INCOME)은 필수입니다.")
		TransactionType type,
		@NotBlank(message = "카테고리는 필수입니다.")
		@Size(max = 50, message = "카테고리는 50자 이하로 입력해 주세요.")
		String category,
		@NotBlank(message = "항목명은 필수입니다.")
		@Size(max = 120, message = "항목명은 120자 이하로 입력해 주세요.")
		String item,
		@NotNull(message = "금액은 필수입니다.")
		@Positive(message = "금액은 0보다 커야 합니다.")
		Long amount,
		@NotBlank(message = "결제수단은 필수입니다.")
		@Size(max = 100, message = "결제수단은 100자 이하로 입력해 주세요.")
		String paymentMethod,
		@Size(max = 300, message = "메모는 300자 이하로 입력해 주세요.")
		String memo) {
}
