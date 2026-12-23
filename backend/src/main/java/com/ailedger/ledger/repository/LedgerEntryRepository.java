package com.ailedger.ledger.repository;

import com.ailedger.ledger.domain.LedgerEntry;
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

	@Modifying(clearAutomatically = true)
	@Query("update LedgerEntry e set e.assetId = null where e.assetId = :assetId")
	void clearAssetReference(@Param("assetId") Long assetId);
}
