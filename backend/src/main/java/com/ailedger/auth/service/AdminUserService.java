package com.ailedger.auth.service;

import com.ailedger.auth.domain.User;
import com.ailedger.auth.domain.UserStatus;
import com.ailedger.auth.dto.AdminUserResponse;
import com.ailedger.auth.repository.RefreshTokenRepository;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.auth.security.CurrentUserContext;
import com.ailedger.book.repository.LedgerBookMemberRepository;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.book.service.LedgerBookService;
import com.ailedger.common.exception.ResourceNotFoundException;
import java.util.Comparator;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminUserService {

	private final UserRepository userRepository;
	private final RefreshTokenRepository refreshTokenRepository;
	private final LedgerBookRepository bookRepository;
	private final LedgerBookMemberRepository memberRepository;
	private final LedgerBookService bookService;
	private final CurrentUserContext currentUserContext;

	public AdminUserService(
			UserRepository userRepository,
			RefreshTokenRepository refreshTokenRepository,
			LedgerBookRepository bookRepository,
			LedgerBookMemberRepository memberRepository,
			LedgerBookService bookService,
			CurrentUserContext currentUserContext) {
		this.userRepository = userRepository;
		this.refreshTokenRepository = refreshTokenRepository;
		this.bookRepository = bookRepository;
		this.memberRepository = memberRepository;
		this.bookService = bookService;
		this.currentUserContext = currentUserContext;
	}

	@Transactional(readOnly = true)
	public List<AdminUserResponse> listUsers() {
		currentUserContext.requireAdminEntity();
		return userRepository.findAll().stream()
				.sorted(Comparator
						.comparingInt((User u) -> statusOrder(u.getStatus()))
						.thenComparing(User::getCreatedAt, Comparator.reverseOrder()))
				.map(AdminUserResponse::from)
				.toList();
	}

	@Transactional
	public AdminUserResponse approveUser(Long targetUserId) {
		currentUserContext.requireAdminEntity();
		User target = userRepository.findById(targetUserId)
				.orElseThrow(() -> new ResourceNotFoundException("회원을 찾을 수 없습니다. (id=" + targetUserId + ")"));

		target.approve();

		if (memberRepository.findByUserIdOrderByJoinedAtAsc(target.getId()).isEmpty()) {
			String pendingCode = target.getPendingInviteCode();
			if (pendingCode != null && bookRepository.existsByInviteCodeIgnoreCase(pendingCode)) {
				bookService.joinBookForUser(target, pendingCode);
			} else {
				bookService.createBookForUser(target, target.getName() + "의 가계부", true);
			}
			target.clearPendingInviteCode();
		}

		return AdminUserResponse.from(target);
	}

	@Transactional
	public AdminUserResponse rejectUser(Long targetUserId) {
		User admin = currentUserContext.requireAdminEntity();
		if (admin.getId().equals(targetUserId)) {
			throw new IllegalArgumentException("본인 관리자 계정은 거절하거나 차단할 수 없습니다.");
		}
		User target = userRepository.findById(targetUserId)
				.orElseThrow(() -> new ResourceNotFoundException("회원을 찾을 수 없습니다. (id=" + targetUserId + ")"));

		target.reject();
		refreshTokenRepository.deleteByUserId(target.getId());
		return AdminUserResponse.from(target);
	}

	@Transactional
	public void deleteUser(Long targetUserId) {
		User admin = currentUserContext.requireAdminEntity();
		if (admin.getId().equals(targetUserId)) {
			throw new IllegalArgumentException("본인 관리자 계정은 삭제할 수 없습니다.");
		}
		User target = userRepository.findById(targetUserId)
				.orElseThrow(() -> new ResourceNotFoundException("회원을 찾을 수 없습니다. (id=" + targetUserId + ")"));

		if (target.isApproved()) {
			throw new IllegalArgumentException("승인된 계정은 먼저 차단(거절) 처리한 뒤 삭제해 주세요.");
		}

		refreshTokenRepository.deleteByUserId(target.getId());
		memberRepository.deleteByUserId(target.getId());
		userRepository.delete(target);
	}

	private int statusOrder(UserStatus status) {
		return switch (status) {
			case PENDING -> 0;
			case APPROVED -> 1;
			case REJECTED -> 2;
		};
	}
}
