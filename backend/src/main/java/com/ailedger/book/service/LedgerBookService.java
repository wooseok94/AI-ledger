package com.ailedger.book.service;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.domain.AssetType;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.auth.domain.User;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.auth.security.CurrentUserContext;
import com.ailedger.book.domain.BookRole;
import com.ailedger.book.domain.LedgerBook;
import com.ailedger.book.domain.LedgerBookMember;
import com.ailedger.book.dto.CreateBookRequest;
import com.ailedger.book.dto.JoinBookRequest;
import com.ailedger.book.dto.LedgerBookResponse;
import com.ailedger.book.repository.LedgerBookMemberRepository;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.common.exception.ForbiddenException;
import com.ailedger.common.exception.ResourceNotFoundException;
import java.security.SecureRandom;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class LedgerBookService {

	private static final String INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
	private static final SecureRandom RANDOM = new SecureRandom();

	private final LedgerBookRepository bookRepository;
	private final LedgerBookMemberRepository memberRepository;
	private final UserRepository userRepository;
	private final AssetRepository assetRepository;
	private final CurrentUserContext currentUserContext;

	public LedgerBookService(
			LedgerBookRepository bookRepository,
			LedgerBookMemberRepository memberRepository,
			UserRepository userRepository,
			AssetRepository assetRepository,
			CurrentUserContext currentUserContext) {
		this.bookRepository = bookRepository;
		this.memberRepository = memberRepository;
		this.userRepository = userRepository;
		this.assetRepository = assetRepository;
		this.currentUserContext = currentUserContext;
	}

	public List<LedgerBookResponse> getBooksForUser(User user) {
		List<LedgerBookMember> myMemberships = memberRepository.findByUserIdOrderByJoinedAtAsc(user.getId());
		if (myMemberships.isEmpty()) {
			return List.of();
		}

		List<Long> bookIds = myMemberships.stream().map(LedgerBookMember::getBookId).toList();
		Map<Long, LedgerBook> bookMap = bookRepository.findAllById(bookIds).stream()
				.collect(Collectors.toMap(LedgerBook::getId, b -> b));

		// Batch-load all members & users for all books in 2 queries instead of 2N
		List<LedgerBookMember> allBookMembers = memberRepository.findByBookIdInOrderByJoinedAtAsc(bookIds);
		Map<Long, List<LedgerBookMember>> membersByBookId = allBookMembers.stream()
				.collect(Collectors.groupingBy(LedgerBookMember::getBookId));
		Set<Long> allUserIds = allBookMembers.stream()
				.map(LedgerBookMember::getUserId)
				.collect(Collectors.toSet());
		Map<Long, User> userMap = userRepository.findAllById(allUserIds).stream()
				.collect(Collectors.toMap(User::getId, u -> u));

		return myMemberships.stream()
				.map(membership -> {
					LedgerBook book = bookMap.get(membership.getBookId());
					if (book == null) {
						return null;
					}
					List<LedgerBookMember> members = membersByBookId.getOrDefault(book.getId(), List.of());
					return buildBookResponse(
							book,
							membership.getRole(),
							book.getId().equals(user.getActiveBookId()),
							members,
							userMap);
				})
				.filter(r -> r != null)
				.toList();
	}

	public List<LedgerBookResponse> getMyBooks() {
		User user = currentUserContext.requireUserEntity();
		return getBooksForUser(user);
	}

	@Transactional
	public LedgerBook createBookForUser(User user, String name, boolean seedDefaultCash) {
		LedgerBook book = bookRepository.save(new LedgerBook(name, generateUniqueInviteCode(), user.getId()));
		memberRepository.save(new LedgerBookMember(book.getId(), user.getId(), BookRole.OWNER));
		user.setActiveBookId(book.getId());

		if (seedDefaultCash) {
			assetRepository.save(new Asset(book.getId(), AssetType.CASH, "현금", 0L, true, "기본 현금 지갑"));
		}
		return book;
	}

	@Transactional
	public LedgerBookResponse createBook(CreateBookRequest request) {
		User user = currentUserContext.requireUserEntity();
		LedgerBook book = createBookForUser(user, request.name(), true);
		return toSingleResponse(book, BookRole.OWNER, true);
	}

	@Transactional
	public LedgerBook joinBookForUser(User user, String rawInviteCode) {
		String normalized = rawInviteCode.trim().toUpperCase();
		LedgerBook book = bookRepository.findByInviteCodeIgnoreCase(normalized)
				.orElseThrow(() -> new ResourceNotFoundException("유효하지 않은 초대 코드입니다."));

		if (!memberRepository.existsByBookIdAndUserId(book.getId(), user.getId())) {
			memberRepository.save(new LedgerBookMember(book.getId(), user.getId(), BookRole.MEMBER));
		}
		user.setActiveBookId(book.getId());
		return book;
	}

	@Transactional
	public LedgerBookResponse joinBook(JoinBookRequest request) {
		User user = currentUserContext.requireUserEntity();
		LedgerBook book = joinBookForUser(user, request.inviteCode());
		BookRole role = memberRepository.findByBookIdAndUserId(book.getId(), user.getId())
				.map(LedgerBookMember::getRole)
				.orElse(BookRole.MEMBER);
		return toSingleResponse(book, role, true);
	}

	@Transactional
	public List<LedgerBookResponse> activateBook(Long bookId) {
		User user = currentUserContext.requireUserEntity();
		if (!memberRepository.existsByBookIdAndUserId(bookId, user.getId())) {
			throw new ForbiddenException("해당 가계부에 접근 권한이 없습니다.");
		}
		user.setActiveBookId(bookId);
		return getBooksForUser(user);
	}

	@Transactional
	public LedgerBookResponse renameBook(Long bookId, CreateBookRequest request) {
		User user = currentUserContext.requireUserEntity();
		LedgerBookMember membership = memberRepository.findByBookIdAndUserId(bookId, user.getId())
				.orElseThrow(() -> new ForbiddenException("해당 가계부에 접근 권한이 없습니다."));
		if (membership.getRole() != BookRole.OWNER) {
			throw new ForbiddenException("가계부 방장(OWNER)만 이름을 변경할 수 있습니다.");
		}
		LedgerBook book = bookRepository.findById(bookId)
				.orElseThrow(() -> new ResourceNotFoundException("가계부를 찾을 수 없습니다."));
		book.rename(request.name());
		return toSingleResponse(book, membership.getRole(), book.getId().equals(user.getActiveBookId()));
	}

	@Transactional
	public LedgerBookResponse regenerateInviteCode(Long bookId) {
		User user = currentUserContext.requireUserEntity();
		LedgerBookMember membership = memberRepository.findByBookIdAndUserId(bookId, user.getId())
				.orElseThrow(() -> new ForbiddenException("해당 가계부에 접근 권한이 없습니다."));
		if (membership.getRole() != BookRole.OWNER) {
			throw new ForbiddenException("가계부 방장(OWNER)만 초대 코드를 재발급할 수 있습니다.");
		}
		LedgerBook book = bookRepository.findById(bookId)
				.orElseThrow(() -> new ResourceNotFoundException("가계부를 찾을 수 없습니다."));
		book.updateInviteCode(generateUniqueInviteCode());
		return toSingleResponse(book, membership.getRole(), book.getId().equals(user.getActiveBookId()));
	}

	private LedgerBookResponse toSingleResponse(LedgerBook book, BookRole myRole, boolean active) {
		List<LedgerBookMember> members = memberRepository.findByBookIdOrderByJoinedAtAsc(book.getId());
		List<Long> userIds = members.stream().map(LedgerBookMember::getUserId).toList();
		Map<Long, User> userMap = userRepository.findAllById(userIds).stream()
				.collect(Collectors.toMap(User::getId, u -> u));
		return buildBookResponse(book, myRole, active, members, userMap);
	}

	private LedgerBookResponse buildBookResponse(
			LedgerBook book,
			BookRole myRole,
			boolean active,
			List<LedgerBookMember> members,
			Map<Long, User> userMap) {
		List<LedgerBookResponse.BookMemberResponse> memberDtos = members.stream()
				.map(m -> {
					User u = userMap.get(m.getUserId());
					return new LedgerBookResponse.BookMemberResponse(
							m.getUserId(),
							u != null ? u.getName() : "알 수 없음",
							u != null ? u.getEmail() : "",
							m.getRole(),
							m.getJoinedAt());
				})
				.toList();

		return new LedgerBookResponse(
				book.getId(),
				book.getName(),
				book.getInviteCode(),
				myRole,
				active,
				memberDtos.size(),
				memberDtos,
				book.getCreatedAt());
	}

	public String generateUniqueInviteCode() {
		for (int attempt = 0; attempt < 20; attempt++) {
			StringBuilder sb = new StringBuilder(8);
			for (int i = 0; i < 8; i++) {
				sb.append(INVITE_ALPHABET.charAt(RANDOM.nextInt(INVITE_ALPHABET.length())));
			}
			String candidate = sb.toString();
			if (!bookRepository.existsByInviteCodeIgnoreCase(candidate)) {
				return candidate;
			}
		}
		throw new IllegalStateException("초대 코드 생성에 실패했습니다.");
	}
}
