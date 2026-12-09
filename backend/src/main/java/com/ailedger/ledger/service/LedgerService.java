package com.ailedger.ledger.service;

import com.ailedger.common.exception.ResourceNotFoundException;
import com.ailedger.ledger.ai.LedgerParser;
import com.ailedger.ledger.domain.LedgerEntry;
import com.ailedger.ledger.domain.TransactionType;
import com.ailedger.ledger.dto.CreateLedgerEntriesRequest;
import com.ailedger.ledger.dto.LedgerEntryResponse;
import com.ailedger.ledger.dto.MonthlySummaryResponse;
import com.ailedger.ledger.dto.ParseLedgerRequest;
import com.ailedger.ledger.dto.ParseLedgerResponse;
import com.ailedger.ledger.dto.ParsedLedgerEntry;
import com.ailedger.ledger.dto.UpdateLedgerEntryRequest;
import com.ailedger.ledger.repository.LedgerEntryRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LedgerService {

	private static final ZoneId KOREA_ZONE = ZoneId.of("Asia/Seoul");

	private final LedgerEntryRepository ledgerEntryRepository;
	private final LedgerParser ledgerParser;

	public LedgerService(LedgerEntryRepository ledgerEntryRepository, LedgerParser ledgerParser) {
		this.ledgerEntryRepository = ledgerEntryRepository;
		this.ledgerParser = ledgerParser;
	}

	public ParseLedgerResponse parseNaturalLanguage(ParseLedgerRequest request) {
		LocalDate referenceDate = request.referenceDate() != null
				? request.referenceDate()
				: LocalDate.now(KOREA_ZONE);
		List<ParsedLedgerEntry> parsed = ledgerParser.parse(request.message().trim(), referenceDate);
		return new ParseLedgerResponse(request.message().trim(), parsed);
	}

	@Transactional
	public List<LedgerEntryResponse> createEntries(CreateLedgerEntriesRequest request) {
		String rawInput = request.rawInput() != null && !request.rawInput().isBlank()
				? request.rawInput().trim()
				: null;

		List<LedgerEntry> entities = request.entries().stream()
				.map(item -> new LedgerEntry(
						item.transactionDate(),
						item.type(),
						item.category().trim(),
						item.item().trim(),
						item.amount(),
						item.paymentMethod().trim(),
						item.memo() != null && !item.memo().isBlank() ? item.memo().trim() : null,
						rawInput))
				.toList();

		return ledgerEntryRepository.saveAll(entities).stream()
				.map(LedgerEntryResponse::from)
				.toList();
	}

	public List<LedgerEntryResponse> getMonthlyEntries(Integer year, Integer month) {
		YearMonth target = resolveYearMonth(year, month);
		return ledgerEntryRepository
				.findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(
						target.atDay(1), target.atEndOfMonth())
				.stream()
				.map(LedgerEntryResponse::from)
				.toList();
	}

	@Transactional
	public LedgerEntryResponse updateEntry(Long id, UpdateLedgerEntryRequest request) {
		LedgerEntry entry = ledgerEntryRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("거래 내역을 찾을 수 없습니다. id=" + id));

		entry.update(
				request.transactionDate(),
				request.type(),
				request.category(),
				request.item(),
				request.amount(),
				request.paymentMethod(),
				request.memo());

		return LedgerEntryResponse.from(entry);
	}

	@Transactional
	public void deleteEntry(Long id) {
		if (!ledgerEntryRepository.existsById(id)) {
			throw new ResourceNotFoundException("거래 내역을 찾을 수 없습니다. id=" + id);
		}
		ledgerEntryRepository.deleteById(id);
	}

	public MonthlySummaryResponse getMonthlySummary(Integer year, Integer month) {
		YearMonth target = resolveYearMonth(year, month);
		List<LedgerEntry> entries = ledgerEntryRepository
				.findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(
						target.atDay(1), target.atEndOfMonth());

		long totalIncome = entries.stream()
				.filter(e -> e.getType() == TransactionType.INCOME)
				.mapToLong(LedgerEntry::getAmount)
				.sum();

		long totalExpense = entries.stream()
				.filter(e -> e.getType() == TransactionType.EXPENSE)
				.mapToLong(LedgerEntry::getAmount)
				.sum();

		Map<String, List<LedgerEntry>> expensesByCat = entries.stream()
				.filter(e -> e.getType() == TransactionType.EXPENSE)
				.collect(Collectors.groupingBy(LedgerEntry::getCategory));

		List<MonthlySummaryResponse.CategoryBreakdown> breakdown = expensesByCat.entrySet().stream()
				.map(e -> new MonthlySummaryResponse.CategoryBreakdown(
						e.getKey(),
						e.getValue().stream().mapToLong(LedgerEntry::getAmount).sum(),
						e.getValue().size()))
				.sorted(Comparator.comparingLong(MonthlySummaryResponse.CategoryBreakdown::totalAmount).reversed())
				.toList();

		return new MonthlySummaryResponse(
				target.getYear(),
				target.getMonthValue(),
				totalIncome,
				totalExpense,
				totalIncome - totalExpense,
				entries.size(),
				breakdown);
	}

	private YearMonth resolveYearMonth(Integer year, Integer month) {
		YearMonth now = YearMonth.now(KOREA_ZONE);
		int resolvedYear = year != null ? year : now.getYear();
		int resolvedMonth = month != null ? month : now.getMonthValue();
		if (resolvedMonth < 1 || resolvedMonth > 12) {
			throw new IllegalArgumentException("month는 1에서 12 사이여야 합니다.");
		}
		return YearMonth.of(resolvedYear, resolvedMonth);
	}
}
