package com.ailedger.asset.repository;

import com.ailedger.asset.domain.Asset;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AssetRepository extends JpaRepository<Asset, Long> {

	List<Asset> findByBookIdOrderByBalanceDescIdAsc(Long bookId);

	Optional<Asset> findByIdAndBookId(Long id, Long bookId);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select a from Asset a where a.id = :id and a.bookId = :bookId")
	Optional<Asset> findByIdAndBookIdForUpdate(@Param("id") Long id, @Param("bookId") Long bookId);

	void deleteByBookId(Long bookId);
}
