package com.ailedger.ledger.repository;

import com.ailedger.ledger.domain.LedgerEntry;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LedgerEntryRepository extends JpaRepository<LedgerEntry, Long> {

	List<LedgerEntry> findByTransactionDateBetweenOrderByTransactionDateDescIdDesc(
			LocalDate startDate, LocalDate endDate);
}
