package com.ailedger.card.domain;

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
import java.time.OffsetDateTime;

@Entity
@Table(name = "cards")
public class Card {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private CardType type;

	@Column(nullable = false, length = 80)
	private String name;

	@Column
	private Long linkedAssetId;

	@Column(length = 200)
	private String memo;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	@Column(nullable = false)
	private OffsetDateTime updatedAt;

	protected Card() {
	}

	public Card(CardType type, String name, String memo) {
		this(type, name, null, memo);
	}

	public Card(CardType type, String name, Long linkedAssetId, String memo) {
		this.type = type;
		this.name = name;
		this.linkedAssetId = linkedAssetId;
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

	public void update(CardType type, String name, Long linkedAssetId, boolean clearLinkedAsset, String memo) {
		if (type != null) {
			this.type = type;
		}
		if (name != null && !name.isBlank()) {
			this.name = name.trim();
		}
		if (clearLinkedAsset) {
			this.linkedAssetId = null;
		} else if (linkedAssetId != null) {
			this.linkedAssetId = linkedAssetId;
		}
		if (memo != null) {
			this.memo = memo.trim().isEmpty() ? null : memo.trim();
		}
	}

	public String linkedPaymentMethod() {
		return switch (this.type) {
			case CREDIT -> "신용카드 - " + this.name;
			case CHECK -> "체크카드 - " + this.name;
		};
	}

	public Long getId() {
		return id;
	}

	public CardType getType() {
		return type;
	}

	public String getName() {
		return name;
	}

	public Long getLinkedAssetId() {
		return linkedAssetId;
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
