package com.ailedger.ledger.domain;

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
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Entity
@Table(
		name = "ledger_entries",
		indexes = {
				@Index(name = "idx_ledger_entries_book_date", columnList = "book_id, transactionDate"),
				@Index(name = "idx_ledger_entries_book_asset", columnList = "book_id, asset_id"),
				@Index(name = "idx_ledger_entries_book_payment", columnList = "book_id, paymentMethod")
		})
public class LedgerEntry {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "book_id", nullable = false)
	private Long bookId;

	@Column(name = "created_by_user_id")
	private Long createdByUserId;

	@Column(name = "created_by_name", length = 40)
	private String createdByName;

	@Column(nullable = false)
	private LocalDate transactionDate;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private TransactionType type;

	@Column(nullable = false, length = 50)
	private String category;

	@Column(nullable = false, length = 120)
	private String item;

	@Column(nullable = false)
	private Long amount;

	@Column(nullable = false, length = 100)
	private String paymentMethod;

	@Column(name = "asset_id")
	private Long assetId;

	@Column(name = "card_id")
	private Long cardId;

	@Column(length = 300)
	private String memo;

	@Column(length = 500)
	private String rawInput;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	@Column(nullable = false)
	private OffsetDateTime updatedAt;

	protected LedgerEntry() {
	}

	public LedgerEntry(
			Long bookId,
			Long createdByUserId,
			String createdByName,
			LocalDate transactionDate,
			TransactionType type,
			String category,
			String item,
			Long amount,
			String paymentMethod,
			Long assetId,
			String memo,
			String rawInput) {
		this.bookId = bookId;
		this.createdByUserId = createdByUserId;
		this.createdByName = createdByName;
		this.transactionDate = transactionDate;
		this.type = type;
		this.category = category;
		this.item = item;
		this.amount = amount;
		this.paymentMethod = paymentMethod;
		this.assetId = assetId;
		this.memo = memo;
		this.rawInput = rawInput;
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

	public void update(
			LocalDate transactionDate,
			TransactionType type,
			String category,
			String item,
			Long amount,
			String paymentMethod,
			Long assetId,
			boolean updateAssetId,
			String memo) {
		if (transactionDate != null) {
			this.transactionDate = transactionDate;
		}
		if (type != null) {
			this.type = type;
		}
		if (category != null && !category.isBlank()) {
			this.category = category.trim();
		}
		if (item != null && !item.isBlank()) {
			this.item = item.trim();
		}
		if (amount != null) {
			this.amount = amount;
		}
		if (paymentMethod != null && !paymentMethod.isBlank()) {
			this.paymentMethod = paymentMethod.trim();
		}
		if (updateAssetId) {
			this.assetId = assetId;
		}
		if (memo != null) {
			this.memo = memo.trim();
		}
	}

	public Long getId() {
		return id;
	}

	public Long getBookId() {
		return bookId;
	}

	public Long getCreatedByUserId() {
		return createdByUserId;
	}

	public String getCreatedByName() {
		return createdByName;
	}

	public LocalDate getTransactionDate() {
		return transactionDate;
	}

	public TransactionType getType() {
		return type;
	}

	public String getCategory() {
		return category;
	}

	public String getItem() {
		return item;
	}

	public Long getAmount() {
		return amount;
	}

	public String getPaymentMethod() {
		return paymentMethod;
	}

	public Long getAssetId() {
		return assetId;
	}

	public Long getCardId() {
		return cardId;
	}

	public void setCardId(Long cardId) {
		this.cardId = cardId;
	}

	public String getMemo() {
		return memo;
	}

	public String getRawInput() {
		return rawInput;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}

	public OffsetDateTime getUpdatedAt() {
		return updatedAt;
	}
}
