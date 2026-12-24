package com.ailedger.asset.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(
		name = "assets",
		indexes = @Index(name = "idx_assets_book_id", columnList = "book_id"))
public class Asset {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "book_id", nullable = false)
	private Long bookId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 20)
	private AssetType type;

	@Column(nullable = false, length = 80)
	private String name;

	@Column(nullable = false)
	private Long balance;

	@Column(nullable = false)
	private boolean includedInTotal = true;

	@Column(length = 200)
	private String memo;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	@Column(nullable = false)
	private OffsetDateTime updatedAt;

	protected Asset() {
	}

	public Asset(Long bookId, AssetType type, String name, Long balance, boolean includedInTotal, String memo) {
		this.bookId = bookId;
		this.type = type;
		this.name = name;
		this.balance = balance;
		this.includedInTotal = includedInTotal;
		this.memo = memo;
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

	public void update(AssetType type, String name, Long balance, Boolean includedInTotal, String memo) {
		if (type != null) {
			this.type = type;
		}
		if (name != null && !name.isBlank()) {
			this.name = name.trim();
		}
		if (balance != null) {
			this.balance = balance;
		}
		if (includedInTotal != null) {
			this.includedInTotal = includedInTotal;
		}
		if (memo != null) {
			this.memo = memo.trim().isEmpty() ? null : memo.trim();
		}
	}

	public void applyDelta(long delta) {
		this.balance = this.balance + delta;
	}

	public String linkedPaymentMethod() {
		return switch (this.type) {
			case DEPOSIT -> "계좌이체 - " + this.name;
			case PAY -> "페이결제(이체) - " + this.name;
			case CASH -> "현금";
			default -> null;
		};
	}

	public Long getId() {
		return id;
	}

	public Long getBookId() {
		return bookId;
	}

	public AssetType getType() {
		return type;
	}

	public String getName() {
		return name;
	}

	public Long getBalance() {
		return balance;
	}

	public boolean isIncludedInTotal() {
		return includedInTotal;
	}

	public String getMemo() {
		return memo;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}

	public OffsetDateTime getUpdatedAt() {
		return updatedAt;
	}
}
