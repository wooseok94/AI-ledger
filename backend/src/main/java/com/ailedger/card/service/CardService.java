package com.ailedger.card.service;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.card.domain.Card;
import com.ailedger.card.dto.CardResponse;
import com.ailedger.card.dto.CreateCardRequest;
import com.ailedger.card.dto.UpdateCardRequest;
import com.ailedger.card.repository.CardRepository;
import com.ailedger.common.exception.ResourceNotFoundException;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CardService {

	private final CardRepository cardRepository;
	private final AssetRepository assetRepository;

	public CardService(CardRepository cardRepository, AssetRepository assetRepository) {
		this.cardRepository = cardRepository;
		this.assetRepository = assetRepository;
	}

	public List<CardResponse> getAll() {
		Map<Long, String> assetNames = assetRepository.findAll().stream()
				.collect(Collectors.toMap(Asset::getId, Asset::getName));
		return cardRepository.findAllByOrderByTypeAscIdAsc().stream()
				.map(card -> CardResponse.from(
						card,
						card.getLinkedAssetId() != null ? assetNames.get(card.getLinkedAssetId()) : null))
				.toList();
	}

	@Transactional
	public CardResponse create(CreateCardRequest request) {
		String linkedAssetName = resolveLinkedAssetName(request.linkedAssetId());
		String memo = request.memo() != null && !request.memo().isBlank() ? request.memo().trim() : null;
		Card saved = cardRepository.save(new Card(
				request.type(),
				request.name().trim(),
				request.linkedAssetId(),
				memo));
		return CardResponse.from(saved, linkedAssetName);
	}

	@Transactional
	public CardResponse update(Long id, UpdateCardRequest request) {
		Card card = cardRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("카드를 찾을 수 없습니다. id=" + id));

		boolean clearLink = Boolean.TRUE.equals(request.clearLinkedAsset());
		if (!clearLink && request.linkedAssetId() != null) {
			resolveLinkedAssetName(request.linkedAssetId());
		}

		card.update(request.type(), request.name(), request.linkedAssetId(), clearLink, request.memo());
		String linkedAssetName = resolveLinkedAssetName(card.getLinkedAssetId());
		return CardResponse.from(card, linkedAssetName);
	}

	@Transactional
	public void delete(Long id) {
		if (!cardRepository.existsById(id)) {
			throw new ResourceNotFoundException("카드를 찾을 수 없습니다. id=" + id);
		}
		cardRepository.deleteById(id);
	}

	private String resolveLinkedAssetName(Long assetId) {
		if (assetId == null) {
			return null;
		}
		return assetRepository.findById(assetId)
				.map(Asset::getName)
				.orElseThrow(() -> new ResourceNotFoundException("연결할 자산을 찾을 수 없습니다. id=" + assetId));
	}
}
