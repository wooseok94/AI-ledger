package com.ailedger.ledger.service;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.auth.domain.User;
import com.ailedger.auth.security.CurrentUserContext;
import com.ailedger.card.domain.Card;
import com.ailedger.card.domain.CardType;
import com.ailedger.card.repository.CardRepository;
import com.ailedger.common.exception.ResourceNotFoundException;
import com.ailedger.ledger.ai.LedgerParser;
import com.ailedger.ledger.domain.LedgerEntry;
import com.ailedger.ledger.domain.StatsPeriod;
import com.ailedger.ledger.domain.TransactionType;
import com.ailedger.ledger.dto.CreateLedgerEntriesRequest;
import com.ailedger.ledger.dto.LedgerEntryResponse;
import com.ailedger.ledger.dto.MonthlySummaryResponse;
import com.ailedger.ledger.dto.ParseLedgerRequest;
import com.ailedger.ledger.dto.ParseLedgerResponse;
import com.ailedger.ledger.dto.ParsedLedgerEntry;
import com.ailedger.ledger.dto.UpdateLedgerEntryRequest;
import com.ailedger.ledger.repository.LedgerEntryRepository;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LedgerService {

	private static final ZoneId KOREA_ZONE = ZoneId.of("Asia/Seoul");

	private final LedgerEntryRepository ledgerEntryRepository;
	private final AssetRepository assetRepository;
	private final CardRepository cardRepository;
	private final LedgerParser ledgerParser;
	private final CurrentUserContext currentUserContext;

	public LedgerService(
			LedgerEntryRepository ledgerEntryRepository,
			AssetRepository assetRepository,
			CardRepository cardRepository,
			LedgerParser ledgerParser,
			CurrentUserContext currentUserContext) {
		this.ledgerEntryRepository = ledgerEntryRepository;
		this.assetRepository = assetRepository;
		this.cardRepository = cardRepository;
		this.ledgerParser = ledgerParser;
		this.currentUserContext = currentUserContext;
	}

	/**
	 * Runs outside any DB transaction so external Gemini HTTP calls never hold a HikariCP connection,
	 * while still verifying the user is currently APPROVED in the database before invoking Gemini.
	 */
	@Transactional(propagation = Propagation.NOT_SUPPORTED)
	public ParseLedgerResponse parseNaturalLanguage(ParseLedgerRequest request) {
		currentUserContext.requireUserEntity();

		LocalDate referenceDate = request.referenceDate() != null
				? request.referenceDate()
				: LocalDate.now(KOREA_ZONE);
		LedgerParser.ParseContext context = new LedgerParser.ParseContext(
				request.expenseCategories() != null ? request.expenseCategories() : List.of(),
				request.incomeCategories() != null ? request.incomeCategories() : List.of(),
				request.paymentMethods() != null ? request.paymentMethods() : List.of(),
				request.defaultPaymentMethod());
		List<ParsedLedgerEntry> parsed = ledgerParser.parse(request.message().trim(), referenceDate, context);
		return new ParseLedgerResponse(request.message().trim(), parsed);
	}

	@Transactional
	public List<LedgerEntryResponse> createEntries(CreateLedgerEntriesRequest request) {
		CurrentUserContext.UserBookContext ctx = currentUserContext.requireUserWithActiveBook();
		User actor = ctx.user();
		Long bookId = ctx.bookId();

		String rawInput = request.rawInput() != null && !request.rawInput().isBlank()
				? request.rawInput().trim()
				: null;
		List<Asset> allAssets = assetRepository.findByBookIdOrderByBalanceDescIdAsc(bookId);
		List<Card> allCards = cardRepository.findByBookIdOrderByTypeAscIdAsc(bookId);
		Map<Long, Asset> lockedAssets = new HashMap<>();

		List<LedgerEntry> entities = new ArrayList<>(request.entries().size());
		for (ParsedLedgerEntry item : request.entries()) {
			String paymentMethod = item.paymentMethod().trim();
			Long matchedAssetId = resolveAssetId(paymentMethod, allAssets, allCards);
			Long matchedCardId = resolveCardId(paymentMethod, allCards);

			applyAssetBalanceEffectLocked(
					bookId, item.type(), paymentMethod, matchedAssetId, item.amount(), false, lockedAssets);

			LedgerEntry entity = new LedgerEntry(
					bookId,
					actor.getId(),
					actor.getName(),
					item.transactionDate(),
					item.type(),
					item.category().trim(),
					item.item().trim(),
					item.amount(),
					paymentMethod,
					matchedAssetId,
					item.memo() != null && !item.memo().isBlank() ? item.memo().trim() : null,
					rawInput);
			entity.setCardId(matchedCardId);
			entities.add(entity);
		}

		return ledgerEntryRepository.saveAll(entities).stream()
				.map(LedgerEntryResponse::from)
				.toList();
	}

	public List<LedgerEntryResponse> getEntries(StatsPeriod period, LocalDate date, Integer year, Integer month) {
		Long bookId = currentUserContext.requireActiveBookId();
		DateRange range = resolveRange(period, date, year, month);
		return ledgerEntryRepository
				.findByBookIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(
						bookId, range.start(), range.end())
				.stream()
				.map(LedgerEntryResponse::from)
				.toList();
	}

	@Transactional
	public LedgerEntryResponse updateEntry(Long id, UpdateLedgerEntryRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		LedgerEntry entry = ledgerEntryRepository.findByIdAndBookId(id, bookId)
				.orElseThrow(() -> new ResourceNotFoundException("거래 내역을 찾을 수 없습니다. id=" + id));

		Map<Long, Asset> lockedAssets = new HashMap<>();
		applyAssetBalanceEffectLocked(
				bookId,
				entry.getType(),
				entry.getPaymentMethod(),
				entry.getAssetId(),
				entry.getAmount(),
				true,
				lockedAssets);

		boolean paymentUpdated = request.paymentMethod() != null && !request.paymentMethod().isBlank();
		Long matchedAssetId = null;
		if (paymentUpdated) {
			List<Asset> allAssets = assetRepository.findByBookIdOrderByBalanceDescIdAsc(bookId);
			List<Card> allCards = cardRepository.findByBookIdOrderByTypeAscIdAsc(bookId);
			String nextPayment = request.paymentMethod().trim();
			matchedAssetId = resolveAssetId(nextPayment, allAssets, allCards);
			entry.setCardId(resolveCardId(nextPayment, allCards));
		}

		entry.update(
				request.transactionDate(),
				request.type(),
				request.category(),
				request.item(),
				request.amount(),
				request.paymentMethod(),
				matchedAssetId,
				paymentUpdated,
				request.memo());

		applyAssetBalanceEffectLocked(
				bookId,
				entry.getType(),
				entry.getPaymentMethod(),
				entry.getAssetId(),
				entry.getAmount(),
				false,
				lockedAssets);

		return LedgerEntryResponse.from(entry);
	}

	@Transactional
	public void deleteEntry(Long id) {
		Long bookId = currentUserContext.requireActiveBookId();
		LedgerEntry entry = ledgerEntryRepository.findByIdAndBookId(id, bookId)
				.orElseThrow(() -> new ResourceNotFoundException("거래 내역을 찾을 수 없습니다. id=" + id));
		if (entry.getAssetId() != null) {
			Map<Long, Asset> lockedAssets = new HashMap<>();
			applyAssetBalanceEffectLocked(
					bookId,
					entry.getType(),
					entry.getPaymentMethod(),
					entry.getAssetId(),
					entry.getAmount(),
					true,
					lockedAssets);
		}
		ledgerEntryRepository.delete(entry);
	}

	public MonthlySummaryResponse getSummary(StatsPeriod period, LocalDate date, Integer year, Integer month) {
		Long bookId = currentUserContext.requireActiveBookId();
		DateRange range = resolveRange(period, date, year, month);
		List<LedgerEntry> entries = ledgerEntryRepository
				.findByBookIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(
						bookId, range.start(), range.end());

		long totalIncome = entries.stream()
				.filter(e -> e.getType() == TransactionType.INCOME)
				.mapToLong(LedgerEntry::getAmount)
				.sum();

		long totalExpense = entries.stream()
				.filter(e -> e.getType() == TransactionType.EXPENSE)
				.mapToLong(LedgerEntry::getAmount)
				.sum();

		long creditCardExpense = entries.stream()
				.filter(e -> e.getType() == TransactionType.EXPENSE)
				.filter(e -> isCreditCardPayment(e.getPaymentMethod()))
				.mapToLong(LedgerEntry::getAmount)
				.sum();

		long regularExpense = totalExpense - creditCardExpense;

		Map<String, List<LedgerEntry>> expensesByCat = entries.stream()
				.filter(e -> e.getType() == TransactionType.EXPENSE)
				.collect(Collectors.groupingBy(LedgerEntry::getCategory));

		List<MonthlySummaryResponse.CategoryBreakdown> breakdown = expensesByCat.entrySet().stream()
				.map(entry -> new MonthlySummaryResponse.CategoryBreakdown(
						entry.getKey(),
						entry.getValue().stream().mapToLong(LedgerEntry::getAmount).sum(),
						entry.getValue().size()))
				.sorted(Comparator.comparingLong(MonthlySummaryResponse.CategoryBreakdown::totalAmount).reversed())
				.toList();

		List<MonthlySummaryResponse.MonthlyTrend> monthlyTrend = List.of();
		if (range.period() == StatsPeriod.YEARLY) {
			Map<Integer, List<LedgerEntry>> byMonth = entries.stream()
					.collect(Collectors.groupingBy(e -> e.getTransactionDate().getMonthValue()));
			List<MonthlySummaryResponse.MonthlyTrend> trendList = new ArrayList<>(12);
			for (int m = 1; m <= 12; m++) {
				List<LedgerEntry> monthEntries = byMonth.getOrDefault(m, List.of());
				long mIncome = monthEntries.stream()
						.filter(e -> e.getType() == TransactionType.INCOME)
						.mapToLong(LedgerEntry::getAmount)
						.sum();
				long mExpense = monthEntries.stream()
						.filter(e -> e.getType() == TransactionType.EXPENSE)
						.mapToLong(LedgerEntry::getAmount)
						.sum();
				trendList.add(new MonthlySummaryResponse.MonthlyTrend(m, mIncome, mExpense));
			}
			monthlyTrend = trendList;
		}

		return new MonthlySummaryResponse(
				range.period(),
				range.start(),
				range.end(),
				range.year(),
				range.month(),
				totalIncome,
				totalExpense,
				regularExpense,
				creditCardExpense,
				totalIncome - totalExpense,
				entries.size(),
				breakdown,
				monthlyTrend);
	}

	private boolean isCreditCardPayment(String paymentMethod) {
		if (paymentMethod == null) {
			return false;
		}
		return paymentMethod.trim().startsWith("신용카드");
	}

	private DateRange resolveRange(StatsPeriod period, LocalDate date, Integer year, Integer month) {
		StatsPeriod resolvedPeriod = period != null ? period : StatsPeriod.MONTHLY;
		LocalDate today = LocalDate.now(KOREA_ZONE);

		return switch (resolvedPeriod) {
			case DAILY -> {
				LocalDate targetDate = date != null ? date : today;
				yield new DateRange(
						StatsPeriod.DAILY,
						targetDate,
						targetDate,
						targetDate.getYear(),
						targetDate.getMonthValue());
			}
			case WEEKLY -> {
				LocalDate anchor = date != null ? date : today;
				LocalDate weekStart = anchor.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
				LocalDate weekEnd = weekStart.plusDays(6);
				yield new DateRange(
						StatsPeriod.WEEKLY,
						weekStart,
						weekEnd,
						weekStart.getYear(),
						weekStart.getMonthValue());
			}
			case MONTHLY -> {
				int resolvedYear = year != null ? year : today.getYear();
				int resolvedMonth = month != null ? month : today.getMonthValue();
				if (resolvedMonth < 1 || resolvedMonth > 12) {
					throw new IllegalArgumentException("month는 1에서 12 사이여야 합니다.");
				}
				YearMonth ym = YearMonth.of(resolvedYear, resolvedMonth);
				yield new DateRange(
						StatsPeriod.MONTHLY,
						ym.atDay(1),
						ym.atEndOfMonth(),
						resolvedYear,
						resolvedMonth);
			}
			case YEARLY -> {
				int resolvedYear = year != null ? year : today.getYear();
				yield new DateRange(
						StatsPeriod.YEARLY,
						LocalDate.of(resolvedYear, 1, 1),
						LocalDate.of(resolvedYear, 12, 31),
						resolvedYear,
						null);
			}
		};
	}

	private Long resolveCardId(String paymentMethod, List<Card> cards) {
		if (paymentMethod == null || paymentMethod.isBlank()) {
			return null;
		}
		String trimmed = paymentMethod.trim();
		for (Card card : cards) {
			if (card.linkedPaymentMethod().equals(trimmed)) {
				return card.getId();
			}
		}
		return null;
	}

	private Long resolveAssetId(String paymentMethod, List<Asset> assets, List<Card> cards) {
		if (paymentMethod == null || paymentMethod.isBlank()) {
			return null;
		}
		String trimmed = paymentMethod.trim();

		if (isCreditCardPayment(trimmed)) {
			return null;
		}

		for (Card card : cards) {
			if (card.getType() == CardType.CHECK && card.linkedPaymentMethod().equals(trimmed)) {
				return card.getLinkedAssetId();
			}
		}

		for (Asset asset : assets) {
			String linked = asset.linkedPaymentMethod();
			if (linked != null && linked.equals(trimmed)) {
				return asset.getId();
			}
		}
		for (Asset asset : assets) {
			if (asset.getName().equals(trimmed)) {
				return asset.getId();
			}
		}
		return null;
	}

	private void applyAssetBalanceEffectLocked(
			Long bookId,
			TransactionType type,
			String paymentMethod,
			Long assetId,
			long amount,
			boolean reverse,
			Map<Long, Asset> lockedAssets) {
		if (assetId == null || amount <= 0 || isCreditCardPayment(paymentMethod)) {
			return;
		}
		Asset asset = lockedAssets.computeIfAbsent(assetId,
				id -> assetRepository.findByIdAndBookIdForUpdate(id, bookId).orElse(null));
		if (asset == null) {
			return;
		}
		long delta = (type == TransactionType.INCOME ? amount : -amount);
		if (reverse) {
			delta = -delta;
		}
		asset.applyDelta(delta);
	}

	private record DateRange(
			StatsPeriod period,
			LocalDate start,
			LocalDate end,
			int year,
			Integer month) {
	}
}
