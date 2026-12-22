package com.ailedger.budget.repository;

import com.ailedger.budget.domain.Budget;
import com.ailedger.ledger.domain.StatsPeriod;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

	Optional<Budget> findByPeriodAndPeriodKey(StatsPeriod period, String periodKey);

	List<Budget> findAllByOrderByPeriodAscPeriodKeyAsc();

	List<Budget> findByPeriodOrderByPeriodKeyAsc(StatsPeriod period);
}
