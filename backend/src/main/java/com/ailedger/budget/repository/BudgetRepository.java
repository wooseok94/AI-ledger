package com.ailedger.budget.repository;

import com.ailedger.budget.domain.Budget;
import com.ailedger.ledger.domain.StatsPeriod;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

	Optional<Budget> findByBookIdAndPeriodAndPeriodKey(Long bookId, StatsPeriod period, String periodKey);

	List<Budget> findByBookIdOrderByPeriodAscPeriodKeyAsc(Long bookId);

	List<Budget> findByBookIdAndPeriodOrderByPeriodKeyAsc(Long bookId, StatsPeriod period);

	void deleteByBookId(Long bookId);
}
