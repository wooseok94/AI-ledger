package com.ailedger.asset.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(
		name = "asset_balance_histories",
		indexes = @Index(name = "idx_asset_balance_histories_asset_created", columnList = "asset_id, createdAt"))
public class AssetBalanceHistory {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "asset_id", nullable = false)
	private Long assetId;

	@Column(nullable = false)
	private Long previousBalance;

	@Column(nullable = false)
	private Long newBalance;

	@Column(nullable = false)
	private Long diffAmount;

	@Column(length = 200)
	private String reason;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	protected AssetBalanceHistory() {
	}

	public AssetBalanceHistory(Long assetId, Long previousBalance, Long newBalance, String reason) {
		this.assetId = assetId;
		this.previousBalance = previousBalance;
		this.newBalance = newBalance;
		this.diffAmount = newBalance - previousBalance;
		this.reason = (reason != null && !reason.isBlank()) ? reason.trim() : null;
	}

	@PrePersist
	void onCreate() {
		this.createdAt = OffsetDateTime.now();
	}

	public Long getId() {
		return id;
	}

	public Long getAssetId() {
		return assetId;
	}

	public Long getPreviousBalance() {
		return previousBalance;
	}

	public Long getNewBalance() {
		return newBalance;
	}

	public Long getDiffAmount() {
		return diffAmount;
	}

	public String getReason() {
		return reason;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}
}
