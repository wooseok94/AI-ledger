package com.ailedger.card.service;

import com.ailedger.card.domain.Card;
import com.ailedger.card.dto.CardResponse;
import com.ailedger.card.dto.CreateCardRequest;
import com.ailedger.card.dto.UpdateCardRequest;
import com.ailedger.card.repository.CardRepository;
import com.ailedger.common.exception.ResourceNotFoundException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CardService {

	private final CardRepository cardRepository;

	public CardService(CardRepository cardRepository) {
		this.cardRepository = cardRepository;
	}

	public List<CardResponse> getAll() {
		return cardRepository.findAllByOrderByTypeAscIdAsc().stream()
				.map(CardResponse::from)
				.toList();
	}

	@Transactional
	public CardResponse create(CreateCardRequest request) {
		String memo = request.memo() != null && !request.memo().isBlank() ? request.memo().trim() : null;
		Card saved = cardRepository.save(new Card(request.type(), request.name().trim(), memo));
		return CardResponse.from(saved);
	}

	@Transactional
	public CardResponse update(Long id, UpdateCardRequest request) {
		Card card = cardRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("카드를 찾을 수 없습니다. id=" + id));
		card.update(request.type(), request.name(), request.memo());
		return CardResponse.from(card);
	}

	@Transactional
	public void delete(Long id) {
		if (!cardRepository.existsById(id)) {
			throw new ResourceNotFoundException("카드를 찾을 수 없습니다. id=" + id);
		}
		cardRepository.deleteById(id);
	}
}
