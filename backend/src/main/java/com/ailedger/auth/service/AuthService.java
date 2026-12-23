package com.ailedger.auth.service;

import com.ailedger.auth.domain.RefreshToken;
import com.ailedger.auth.domain.User;
import com.ailedger.auth.dto.AuthResponse;
import com.ailedger.auth.dto.LoginRequest;
import com.ailedger.auth.dto.MeResponse;
import com.ailedger.auth.dto.RefreshTokenRequest;
import com.ailedger.auth.dto.SignupRequest;
import com.ailedger.auth.dto.UserProfileResponse;
import com.ailedger.auth.repository.RefreshTokenRepository;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.auth.security.CurrentUserContext;
import com.ailedger.auth.security.JwtTokenProvider;
import com.ailedger.book.dto.LedgerBookResponse;
import com.ailedger.book.service.LedgerBookService;
import com.ailedger.common.exception.UnauthorizedException;
import java.time.OffsetDateTime;
import java.util.List;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

	private final UserRepository userRepository;
	private final RefreshTokenRepository refreshTokenRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtTokenProvider jwtTokenProvider;
	private final LedgerBookService bookService;
	private final CurrentUserContext currentUserContext;

	public AuthService(
			UserRepository userRepository,
			RefreshTokenRepository refreshTokenRepository,
			PasswordEncoder passwordEncoder,
			JwtTokenProvider jwtTokenProvider,
			LedgerBookService bookService,
			CurrentUserContext currentUserContext) {
		this.userRepository = userRepository;
		this.refreshTokenRepository = refreshTokenRepository;
		this.passwordEncoder = passwordEncoder;
		this.jwtTokenProvider = jwtTokenProvider;
		this.bookService = bookService;
		this.currentUserContext = currentUserContext;
	}

	@Transactional
	public AuthResponse signup(SignupRequest request) {
		String normalizedEmail = request.email().trim().toLowerCase();
		if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
			throw new IllegalArgumentException("이미 가입된 이메일입니다.");
		}

		User user = userRepository.save(new User(
				normalizedEmail,
				passwordEncoder.encode(request.password()),
				request.name().trim()));

		if (request.inviteCode() != null && !request.inviteCode().isBlank()) {
			bookService.joinBookForUser(user, request.inviteCode());
		} else {
			bookService.createBookForUser(user, user.getName() + "의 가계부", true);
		}

		return issueTokensAndResponse(user);
	}

	@Transactional
	public AuthResponse login(LoginRequest request) {
		User user = userRepository.findByEmailIgnoreCase(request.email().trim())
				.orElseThrow(() -> new UnauthorizedException("이메일 또는 비밀번호가 올바르지 않습니다."));

		if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
			throw new UnauthorizedException("이메일 또는 비밀번호가 올바르지 않습니다.");
		}

		return issueTokensAndResponse(user);
	}

	@Transactional
	public AuthResponse refresh(RefreshTokenRequest request) {
		RefreshToken stored = refreshTokenRepository.findByToken(request.refreshToken().trim())
				.orElseThrow(() -> new UnauthorizedException("유효하지 않은 리프레시 토큰입니다. 다시 로그인해 주세요."));

		if (stored.isExpired()) {
			refreshTokenRepository.delete(stored);
			throw new UnauthorizedException("로그인이 만료되었습니다. 다시 로그인해 주세요.");
		}

		User user = userRepository.findById(stored.getUserId())
				.orElseThrow(() -> new UnauthorizedException("사용자를 찾을 수 없습니다."));

		// Rotate refresh token on each refresh
		refreshTokenRepository.delete(stored);
		return issueTokensAndResponse(user);
	}

	@Transactional
	public void logout(RefreshTokenRequest request) {
		if (request != null && request.refreshToken() != null && !request.refreshToken().isBlank()) {
			refreshTokenRepository.deleteByToken(request.refreshToken().trim());
		}
	}

	@Transactional(readOnly = true)
	public MeResponse me() {
		User user = currentUserContext.requireUserEntity();
		List<LedgerBookResponse> books = bookService.getBooksForUser(user);
		return new MeResponse(UserProfileResponse.from(user), books);
	}

	private AuthResponse issueTokensAndResponse(User user) {
		String accessToken = jwtTokenProvider.createAccessToken(
				user.getId(), user.getEmail(), user.getName());
		String refreshTokenValue = jwtTokenProvider.generateRefreshTokenValue();
		OffsetDateTime expiresAt = OffsetDateTime.now().plusDays(jwtTokenProvider.refreshExpirationDays());
		refreshTokenRepository.save(new RefreshToken(refreshTokenValue, user.getId(), expiresAt));

		List<LedgerBookResponse> books = bookService.getBooksForUser(user);
		return new AuthResponse(
				accessToken,
				refreshTokenValue,
				UserProfileResponse.from(user),
				books);
	}
}
