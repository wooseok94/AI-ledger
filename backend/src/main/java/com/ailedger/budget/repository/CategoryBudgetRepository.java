package com.ailedger.budget.repository;

import com.ailedger.budget.domain.CategoryBudget;
import com.ailedger.ledger.domain.StatsPeriod;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryBudgetRepository extends JpaRepository<CategoryBudget, Long> {

	Optional<CategoryBudget> findByBookIdAndPeriodAndPeriodKeyAndCategory(
			Long bookId,
			StatsPeriod period,
			String periodKey,
			String category);

	List<CategoryBudget> findByBookIdAndPeriodAndPeriodKeyOrderByAmountDescCategoryAsc(
			Long bookId,
			StatsPeriod period,
			String periodKey);

	List<CategoryBudget> findByBookIdOrderByPeriodAscPeriodKeyAscCategoryAsc(Long bookId);

	void deleteByBookId(Long bookId);
}
