package com.ailedger.book.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;

@Entity
@Table(name = "ledger_books")
public class LedgerBook {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, length = 80)
	private String name;

	@Column(nullable = false, unique = true, length = 16)
	private String inviteCode;

	@Column(nullable = false)
	private Long ownerId;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	@Column(nullable = false)
	private OffsetDateTime updatedAt;

	protected LedgerBook() {
	}

	public LedgerBook(String name, String inviteCode, Long ownerId) {
		this.name = name.trim();
		this.inviteCode = inviteCode.trim().toUpperCase();
		this.ownerId = ownerId;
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

	public void rename(String name) {
		if (name != null && !name.isBlank()) {
			this.name = name.trim();
		}
	}

	public void updateInviteCode(String inviteCode) {
		this.inviteCode = inviteCode.trim().toUpperCase();
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public String getInviteCode() {
		return inviteCode;
	}

	public Long getOwnerId() {
		return ownerId;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}

	public OffsetDateTime getUpdatedAt() {
		return updatedAt;
	}
}
