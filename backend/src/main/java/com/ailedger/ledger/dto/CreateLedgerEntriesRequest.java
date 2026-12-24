package com.ailedger.ledger.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CreateLedgerEntriesRequest(
		@Size(max = 500, message = "원문 입력은 500자 이하로 입력해 주세요.")
		String rawInput,
		@NotEmpty(message = "저장할 거래 항목이 최소 1개 이상 필요합니다.")
		@Size(max = 100, message = "한 번에 최대 100건까지 저장할 수 있습니다.")
		List<@Valid ParsedLedgerEntry> entries) {
}
