package com.ailedger.auth.service;

import com.ailedger.auth.domain.RefreshToken;
import com.ailedger.auth.domain.User;
import com.ailedger.auth.domain.UserRole;
import com.ailedger.auth.domain.UserStatus;
import com.ailedger.auth.dto.AuthResponse;
import com.ailedger.auth.dto.LoginRequest;
import com.ailedger.auth.dto.MeResponse;
import com.ailedger.auth.dto.RefreshTokenRequest;
import com.ailedger.auth.dto.SignupRequest;
import com.ailedger.auth.dto.UserProfileResponse;
import com.ailedger.auth.repository.RefreshTokenRepository;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.auth.security.AdminProperties;
import com.ailedger.auth.security.CurrentUserContext;
import com.ailedger.auth.security.JwtTokenProvider;
import com.ailedger.book.dto.LedgerBookResponse;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.book.service.LedgerBookService;
import com.ailedger.common.exception.ForbiddenException;
import com.ailedger.common.exception.UnauthorizedException;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

	private static final Logger log = LoggerFactory.getLogger(AuthService.class);

	private final UserRepository userRepository;
	private final RefreshTokenRepository refreshTokenRepository;
	private final LedgerBookRepository bookRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtTokenProvider jwtTokenProvider;
	private final LedgerBookService bookService;
	private final CurrentUserContext currentUserContext;
	private final AdminProperties adminProperties;

	public AuthService(
			UserRepository userRepository,
			RefreshTokenRepository refreshTokenRepository,
			LedgerBookRepository bookRepository,
			PasswordEncoder passwordEncoder,
			JwtTokenProvider jwtTokenProvider,
			LedgerBookService bookService,
			CurrentUserContext currentUserContext,
			AdminProperties adminProperties) {
		this.userRepository = userRepository;
		this.refreshTokenRepository = refreshTokenRepository;
		this.bookRepository = bookRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtTokenProvider = jwtTokenProvider;
		this.bookService = bookService;
		this.currentUserContext = currentUserContext;
		this.adminProperties = adminProperties;
	}

	@Transactional
	public AuthResponse signup(SignupRequest request) {
		String normalizedEmail = request.email().trim().toLowerCase();
		Optional<User> existingOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);
		if (existingOpt.isPresent()) {
			User existing = existingOpt.get();
			if (existing.getStatus() == UserStatus.PENDING) {
				throw new IllegalArgumentException(
						"이미 가입 승인 대기 중인 이메일입니다. 관리자 승인 후 로그인해 주세요.");
			}
			if (existing.getStatus() == UserStatus.REJECTED) {
				throw new IllegalArgumentException(
						"가입이 거절되거나 이용이 제한된 이메일입니다. 관리자에게 문의해 주세요.");
			}
			throw new IllegalArgumentException("이미 가입된 이메일입니다. 로그인해 주세요.");
		}

		String trimmedInvite = (request.inviteCode() != null && !request.inviteCode().isBlank())
				? request.inviteCode().trim().toUpperCase()
				: null;
		if (trimmedInvite != null && !bookRepository.existsByInviteCodeIgnoreCase(trimmedInvite)) {
			throw new IllegalArgumentException("유효하지 않은 공유 가계부 초대 코드입니다.");
		}

		boolean autoApproveAdmin = adminProperties.hasConfiguredEmail()
				? adminProperties.isConfiguredAdmin(normalizedEmail)
				: userRepository.count() == 0;

		if (autoApproveAdmin) {
			User adminUser = userRepository.save(new User(
					normalizedEmail,
					passwordEncoder.encode(request.password()),
					request.name().trim(),
					UserRole.ADMIN,
					UserStatus.APPROVED,
					null));

			if (trimmedInvite != null) {
				bookService.joinBookForUser(adminUser, trimmedInvite);
			} else {
				bookService.createBookForUser(adminUser, adminUser.getName() + "의 가계부", true);
			}
			return issueTokensAndResponse(adminUser, "관리자 계정으로 가입되었습니다.");
		}

		User pendingUser = userRepository.save(new User(
				normalizedEmail,
				passwordEncoder.encode(request.password()),
				request.name().trim(),
				UserRole.USER,
				UserStatus.PENDING,
				trimmedInvite));

		return new AuthResponse(
				null,
				null,
				true,
				"가입 신청이 완료되었습니다. 관리자 승인 후 로그인할 수 있습니다.",
				UserProfileResponse.from(pendingUser),
				List.of());
	}

	@Transactional
	public AuthResponse login(LoginRequest request) {
		User user = userRepository.findByEmailIgnoreCase(request.email().trim())
				.orElseThrow(() -> new UnauthorizedException("이메일 또는 비밀번호가 올바르지 않습니다."));

		if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw new UnauthorizedException("이메일 또는 비밀번호가 올바르지 않습니다.");
		}

		if (user.getStatus() == UserStatus.PENDING) {
			throw new ForbiddenException("관리자 승인 대기 중인 계정입니다. 승인 후 다시 로그인해 주세요.");
		}
		if (user.getStatus() == UserStatus.REJECTED) {
			throw new ForbiddenException("가입이 거절되거나 이용이 제한된 계정입니다.");
		}

		return issueTokensAndResponse(user, "로그인되었습니다.");
	}

	@Transactional
	public AuthResponse refresh(RefreshTokenRequest request) {
		String tokenHash = jwtTokenProvider.hashRefreshToken(request.refreshToken());
		RefreshToken stored = refreshTokenRepository.findByTokenForUpdate(tokenHash)
				.orElseThrow(() -> new UnauthorizedException("유효하지 않은 리프레시 토큰입니다. 다시 로그인해 주세요."));

		if (stored.isExpired()) {
			refreshTokenRepository.delete(stored);
			throw new UnauthorizedException("로그인이 만료되었습니다. 다시 로그인해 주세요.");
		}

		User user = userRepository.findById(stored.getUserId())
				.orElseThrow(() -> new UnauthorizedException("사용자를 찾을 수 없습니다."));

		if (!user.isApproved()) {
			refreshTokenRepository.delete(stored);
			throw new ForbiddenException("승인되지 않았거나 이용이 제한된 계정입니다.");
		}

		// Rotate refresh token atomically under pessimistic lock
		refreshTokenRepository.delete(stored);
		return issueTokensAndResponse(user, null);
	}

	@Transactional
	public void logout(RefreshTokenRequest request) {
		if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
			String tokenHash = jwtTokenProvider.hashRefreshToken(request.refreshToken());
			refreshTokenRepository.deleteByToken(tokenHash);
		}
	}

	@Scheduled(cron = "0 30 3 * * *", zone = "Asia/Seoul")
	@Transactional
	public void purgeExpiredRefreshTokens() {
		long purged = refreshTokenRepository.deleteByExpiresAtBefore(OffsetDateTime.now());
		if (purged > 0) {
			log.info("Purged {} expired refresh tokens.", purged);
		}
	}

	@Transactional(readOnly = true)
	public MeResponse me() {
		User user = currentUserContext.requireUserEntity();
		List<LedgerBookResponse> books = bookService.getBooksForUser(user);
		return new MeResponse(UserProfileResponse.from(user), books);
	}

	private AuthResponse issueTokensAndResponse(User user, String message) {
		String accessToken = jwtTokenProvider.createAccessToken(
				user.getId(), user.getEmail(), user.getName());
		String refreshTokenValue = jwtTokenProvider.generateRefreshTokenValue();
		String refreshTokenHash = jwtTokenProvider.hashRefreshToken(refreshTokenValue);
		OffsetDateTime expiresAt = OffsetDateTime.now().plusDays(jwtTokenProvider.refreshExpirationDays());
		refreshTokenRepository.save(new RefreshToken(refreshTokenHash, user.getId(), expiresAt));

		List<LedgerBookResponse> books = bookService.getBooksForUser(user);
		return new AuthResponse(
				accessToken,
				refreshTokenValue,
				false,
				message,
				UserProfileResponse.from(user),
				books);
	}
}
