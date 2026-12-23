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
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BudgetService {

	private static final ZoneId KOREA_ZONE = ZoneId.of("Asia/Seoul");

	private final BudgetRepository budgetRepository;
	private final CategoryBudgetRepository categoryBudgetRepository;
	private final BudgetRolloverLogRepository rolloverLogRepository;
	private final LedgerBookRepository bookRepository;
	private final CurrentUserContext currentUserContext;

	public BudgetService(
			BudgetRepository budgetRepository,
			CategoryBudgetRepository categoryBudgetRepository,
			BudgetRolloverLogRepository rolloverLogRepository,
			LedgerBookRepository bookRepository,
			CurrentUserContext currentUserContext) {
		this.budgetRepository = budgetRepository;
		this.categoryBudgetRepository = categoryBudgetRepository;
		this.rolloverLogRepository = rolloverLogRepository;
		this.bookRepository = bookRepository;
		this.currentUserContext = currentUserContext;
	}

	@Scheduled(cron = "0 0 0 1 * *", zone = "Asia/Seoul")
	@Transactional
	public void scheduledMonthlyRollover() {
		YearMonth currentYm = YearMonth.now(KOREA_ZONE);
		bookRepository.findAll().forEach(book -> ensureMonthRolledOver(book.getId(), currentYm));
	}

	@Transactional
	public void ensureMonthRolledOver(Long bookId, YearMonth targetMonth) {
		String targetKey = targetMonth.toString();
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
			rolloverLogRepository.save(new BudgetRolloverLog(bookId, targetKey, prevKey));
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

		prevBudget.ifPresent(b -> budgetRepository.save(
				new Budget(bookId, StatsPeriod.MONTHLY, targetKey, b.getAmount())));

		if (!prevCategories.isEmpty()) {
			List<CategoryBudget> copied = prevCategories.stream()
					.map(c -> new CategoryBudget(
							bookId, StatsPeriod.MONTHLY, targetKey, c.getCategory(), c.getAmount()))
					.toList();
			categoryBudgetRepository.saveAll(copied);
		}

		rolloverLogRepository.save(new BudgetRolloverLog(bookId, targetKey, prevKey));
	}

	@Transactional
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
		String key = request.periodKey().trim();
		if (request.period() == StatsPeriod.MONTHLY
				&& !rolloverLogRepository.existsByBookIdAndTargetMonth(bookId, key)) {
			try {
				YearMonth ym = YearMonth.parse(key);
				rolloverLogRepository.save(new BudgetRolloverLog(bookId, key, ym.minusMonths(1).toString()));
			} catch (Exception ignored) {
				// non-YearMonth key
			}
		}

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

	@Transactional
	public List<BudgetResponse> batchUpsert(BatchUpsertBudgetsRequest request) {
		return request.budgets().stream()
				.map(this::upsert)
				.toList();
	}

	@Transactional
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
		String key = request.periodKey().trim();
		String category = request.category().trim();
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

	@Transactional
	public List<CategoryBudgetResponse> batchUpsertCategoryBudgets(
			BatchUpsertCategoryBudgetsRequest request) {
		return request.budgets().stream()
				.map(this::upsertCategoryBudget)
				.toList();
	}

	@Transactional
	public void deleteAllBudgets() {
		Long bookId = currentUserContext.requireActiveBookId();
		categoryBudgetRepository.deleteByBookId(bookId);
		budgetRepository.deleteByBookId(bookId);
		rolloverLogRepository.deleteByBookId(bookId);
	}
}
