package com.ailedger.budget.domain;

import com.ailedger.ledger.domain.StatsPeriod;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.OffsetDateTime;

@Entity
@Table(
		name = "budgets",
		uniqueConstraints = @UniqueConstraint(columnNames = { "book_id", "period", "period_key" }))
public class Budget {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "book_id", nullable = false)
	private Long bookId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private StatsPeriod period;

	@Column(name = "period_key", nullable = false, length = 16)
	private String periodKey;

	@Column(nullable = false)
	private Long amount;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	@Column(nullable = false)
	private OffsetDateTime updatedAt;

	protected Budget() {
	}

	public Budget(Long bookId, StatsPeriod period, String periodKey, Long amount) {
		this.bookId = bookId;
		this.period = period;
		this.periodKey = periodKey;
		this.amount = amount;
	}

	@PrePersist
	void onCreate() {
		OffsetDateTime now = OffsetDateTime.now();
		this.createdAt = now;
		this.updatedAt = now;
	}

	@PreUpdate
	void onUpdate() {
		this.updatedAt = OffsetDateTime.now();
	}

	public void updateAmount(Long amount) {
		this.amount = amount;
	}

	public Long getId() {
		return id;
	}

	public Long getBookId() {
		return bookId;
	}

	public StatsPeriod getPeriod() {
		return period;
	}

	public String getPeriodKey() {
		return periodKey;
	}

	public Long getAmount() {
		return amount;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}

	public OffsetDateTime getUpdatedAt() {
		return updatedAt;
	}
}
