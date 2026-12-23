package com.ailedger.book.repository;

import com.ailedger.book.domain.LedgerBook;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LedgerBookRepository extends JpaRepository<LedgerBook, Long> {

	Optional<LedgerBook> findByInviteCodeIgnoreCase(String inviteCode);

	boolean existsByInviteCodeIgnoreCase(String inviteCode);
}
