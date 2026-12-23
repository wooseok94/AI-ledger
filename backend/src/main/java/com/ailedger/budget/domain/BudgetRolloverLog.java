package com.ailedger.budget.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.OffsetDateTime;

@Entity
@Table(
		name = "budget_rollover_logs",
		uniqueConstraints = @UniqueConstraint(columnNames = { "book_id", "target_month" }))
public class BudgetRolloverLog {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "book_id", nullable = false)
	private Long bookId;

	@Column(name = "target_month", nullable = false, length = 7)
	private String targetMonth;

	@Column(name = "source_month", nullable = false, length = 7)
	private String sourceMonth;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime executedAt;

	protected BudgetRolloverLog() {
	}

	public BudgetRolloverLog(Long bookId, String targetMonth, String sourceMonth) {
		this.bookId = bookId;
		this.targetMonth = targetMonth;
		this.sourceMonth = sourceMonth;
	}

	@PrePersist
	void onCreate() {
		this.executedAt = OffsetDateTime.now();
	}

	public Long getId() {
		return id;
	}

	public Long getBookId() {
		return bookId;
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
