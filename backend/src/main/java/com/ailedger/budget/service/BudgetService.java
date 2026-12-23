package com.ailedger.budget.service;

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

	public BudgetService(
			BudgetRepository budgetRepository,
			CategoryBudgetRepository categoryBudgetRepository,
			BudgetRolloverLogRepository rolloverLogRepository) {
		this.budgetRepository = budgetRepository;
		this.categoryBudgetRepository = categoryBudgetRepository;
		this.rolloverLogRepository = rolloverLogRepository;
	}

	/**
	 * Every 1st day of the month at 00:00 KST, automatically carries over the previous month's
	 * monthly total budget and category budgets into the new month.
	 */
	@Scheduled(cron = "0 0 0 1 * *", zone = "Asia/Seoul")
	@Transactional
	public void scheduledMonthlyRollover() {
		ensureMonthRolledOver(YearMonth.now(KOREA_ZONE));
	}

	@Transactional
	public void ensureMonthRolledOver(YearMonth targetMonth) {
		String targetKey = targetMonth.toString();
		if (rolloverLogRepository.existsById(targetKey)) {
			return;
		}

		boolean hasTargetBudget = budgetRepository
				.findByPeriodAndPeriodKey(StatsPeriod.MONTHLY, targetKey)
				.isPresent();
		List<CategoryBudget> existingTargetCategories = categoryBudgetRepository
				.findByPeriodAndPeriodKeyOrderByAmountDescCategoryAsc(StatsPeriod.MONTHLY, targetKey);

		String prevKey = targetMonth.minusMonths(1).toString();
		if (hasTargetBudget || !existingTargetCategories.isEmpty()) {
			rolloverLogRepository.save(new BudgetRolloverLog(targetKey, prevKey));
			return;
		}

		Optional<Budget> prevBudget = budgetRepository
				.findByPeriodAndPeriodKey(StatsPeriod.MONTHLY, prevKey);
		List<CategoryBudget> prevCategories = categoryBudgetRepository
				.findByPeriodAndPeriodKeyOrderByAmountDescCategoryAsc(StatsPeriod.MONTHLY, prevKey);

		if (prevBudget.isEmpty() && prevCategories.isEmpty()) {
			return;
		}

		prevBudget.ifPresent(b -> budgetRepository.save(
				new Budget(StatsPeriod.MONTHLY, targetKey, b.getAmount())));

		if (!prevCategories.isEmpty()) {
			List<CategoryBudget> copied = prevCategories.stream()
					.map(c -> new CategoryBudget(
							StatsPeriod.MONTHLY, targetKey, c.getCategory(), c.getAmount()))
					.toList();
			categoryBudgetRepository.saveAll(copied);
		}

		rolloverLogRepository.save(new BudgetRolloverLog(targetKey, prevKey));
	}

	@Transactional
	public List<BudgetResponse> getAll(StatsPeriod period) {
		ensureMonthRolledOver(YearMonth.now(KOREA_ZONE));
		List<Budget> items = period != null
				? budgetRepository.findByPeriodOrderByPeriodKeyAsc(period)
				: budgetRepository.findAllByOrderByPeriodAscPeriodKeyAsc();
		return items.stream().map(BudgetResponse::from).toList();
	}

	@Transactional
	public BudgetResponse upsert(UpsertBudgetRequest request) {
		String key = request.periodKey().trim();
		if (request.period() == StatsPeriod.MONTHLY && !rolloverLogRepository.existsById(key)) {
			try {
				YearMonth ym = YearMonth.parse(key);
				rolloverLogRepository.save(new BudgetRolloverLog(key, ym.minusMonths(1).toString()));
			} catch (Exception ignored) {
				// non-YearMonth key
			}
		}

		if (request.amount() <= 0) {
			budgetRepository.findByPeriodAndPeriodKey(request.period(), key)
					.ifPresent(budgetRepository::delete);
			return BudgetResponse.cleared(request.period(), key);
		}

		Budget budget = budgetRepository.findByPeriodAndPeriodKey(request.period(), key)
				.map(existing -> {
					existing.updateAmount(request.amount());
					return existing;
				})
				.orElseGet(() -> budgetRepository.save(new Budget(request.period(), key, request.amount())));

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
		ensureMonthRolledOver(YearMonth.now(KOREA_ZONE));
		List<CategoryBudget> list;
		if (period != null && periodKey != null && !periodKey.isBlank()) {
			list = categoryBudgetRepository.findByPeriodAndPeriodKeyOrderByAmountDescCategoryAsc(
					period, periodKey.trim());
		} else {
			list = categoryBudgetRepository.findAllByOrderByPeriodAscPeriodKeyAscCategoryAsc();
		}
		return list.stream().map(CategoryBudgetResponse::from).toList();
	}

	@Transactional
	public CategoryBudgetResponse upsertCategoryBudget(UpsertCategoryBudgetRequest request) {
		String key = request.periodKey().trim();
		String category = request.category().trim();
		if (request.amount() <= 0) {
			categoryBudgetRepository
					.findByPeriodAndPeriodKeyAndCategory(request.period(), key, category)
					.ifPresent(categoryBudgetRepository::delete);
			return CategoryBudgetResponse.cleared(request.period(), key, category);
		}

		CategoryBudget saved = categoryBudgetRepository
				.findByPeriodAndPeriodKeyAndCategory(request.period(), key, category)
				.map(existing -> {
					existing.updateAmount(request.amount());
					return existing;
				})
				.orElseGet(() -> categoryBudgetRepository.save(
						new CategoryBudget(request.period(), key, category, request.amount())));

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
		categoryBudgetRepository.deleteAll();
		budgetRepository.deleteAll();
		rolloverLogRepository.deleteAll();
	}
}
