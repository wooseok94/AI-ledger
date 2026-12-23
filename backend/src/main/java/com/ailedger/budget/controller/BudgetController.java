package com.ailedger.budget.controller;

import com.ailedger.budget.dto.BatchUpsertBudgetsRequest;
import com.ailedger.budget.dto.BatchUpsertCategoryBudgetsRequest;
import com.ailedger.budget.dto.BudgetResponse;
import com.ailedger.budget.dto.CategoryBudgetResponse;
import com.ailedger.budget.dto.UpsertBudgetRequest;
import com.ailedger.budget.dto.UpsertCategoryBudgetRequest;
import com.ailedger.budget.service.BudgetService;
import com.ailedger.ledger.domain.StatsPeriod;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/budgets")
public class BudgetController {

	private final BudgetService budgetService;

	public BudgetController(BudgetService budgetService) {
		this.budgetService = budgetService;
	}

	@GetMapping
	public List<BudgetResponse> getAll(@RequestParam(required = false) StatsPeriod period) {
		return budgetService.getAll(period);
	}

	@PutMapping
	public BudgetResponse upsert(@Valid @RequestBody UpsertBudgetRequest request) {
		return budgetService.upsert(request);
	}

	@PutMapping("/batch")
	public List<BudgetResponse> batchUpsert(@Valid @RequestBody BatchUpsertBudgetsRequest request) {
		return budgetService.batchUpsert(request);
	}

	@GetMapping("/categories")
	public List<CategoryBudgetResponse> getCategoryBudgets(
			@RequestParam(required = false) StatsPeriod period,
			@RequestParam(required = false) String periodKey) {
		return budgetService.getCategoryBudgets(period, periodKey);
	}

	@PutMapping("/categories")
	public CategoryBudgetResponse upsertCategoryBudget(
			@Valid @RequestBody UpsertCategoryBudgetRequest request) {
		return budgetService.upsertCategoryBudget(request);
	}

	@PutMapping("/categories/batch")
	public List<CategoryBudgetResponse> batchUpsertCategoryBudgets(
			@Valid @RequestBody BatchUpsertCategoryBudgetsRequest request) {
		return budgetService.batchUpsertCategoryBudgets(request);
	}

	@DeleteMapping("/all")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteAll() {
		budgetService.deleteAllBudgets();
	}
}
