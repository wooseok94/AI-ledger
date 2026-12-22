package com.ailedger.card.repository;

import com.ailedger.card.domain.Card;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CardRepository extends JpaRepository<Card, Long> {

	List<Card> findAllByOrderByTypeAscIdAsc();
}
