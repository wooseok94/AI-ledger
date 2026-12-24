package com.ailedger.auth.domain;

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
@Table(name = "users")
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 120)
	private String email;

	@Column(nullable = false, length = 120)
	private String passwordHash;

	@Column(nullable = false, length = 40)
	private String name;

	@Enumerated(EnumType.STRING)
	@Column(length = 16)
	private UserRole role;

	@Enumerated(EnumType.STRING)
	@Column(length = 16)
	private UserStatus status;

	@Column(length = 16)
	private String pendingInviteCode;

	@Column
	private Long activeBookId;

	@Column(nullable = false, updatable = false)
	private OffsetDateTime createdAt;

	@Column(nullable = false)
	private OffsetDateTime updatedAt;

	protected User() {
	}

	public User(String email, String passwordHash, String name) {
		this(email, passwordHash, name, UserRole.USER, UserStatus.APPROVED, null);
	}

	public User(
			String email,
			String passwordHash,
			String name,
			UserRole role,
			UserStatus status,
			String pendingInviteCode) {
		this.email = email.trim().toLowerCase();
		this.passwordHash = passwordHash;
		this.name = name.trim();
		this.role = role != null ? role : UserRole.USER;
		this.status = status != null ? status : UserStatus.PENDING;
		this.pendingInviteCode = (pendingInviteCode != null && !pendingInviteCode.isBlank())
				? pendingInviteCode.trim().toUpperCase()
				: null;
	}

	@PrePersist
	void onCreate() {
		OffsetDateTime now = OffsetDateTime.now();
		this.createdAt = now;
		this.updatedAt = now;
		if (this.role == null) {
			this.role = UserRole.USER;
		}
		if (this.status == null) {
			this.status = UserStatus.PENDING;
		}
	}

	@PreUpdate
	void onUpdate() {
		this.updatedAt = OffsetDateTime.now();
	}

	public void setActiveBookId(Long activeBookId) {
		this.activeBookId = activeBookId;
	}

	public void updateName(String name) {
		if (name != null && !name.isBlank()) {
			this.name = name.trim();
		}
	}

	public void approve() {
		this.status = UserStatus.APPROVED;
	}

	public void reject() {
		this.status = UserStatus.REJECTED;
	}

	public void promoteToAdmin() {
		this.role = UserRole.ADMIN;
		this.status = UserStatus.APPROVED;
	}

	public void clearPendingInviteCode() {
		this.pendingInviteCode = null;
	}

	public boolean isAdmin() {
		return getRole() == UserRole.ADMIN;
	}

	public boolean isApproved() {
		return getStatus() == UserStatus.APPROVED;
	}

	public Long getId() {
		return id;
	}

	public String getEmail() {
		return email;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	public String getName() {
		return name;
	}

	public UserRole getRole() {
		return role != null ? role : UserRole.USER;
	}

	public UserStatus getStatus() {
		return status != null ? status : UserStatus.APPROVED;
	}

	public String getPendingInviteCode() {
		return pendingInviteCode;
	}

	public Long getActiveBookId() {
		return activeBookId;
	}

	public OffsetDateTime getCreatedAt() {
		return createdAt;
	}

	public OffsetDateTime getUpdatedAt() {
		return updatedAt;
	}
}
