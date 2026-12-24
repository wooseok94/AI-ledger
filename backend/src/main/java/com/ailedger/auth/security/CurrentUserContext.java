package com.ailedger.auth.security;

import com.ailedger.auth.domain.User;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.book.domain.LedgerBookMember;
import com.ailedger.book.repository.LedgerBookMemberRepository;
import com.ailedger.common.exception.ForbiddenException;
import com.ailedger.common.exception.UnauthorizedException;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public class CurrentUserContext {

	private final UserRepository userRepository;
	private final LedgerBookMemberRepository memberRepository;

	public CurrentUserContext(
			UserRepository userRepository,
			LedgerBookMemberRepository memberRepository) {
		this.userRepository = userRepository;
		this.memberRepository = memberRepository;
	}

	public AuthenticatedUser requirePrincipal() {
		Authentication auth = SecurityContextHolder.getContext().getAuthentication();
		if (auth == null || !(auth.getPrincipal() instanceof AuthenticatedUser principal)) {
			throw new UnauthorizedException("로그인이 필요합니다.");
		}
		return principal;
	}

	public User requireUserEntity() {
		AuthenticatedUser principal = requirePrincipal();
		User user = userRepository.findById(principal.userId())
				.orElseThrow(() -> new UnauthorizedException("유효하지 않은 사용자입니다."));
		if (!user.isApproved()) {
			throw new ForbiddenException("승인되지 않았거나 이용이 제한된 계정입니다.");
		}
		return user;
	}

	public User requireAdminEntity() {
		User user = requireUserEntity();
		if (!user.isAdmin()) {
			throw new ForbiddenException("관리자 권한이 필요합니다.");
		}
		return user;
	}

	public UserBookContext requireUserWithActiveBook() {
		User user = requireUserEntity();
		Long activeBookId = user.getActiveBookId();
		if (activeBookId != null && memberRepository.existsByBookIdAndUserId(activeBookId, user.getId())) {
			return new UserBookContext(user, activeBookId);
		}
		List<LedgerBookMember> memberships = memberRepository.findByUserIdOrderByJoinedAtAsc(user.getId());
		if (memberships.isEmpty()) {
			throw new ForbiddenException("참여 중인 가계부가 없습니다.");
		}
		return new UserBookContext(user, memberships.get(0).getBookId());
	}

	public Long requireActiveBookId() {
		return requireUserWithActiveBook().bookId();
	}

	public record UserBookContext(User user, Long bookId) {
	}
}
