package com.ailedger.budget.repository;

import com.ailedger.budget.domain.BudgetRolloverLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BudgetRolloverLogRepository extends JpaRepository<BudgetRolloverLog, Long> {

	boolean existsByBookIdAndTargetMonth(Long bookId, String targetMonth);

	void deleteByBookId(Long bookId);
}
