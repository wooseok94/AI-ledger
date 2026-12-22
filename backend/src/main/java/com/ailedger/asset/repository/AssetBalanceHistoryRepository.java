package com.ailedger.asset.repository;

import com.ailedger.asset.domain.AssetBalanceHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AssetBalanceHistoryRepository extends JpaRepository<AssetBalanceHistory, Long> {

	List<AssetBalanceHistory> findByAssetIdOrderByCreatedAtDescIdDesc(Long assetId);

	void deleteByAssetId(Long assetId);
}
