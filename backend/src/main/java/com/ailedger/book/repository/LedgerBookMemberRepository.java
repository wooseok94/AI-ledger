package com.ailedger.book.repository;

import com.ailedger.book.domain.LedgerBookMember;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LedgerBookMemberRepository extends JpaRepository<LedgerBookMember, Long> {

	List<LedgerBookMember> findByUserIdOrderByJoinedAtAsc(Long userId);

	List<LedgerBookMember> findByBookIdOrderByJoinedAtAsc(Long bookId);

	List<LedgerBookMember> findByBookIdInOrderByJoinedAtAsc(Collection<Long> bookIds);

	Optional<LedgerBookMember> findByBookIdAndUserId(Long bookId, Long userId);

	boolean existsByBookIdAndUserId(Long bookId, Long userId);

	long countByBookId(Long bookId);

	void deleteByUserId(Long userId);
}
