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

	/** Day of month (1-31) when credit card bill is due; null for CHECK cards. */
	@Column
	private Integer paymentDay;

	/** Billing usage start month offset relative to payment month (-2 = two months ago, -1 = previous month). */
	@Column
	private Integer billingStartMonthOffset;

	/** Billing usage start day (1-31). */
	@Column
	private Integer billingStartDay;

	/** Billing usage end month offset relative to payment month (-1 = previous month, 0 = same month). */
	@Column
	private Integer billingEndMonthOffset;

	/** Billing usage end day (0 = end of month, or 1-31). */
	@Column
	private Integer billingEndDay;

	@Column(length = 200)
	private String memo;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	@Column(nullable = false)
	private OffsetDateTime updatedAt;

	protected Card() {
	}

	public Card(
			CardType type,
			String name,
			Long linkedAssetId,
			Integer paymentDay,
			Integer billingStartMonthOffset,
			Integer billingStartDay,
			Integer billingEndMonthOffset,
			Integer billingEndDay,
			String memo) {
		this.type = type;
		this.name = name;
		this.linkedAssetId = linkedAssetId;
		if (type == CardType.CREDIT) {
			this.paymentDay = paymentDay != null ? paymentDay : 14;
			this.billingStartMonthOffset = billingStartMonthOffset != null ? billingStartMonthOffset : -1;
			this.billingStartDay = billingStartDay != null ? billingStartDay : 1;
			this.billingEndMonthOffset = billingEndMonthOffset != null ? billingEndMonthOffset : -1;
			this.billingEndDay = billingEndDay != null ? billingEndDay : 0;
		}
		this.memo = memo;
	}

	public Card(CardType type, String name, Long linkedAssetId, String memo) {
		this(type, name, linkedAssetId, null, null, null, null, null, memo);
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
			CardType type,
			String name,
			Long linkedAssetId,
			Integer paymentDay,
			Integer billingStartMonthOffset,
			Integer billingStartDay,
			Integer billingEndMonthOffset,
			Integer billingEndDay,
			String memo) {
		if (type != null) {
			this.type = type;
		}
		if (name != null && !name.isBlank()) {
			this.name = name.trim();
		}
		if (linkedAssetId != null) {
			this.linkedAssetId = linkedAssetId;
		}
		if (this.type == CardType.CREDIT) {
			if (paymentDay != null) {
				this.paymentDay = paymentDay;
			} else if (this.paymentDay == null) {
				this.paymentDay = 14;
			}
			if (billingStartMonthOffset != null) {
				this.billingStartMonthOffset = billingStartMonthOffset;
			} else if (this.billingStartMonthOffset == null) {
				this.billingStartMonthOffset = -1;
			}
			if (billingStartDay != null) {
				this.billingStartDay = billingStartDay;
			} else if (this.billingStartDay == null) {
				this.billingStartDay = 1;
			}
			if (billingEndMonthOffset != null) {
				this.billingEndMonthOffset = billingEndMonthOffset;
			} else if (this.billingEndMonthOffset == null) {
				this.billingEndMonthOffset = -1;
			}
			if (billingEndDay != null) {
				this.billingEndDay = billingEndDay;
			} else if (this.billingEndDay == null) {
				this.billingEndDay = 0;
			}
		} else {
			this.paymentDay = null;
			this.billingStartMonthOffset = null;
			this.billingStartDay = null;
			this.billingEndMonthOffset = null;
			this.billingEndDay = null;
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

	public Integer getPaymentDay() {
		return paymentDay;
	}

	public Integer getBillingStartMonthOffset() {
		return billingStartMonthOffset;
	}

	public Integer getBillingStartDay() {
		return billingStartDay;
	}

	public Integer getBillingEndMonthOffset() {
		return billingEndMonthOffset;
	}

	public Integer getBillingEndDay() {
		return billingEndDay;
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
