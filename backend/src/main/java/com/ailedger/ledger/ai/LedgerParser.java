package com.ailedger.ledger.ai;

import com.ailedger.ledger.dto.ParsedLedgerEntry;
import java.time.LocalDate;
import java.util.List;

public interface LedgerParser {

	List<ParsedLedgerEntry> parse(String message, LocalDate referenceDate);
}
