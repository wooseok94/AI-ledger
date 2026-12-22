package com.ailedger.ledger.repository;

import com.ailedger.ledger.domain.LedgerEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {

	List<LedgerEntry> findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(
			LocalDate startDate, LocalDate endDate);

	List<LedgerEntry> findByAssetIdOrderByTransactionDateDescIdDesc(Long assetId);

	List<LedgerEntry> findByPaymentMethodOrderByTransactionDateDescIdDesc(String paymentMethod);

	@Modifying(clearAutomatically = true)
	@Query("update LedgerEntry e set e.assetId = null where e.assetId = :assetId")
	void clearAssetReference(@Param("assetId") Long assetId);
}
