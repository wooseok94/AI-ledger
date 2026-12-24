package com.ailedger.auth.domain;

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
		name = "refresh_tokens",
		indexes = {
				@Index(name = "idx_refresh_tokens_user_id", columnList = "user_id"),
				@Index(name = "idx_refresh_tokens_expires_at", columnList = "expiresAt")
		})
public class RefreshToken {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 128)
	private String token;

	@Column(name = "user_id", nullable = false)
	private Long userId;

	@Column(nullable = false)
	private OffsetDateTime expiresAt;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	protected RefreshToken() {
	}

	public RefreshToken(String token, Long userId, OffsetDateTime expiresAt) {
		this.token = token;
		this.userId = userId;
		this.expiresAt = expiresAt;
	}

	@PrePersist
	void onCreate() {
		this.createdAt = OffsetDateTime.now();
	}

	public boolean isExpired() {
		return expiresAt.isBefore(OffsetDateTime.now());
	}

	public Long getId() {
		return id;
	}

	public String getToken() {
		return token;
	}

	public Long getUserId() {
		return userId;
	}

	public OffsetDateTime getExpiresAt() {
		return expiresAt;
	}
}
