package com.ailedger.card.repository;

import com.ailedger.card.domain.Card;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CardRepository extends JpaRepository<Card, Long> {

	List<Card> findAllByOrderByTypeAscIdAsc();

	@Modifying(clearAutomatically = true)
	@Query("update Card c set c.linkedAssetId = null where c.linkedAssetId = :assetId")
	void clearLinkedAssetReference(@Param("assetId") Long assetId);
}
