package com.ailedger.budget.service;

import com.ailedger.budget.domain.Budget;
import com.ailedger.budget.dto.BatchUpsertBudgetsRequest;
import com.ailedger.budget.dto.BudgetResponse;
import com.ailedger.budget.dto.UpsertBudgetRequest;
import com.ailedger.budget.repository.BudgetRepository;
import com.ailedger.ledger.domain.StatsPeriod;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class BudgetService {

	private final BudgetRepository budgetRepository;

	public BudgetService(BudgetRepository budgetRepository) {
		this.budgetRepository = budgetRepository;
	}

	public List<BudgetResponse> getAll(StatsPeriod period) {
		List<Budget> items = period != null
				? budgetRepository.findByPeriodOrderByPeriodKeyAsc(period)
				: budgetRepository.findAllByOrderByPeriodAscPeriodKeyAsc();
		return items.stream().map(BudgetResponse::from).toList();
	}

	@Transactional
	public BudgetResponse upsert(UpsertBudgetRequest request) {
		String key = request.periodKey().trim();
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
}
