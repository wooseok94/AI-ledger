package com.ailedger.budget.service;

import com.ailedger.auth.security.CurrentUserContext;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.budget.domain.Budget;
import com.ailedger.budget.domain.BudgetRolloverLog;
import com.ailedger.budget.domain.CategoryBudget;
import com.ailedger.budget.dto.BatchUpsertBudgetsRequest;
import com.ailedger.budget.dto.BatchUpsertCategoryBudgetsRequest;
import com.ailedger.budget.dto.BudgetResponse;
import com.ailedger.budget.dto.CategoryBudgetResponse;
import com.ailedger.budget.dto.UpsertBudgetRequest;
import com.ailedger.budget.dto.UpsertCategoryBudgetRequest;
import com.ailedger.budget.repository.BudgetRepository;
import com.ailedger.budget.repository.BudgetRolloverLogRepository;
import com.ailedger.budget.repository.CategoryBudgetRepository;
import com.ailedger.ledger.domain.StatsPeriod;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class BudgetService {

	private static final Logger log = LoggerFactory.getLogger(BudgetService.class);
	private static final ZoneId KOREA_ZONE = ZoneId.of("Asia/Seoul");

	private final BudgetRepository budgetRepository;
	private final CategoryBudgetRepository categoryBudgetRepository;
	private final BudgetRolloverLogRepository rolloverLogRepository;
	private final LedgerBookRepository bookRepository;
	private final CurrentUserContext currentUserContext;
	private final TransactionTemplate requiresNewTx;

	public BudgetService(
			BudgetRepository budgetRepository,
			CategoryBudgetRepository categoryBudgetRepository,
			BudgetRolloverLogRepository rolloverLogRepository,
			LedgerBookRepository bookRepository,
			CurrentUserContext currentUserContext,
			PlatformTransactionManager transactionManager) {
		this.budgetRepository = budgetRepository;
		this.categoryBudgetRepository = categoryBudgetRepository;
		this.rolloverLogRepository = rolloverLogRepository;
		this.bookRepository = bookRepository;
		this.currentUserContext = currentUserContext;
		this.requiresNewTx = new TransactionTemplate(transactionManager);
		this.requiresNewTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
	}

	@Scheduled(cron = "0 0 0 1 * *", zone = "Asia/Seoul")
	public void scheduledMonthlyRollover() {
		YearMonth currentYm = YearMonth.now(KOREA_ZONE);
		bookRepository.findAll().forEach(book -> {
			try {
				ensureMonthRolledOver(book.getId(), currentYm);
			} catch (Exception ex) {
				log.warn("Scheduled monthly rollover failed for book {}: {}", book.getId(), ex.getMessage());
			}
		});
	}

	/**
	 * Concurrency-safe, idempotent monthly budget rollover.
	 * Claims the unique (book_id, target_month) rollover log inside an isolated REQUIRES_NEW transaction
	 * so parallel GET requests at month boundary never crash with DataIntegrityViolationException.
	 */
	public void ensureMonthRolledOver(Long bookId, YearMonth targetMonth) {
		String targetKey = targetMonth.toString();
		if (rolloverLogRepository.existsByBookIdAndTargetMonth(bookId, targetKey)) {
			return;
		}
		try {
			requiresNewTx.executeWithoutResult(status -> doRollover(bookId, targetMonth, targetKey));
		} catch (DataIntegrityViolationException ex) {
			// Another concurrent request/instance already completed rollover for this (bookId, targetMonth).
			log.debug("Concurrent rollover already handled for book {} month {}", bookId, targetKey);
		}
	}

	private void doRollover(Long bookId, YearMonth targetMonth, String targetKey) {
		if (rolloverLogRepository.existsByBookIdAndTargetMonth(bookId, targetKey)) {
			return;
		}

		boolean hasTargetBudget = budgetRepository
				.findByBookIdAndPeriodAndPeriodKey(bookId, StatsPeriod.MONTHLY, targetKey)
				.isPresent();
		List<CategoryBudget> existingTargetCategories = categoryBudgetRepository
				.findByBookIdAndPeriodAndPeriodKeyOrderByAmountDescCategoryAsc(
						bookId, StatsPeriod.MONTHLY, targetKey);

		String prevKey = targetMonth.minusMonths(1).toString();
		if (hasTargetBudget || !existingTargetCategories.isEmpty()) {
			rolloverLogRepository.saveAndFlush(new BudgetRolloverLog(bookId, targetKey, prevKey));
			return;
		}

		Optional<Budget> prevBudget = budgetRepository
				.findByBookIdAndPeriodAndPeriodKey(bookId, StatsPeriod.MONTHLY, prevKey);
		List<CategoryBudget> prevCategories = categoryBudgetRepository
				.findByBookIdAndPeriodAndPeriodKeyOrderByAmountDescCategoryAsc(
						bookId, StatsPeriod.MONTHLY, prevKey);

		if (prevBudget.isEmpty() && prevCategories.isEmpty()) {
			return;
		}

		// Claim the unique rollover log first so concurrent transactions fail fast before duplicating rows
		rolloverLogRepository.saveAndFlush(new BudgetRolloverLog(bookId, targetKey, prevKey));

		prevBudget.ifPresent(b -> budgetRepository.save(
				new Budget(bookId, StatsPeriod.MONTHLY, targetKey, b.getAmount())));

		if (!prevCategories.isEmpty()) {
			List<CategoryBudget> copied = prevCategories.stream()
					.map(c -> new CategoryBudget(
							bookId, StatsPeriod.MONTHLY, targetKey, c.getCategory(), c.getAmount()))
					.toList();
			categoryBudgetRepository.saveAll(copied);
		}
	}

	public List<BudgetResponse> getAll(StatsPeriod period) {
		Long bookId = currentUserContext.requireActiveBookId();
		ensureMonthRolledOver(bookId, YearMonth.now(KOREA_ZONE));
		List<Budget> items = period != null
				? budgetRepository.findByBookIdAndPeriodOrderByPeriodKeyAsc(bookId, period)
				: budgetRepository.findByBookIdOrderByPeriodAscPeriodKeyAsc(bookId);
		return items.stream().map(BudgetResponse::from).toList();
	}

	@Transactional
	public BudgetResponse upsert(UpsertBudgetRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		return upsertForBook(bookId, request);
	}

	@Transactional
	public List<BudgetResponse> batchUpsert(BatchUpsertBudgetsRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		return request.budgets().stream()
				.map(item -> upsertForBook(bookId, item))
				.toList();
	}

	private BudgetResponse upsertForBook(Long bookId, UpsertBudgetRequest request) {
		String key = request.periodKey().trim();
		recordManualMonthlyRolloverMarker(bookId, request.period(), key);

		if (request.amount() <= 0) {
			budgetRepository.findByBookIdAndPeriodAndPeriodKey(bookId, request.period(), key)
					.ifPresent(budgetRepository::delete);
			return BudgetResponse.cleared(request.period(), key);
		}

		Budget budget = budgetRepository.findByBookIdAndPeriodAndPeriodKey(bookId, request.period(), key)
				.map(existing -> {
					existing.updateAmount(request.amount());
					return existing;
				})
				.orElseGet(() -> budgetRepository.save(
						new Budget(bookId, request.period(), key, request.amount())));

		return BudgetResponse.from(budget);
	}

	public List<CategoryBudgetResponse> getCategoryBudgets(StatsPeriod period, String periodKey) {
		Long bookId = currentUserContext.requireActiveBookId();
		ensureMonthRolledOver(bookId, YearMonth.now(KOREA_ZONE));
		List<CategoryBudget> list;
		if (period != null && periodKey != null && !periodKey.isBlank()) {
			list = categoryBudgetRepository.findByBookIdAndPeriodAndPeriodKeyOrderByAmountDescCategoryAsc(
					bookId, period, periodKey.trim());
		} else {
			list = categoryBudgetRepository.findByBookIdOrderByPeriodAscPeriodKeyAscCategoryAsc(bookId);
		}
		return list.stream().map(CategoryBudgetResponse::from).toList();
	}

	@Transactional
	public CategoryBudgetResponse upsertCategoryBudget(UpsertCategoryBudgetRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		return upsertCategoryBudgetForBook(bookId, request);
	}

	@Transactional
	public List<CategoryBudgetResponse> batchUpsertCategoryBudgets(
			BatchUpsertCategoryBudgetsRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		return request.budgets().stream()
				.map(item -> upsertCategoryBudgetForBook(bookId, item))
				.toList();
	}

	private CategoryBudgetResponse upsertCategoryBudgetForBook(
			Long bookId, UpsertCategoryBudgetRequest request) {
		String key = request.periodKey().trim();
		String category = request.category().trim();
		recordManualMonthlyRolloverMarker(bookId, request.period(), key);

		if (request.amount() <= 0) {
			categoryBudgetRepository
					.findByBookIdAndPeriodAndPeriodKeyAndCategory(bookId, request.period(), key, category)
					.ifPresent(categoryBudgetRepository::delete);
			return CategoryBudgetResponse.cleared(request.period(), key, category);
		}

		CategoryBudget saved = categoryBudgetRepository
				.findByBookIdAndPeriodAndPeriodKeyAndCategory(bookId, request.period(), key, category)
				.map(existing -> {
					existing.updateAmount(request.amount());
					return existing;
				})
				.orElseGet(() -> categoryBudgetRepository.save(
						new CategoryBudget(bookId, request.period(), key, category, request.amount())));

		return CategoryBudgetResponse.from(saved);
	}

	private void recordManualMonthlyRolloverMarker(Long bookId, StatsPeriod period, String key) {
		if (period == StatsPeriod.MONTHLY
				&& !rolloverLogRepository.existsByBookIdAndTargetMonth(bookId, key)) {
			try {
				YearMonth ym = YearMonth.parse(key);
				rolloverLogRepository.save(new BudgetRolloverLog(bookId, key, ym.minusMonths(1).toString()));
			} catch (Exception ignored) {
				// non-YearMonth key or already recorded
			}
		}
	}

	@Transactional
	public void deleteAllBudgets() {
		Long bookId = currentUserContext.requireActiveBookId();
		categoryBudgetRepository.deleteByBookId(bookId);
		budgetRepository.deleteByBookId(bookId);
		rolloverLogRepository.deleteByBookId(bookId);
	}
}
