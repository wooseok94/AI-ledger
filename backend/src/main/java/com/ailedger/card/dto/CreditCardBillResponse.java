package com.ailedger.card.dto;

import java.time.LocalDate;
import java.time.OffsetDateTime;

public record CreditCardBillResponse(
		Long cardId,
		String cardName,
		Long linkedAssetId,
		String linkedAssetName,
		String billingMonth,
		LocalDate usageStartDate,
		LocalDate usageEndDate,
		LocalDate nominalPaymentDate,
		LocalDate adjustedPaymentDate,
		boolean shiftedToBusinessDay,
		long billedAmount,
		boolean paid,
		Long paidAmount,
		OffsetDateTime paidAt) {
}
