package com.ailedger.ledger.ai;

import com.ailedger.ledger.dto.ParsedLedgerEntry;
import java.time.LocalDate;
import java.util.List;

public interface LedgerParser {

	default List<ParsedLedgerEntry> parse(String message, LocalDate referenceDate) {
		return parse(message, referenceDate, ParseContext.empty());
	}

	List<ParsedLedgerEntry> parse(String message, LocalDate referenceDate, ParseContext context);

	record ParseContext(
			List<String> expenseCategories,
			List<String> incomeCategories,
			List<String> paymentMethods,
			String defaultPaymentMethod) {

		public static ParseContext empty() {
			return new ParseContext(List.of(), List.of(), List.of(), null);
		}
	}
}
