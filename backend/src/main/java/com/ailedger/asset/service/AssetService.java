package com.ailedger.asset.service;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.domain.AssetBalanceHistory;
import com.ailedger.asset.dto.AssetBalanceHistoryResponse;
import com.ailedger.asset.dto.AssetOverviewResponse;
import com.ailedger.asset.dto.AssetResponse;
import com.ailedger.asset.dto.AssetTimelineResponse;
import com.ailedger.asset.dto.CreateAssetRequest;
import com.ailedger.asset.dto.UpdateAssetRequest;
import com.ailedger.asset.repository.AssetBalanceHistoryRepository;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.card.repository.CardRepository;
import com.ailedger.common.exception.ResourceNotFoundException;
import com.ailedger.ledger.domain.LedgerEntry;
import com.ailedger.ledger.domain.TransactionType;
import com.ailedger.ledger.dto.LedgerEntryResponse;
import com.ailedger.ledger.repository.LedgerEntryRepository;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AssetService {

	private final AssetRepository assetRepository;
	private final AssetBalanceHistoryRepository balanceHistoryRepository;
	private final LedgerEntryRepository ledgerEntryRepository;
	private final CardRepository cardRepository;

	public AssetService(
			AssetRepository assetRepository,
			AssetBalanceHistoryRepository balanceHistoryRepository,
			LedgerEntryRepository ledgerEntryRepository,
			CardRepository cardRepository) {
		this.assetRepository = assetRepository;
		this.balanceHistoryRepository = balanceHistoryRepository;
		this.ledgerEntryRepository = ledgerEntryRepository;
		this.cardRepository = cardRepository;
	}

	public AssetOverviewResponse getOverview() {
		List<Asset> assets = assetRepository.findAllByOrderByBalanceDescIdAsc();
		long allTotalBalance = assets.stream()
				.mapToLong(Asset::getBalance)
				.sum();
		long totalBalance = assets.stream()
				.filter(Asset::isIncludedInTotal)
				.mapToLong(Asset::getBalance)
				.sum();
		int includedCount = (int) assets.stream().filter(Asset::isIncludedInTotal).count();
		List<AssetResponse> responses = assets.stream().map(AssetResponse::from).toList();
		return new AssetOverviewResponse(totalBalance, allTotalBalance, includedCount, responses.size(), responses);
	}

	@Transactional
	public AssetResponse create(CreateAssetRequest request) {
		String memo = request.memo() != null && !request.memo().isBlank() ? request.memo().trim() : null;
		boolean included = request.includedInTotal() == null || request.includedInTotal();
		Asset saved = assetRepository.save(new Asset(
				request.type(),
				request.name().trim(),
				request.balance(),
				included,
				memo));
		if (saved.getBalance() != null && saved.getBalance() > 0L) {
			balanceHistoryRepository.save(new AssetBalanceHistory(
					saved.getId(),
					0L,
					saved.getBalance(),
					"처음 금액 입력"));
		}
		return AssetResponse.from(saved);
	}

	@Transactional
	public AssetResponse update(Long id, UpdateAssetRequest request) {
		Asset asset = assetRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("자산을 찾을 수 없습니다. id=" + id));

		Long previousBalance = asset.getBalance();
		asset.update(
				request.type(),
				request.name(),
				request.balance(),
				request.includedInTotal(),
				request.memo());

		if (request.balance() != null && !request.balance().equals(previousBalance)) {
			balanceHistoryRepository.save(new AssetBalanceHistory(
					asset.getId(),
					previousBalance,
					request.balance(),
					request.adjustmentReason()));
		}

		return AssetResponse.from(asset);
	}

	@Transactional
	public void delete(Long id) {
		if (!assetRepository.existsById(id)) {
			throw new ResourceNotFoundException("자산을 찾을 수 없습니다. id=" + id);
		}
		ledgerEntryRepository.clearAssetReference(id);
		cardRepository.clearLinkedAssetReference(id);
		balanceHistoryRepository.deleteByAssetId(id);
		assetRepository.deleteById(id);
	}

	public AssetTimelineResponse getTimeline(Long id) {
		Asset asset = assetRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("자산을 찾을 수 없습니다. id=" + id));

		Map<Long, LedgerEntry> merged = new LinkedHashMap<>();
		for (LedgerEntry entry : ledgerEntryRepository.findByAssetIdOrderByTransactionDateDescIdDesc(id)) {
			merged.put(entry.getId(), entry);
		}
		String linkedPayment = asset.linkedPaymentMethod();
		if (linkedPayment != null) {
			for (LedgerEntry entry : ledgerEntryRepository
					.findByPaymentMethodOrderByTransactionDateDescIdDesc(linkedPayment)) {
				merged.putIfAbsent(entry.getId(), entry);
			}
		}

		List<LedgerEntry> sortedEntries = merged.values().stream()
				.sorted(Comparator.comparing(LedgerEntry::getTransactionDate).reversed()
						.thenComparing(LedgerEntry::getId, Comparator.reverseOrder()))
				.toList();

		long totalIncome = sortedEntries.stream()
				.filter(e -> e.getType() == TransactionType.INCOME)
				.mapToLong(LedgerEntry::getAmount)
				.sum();

		long totalExpense = sortedEntries.stream()
				.filter(e -> e.getType() == TransactionType.EXPENSE)
				.mapToLong(LedgerEntry::getAmount)
				.sum();

		List<LedgerEntryResponse> transactions = sortedEntries.stream()
				.map(LedgerEntryResponse::from)
				.toList();

		List<AssetBalanceHistoryResponse> histories = balanceHistoryRepository
				.findByAssetIdOrderByCreatedAtDescIdDesc(id)
				.stream()
				.map(AssetBalanceHistoryResponse::from)
				.toList();

		return new AssetTimelineResponse(
				AssetResponse.from(asset),
				totalIncome,
				totalExpense,
				transactions,
				histories);
	}
}
