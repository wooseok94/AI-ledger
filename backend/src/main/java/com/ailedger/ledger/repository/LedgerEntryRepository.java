package com.ailedger.ledger.repository;

import com.ailedger.ledger.domain.LedgerEntry;
import com.ailedger.ledger.domain.TransactionType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {

	List<LedgerEntry> findByBookIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(
			Long bookId, LocalDate startDate, LocalDate endDate);

	Optional<LedgerEntry> findByIdAndBookId(Long id, Long bookId);

	List<LedgerEntry> findByBookIdAndAssetIdOrderByTransactionDateDescIdDesc(Long bookId, Long assetId);

	List<LedgerEntry> findByBookIdAndPaymentMethodOrderByTransactionDateDescIdDesc(
			Long bookId, String paymentMethod);

	@Query("""
			select coalesce(sum(e.amount), 0)
			from LedgerEntry e
			where e.bookId = :bookId
			  and e.type = :type
			  and e.transactionDate between :startDate and :endDate
			  and (e.cardId = :cardId or e.paymentMethod = :paymentMethod)
			""")
	long sumAmountForCardBilling(
			@Param("bookId") Long bookId,
			@Param("type") TransactionType type,
			@Param("cardId") Long cardId,
			@Param("paymentMethod") String paymentMethod,
			@Param("startDate") LocalDate startDate,
			@Param("endDate") LocalDate endDate);

	@Modifying(clearAutomatically = true)
	@Query("""
			update LedgerEntry e
			set e.paymentMethod = :newPaymentMethod
			where e.bookId = :bookId and e.paymentMethod = :oldPaymentMethod
			""")
	void renamePaymentMethod(
			@Param("bookId") Long bookId,
			@Param("oldPaymentMethod") String oldPaymentMethod,
			@Param("newPaymentMethod") String newPaymentMethod);

	@Modifying(clearAutomatically = true)
	@Query("update LedgerEntry e set e.assetId = null where e.assetId = :assetId")
	void clearAssetReference(@Param("assetId") Long assetId);

	@Modifying(clearAutomatically = true)
	@Query("update LedgerEntry e set e.cardId = null where e.cardId = :cardId")
	void clearCardReference(@Param("cardId") Long cardId);

	void deleteByBookId(Long bookId);
}
