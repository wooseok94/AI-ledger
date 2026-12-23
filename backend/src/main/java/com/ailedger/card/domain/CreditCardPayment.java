package com.ailedger.card.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Entity
@Table(
		name = "credit_card_payments",
		uniqueConstraints = @UniqueConstraint(columnNames = { "card_id", "billing_month" }))
public class CreditCardPayment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "card_id", nullable = false)
	private Long cardId;

	@Column(name = "billing_month", nullable = false, length = 7)
	private String billingMonth;

	@Column(nullable = false)
	private Long billedAmount;

	@Column(nullable = false)
	private Long paidAmount;

	@Column
	private Long linkedAssetId;

	@Column(nullable = false)
	private LocalDate paymentDate;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime paidAt;

	protected CreditCardPayment() {
	}

	public CreditCardPayment(
			Long cardId,
			String billingMonth,
			Long billedAmount,
			Long paidAmount,
			Long linkedAssetId,
			LocalDate paymentDate) {
		this.cardId = cardId;
		this.billingMonth = billingMonth;
		this.billedAmount = billedAmount;
		this.paidAmount = paidAmount;
		this.linkedAssetId = linkedAssetId;
		this.paymentDate = paymentDate;
	}

	@PrePersist
	void onCreate() {
		this.paidAt = OffsetDateTime.now();
	}

	public Long getId() {
		return id;
	}

	public Long getCardId() {
		return cardId;
	}

	public String getBillingMonth() {
		return billingMonth;
	}

	public Long getBilledAmount() {
		return billedAmount;
	}

	public Long getPaidAmount() {
		return paidAmount;
	}

	public Long getLinkedAssetId() {
		return linkedAssetId;
	}

	public LocalDate getPaymentDate() {
		return paymentDate;
	}

	public OffsetDateTime getPaidAt() {
		return paidAt;
	}
}
