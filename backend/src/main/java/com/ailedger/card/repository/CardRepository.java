package com.ailedger.card.repository;

import com.ailedger.card.domain.Card;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CardRepository extends JpaRepository<Card, Long> {

	List<Card> findByBookIdOrderByTypeAscIdAsc(Long bookId);

	Optional<Card> findByIdAndBookId(Long id, Long bookId);

	@Modifying(clearAutomatically = true)
	@Query("update Card c set c.linkedAssetId = null where c.linkedAssetId = :assetId")
	void clearLinkedAssetReference(@Param("assetId") Long assetId);

	void deleteByBookId(Long bookId);
}
