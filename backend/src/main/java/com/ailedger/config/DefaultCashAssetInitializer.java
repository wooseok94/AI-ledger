package com.ailedger.config;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.domain.AssetType;
import com.ailedger.asset.repository.AssetRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Guarantees that a default "현금" asset exists on fresh non-dummy production databases
 * (such as PostgreSQL in Docker) so users immediately have the base cash wallet ready.
 */
@Component
@Order(10)
@ConditionalOnProperty(name = "app.ensure-default-cash", havingValue = "true")
public class DefaultCashAssetInitializer implements ApplicationRunner {

	private final AssetRepository assetRepository;

	public DefaultCashAssetInitializer(AssetRepository assetRepository) {
		this.assetRepository = assetRepository;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		boolean hasDefaultCash = assetRepository.findAllByOrderByBalanceDescIdAsc().stream()
				.anyMatch(a -> a.getType() == AssetType.CASH && "현금".equals(a.getName()));
		if (!hasDefaultCash) {
			assetRepository.save(new Asset(AssetType.CASH, "현금", 0L, true, "기본 현금 지갑"));
		}
	}
}
