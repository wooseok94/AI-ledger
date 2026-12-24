package com.ailedger.card.repository;

import com.ailedger.card.domain.CreditCardPayment;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CreditCardPaymentRepository extends JpaRepository<CreditCardPayment, Long> {

	Optional<CreditCardPayment> findByCardIdAndBillingMonth(Long cardId, String billingMonth);

	List<CreditCardPayment> findByCardIdInAndBillingMonth(Collection<Long> cardIds, String billingMonth);

	List<CreditCardPayment> findByBillingMonth(String billingMonth);

	void deleteByCardId(Long cardId);
}
