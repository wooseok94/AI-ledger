package com.ailedger.book.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.OffsetDateTime;

@Entity
@Table(
		name = "ledger_book_members",
		uniqueConstraints = @UniqueConstraint(columnNames = { "book_id", "user_id" }),
		indexes = @Index(name = "idx_ledger_book_members_user_joined", columnList = "user_id, joinedAt"))
public class LedgerBookMember {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "book_id", nullable = false)
	private Long bookId;

	@Column(name = "user_id", nullable = false)
	private Long userId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private BookRole role;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime joinedAt;

	protected LedgerBookMember() {
	}

	public LedgerBookMember(Long bookId, Long userId, BookRole role) {
		this.bookId = bookId;
		this.userId = userId;
		this.role = role;
	}

	@PrePersist
	void onCreate() {
		this.joinedAt = OffsetDateTime.now();
	}

	public Long getId() {
		return id;
	}

	public Long getBookId() {
		return bookId;
	}

	public Long getUserId() {
		return userId;
	}

	public BookRole getRole() {
		return role;
	}

	public OffsetDateTime getJoinedAt() {
		return joinedAt;
	}
}
