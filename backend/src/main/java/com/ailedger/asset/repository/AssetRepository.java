package com.ailedger.asset.repository;

import com.ailedger.asset.domain.Asset;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssetRepository extends JpaRepository<Asset, Long> {

	List<Asset> findByBookIdOrderByBalanceDescIdAsc(Long bookId);

	Optional<Asset> findByIdAndBookId(Long id, Long bookId);
}
