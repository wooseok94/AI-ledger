package com.ailedger.asset.service;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.dto.AssetOverviewResponse;
import com.ailedger.asset.dto.AssetResponse;
import com.ailedger.asset.dto.CreateAssetRequest;
import com.ailedger.asset.dto.UpdateAssetRequest;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.common.exception.ResourceNotFoundException;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AssetService {

	private final AssetRepository assetRepository;

	public AssetService(AssetRepository assetRepository) {
		this.assetRepository = assetRepository;
	}

	public AssetOverviewResponse getOverview() {
		List<Asset> assets = assetRepository.findAllByOrderByBalanceDescIdAsc();
		long totalBalance = assets.stream().mapToLong(Asset::getBalance).sum();
		List<AssetResponse> responses = assets.stream().map(AssetResponse::from).toList();
		return new AssetOverviewResponse(totalBalance, responses.size(), responses);
	}

	@Transactional
	public AssetResponse create(CreateAssetRequest request) {
		String memo = request.memo() != null && !request.memo().isBlank() ? request.memo().trim() : null;
		Asset saved = assetRepository.save(new Asset(
				request.type(),
				request.name().trim(),
				request.balance(),
				memo));
		return AssetResponse.from(saved);
	}

	@Transactional
	public AssetResponse update(Long id, UpdateAssetRequest request) {
		Asset asset = assetRepository.findById(id)
				.orElseThrow(() -> new ResourceNotFoundException("자산을 찾을 수 없습니다. id=" + id));
		asset.update(request.type(), request.name(), request.balance(), request.memo());
		return AssetResponse.from(asset);
	}

	@Transactional
	public void delete(Long id) {
		if (!assetRepository.existsById(id)) {
			throw new ResourceNotFoundException("자산을 찾을 수 없습니다. id=" + id);
		}
		assetRepository.deleteById(id);
	}
}
