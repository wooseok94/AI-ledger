package com.ailedger.budget.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "budget_rollover_logs")
public class BudgetRolloverLog {

	@Id
	@Column(name = "target_month", length = 7)
	private String targetMonth;

	@Column(name = "source_month", nullable = false, length = 7)
	private String sourceMonth;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime executedAt;

	protected BudgetRolloverLog() {
	}

	public BudgetRolloverLog(String targetMonth, String sourceMonth) {
		this.targetMonth = targetMonth;
		this.sourceMonth = sourceMonth;
	}

	@PrePersist
	void onCreate() {
		this.executedAt = OffsetDateTime.now();
	}

	public String getTargetMonth() {
		return targetMonth;
	}

	public String getSourceMonth() {
		return sourceMonth;
	}

	public OffsetDateTime getExecutedAt() {
		return executedAt;
	}
}
