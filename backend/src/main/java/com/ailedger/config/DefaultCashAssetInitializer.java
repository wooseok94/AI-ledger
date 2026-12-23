package com.ailedger.config;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.domain.AssetType;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.book.repository.LedgerBookRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Ensures every existing LedgerBook has a base "현금" asset.
 */
@Component
@Order(10)
@ConditionalOnProperty(name = "app.ensure-default-cash", havingValue = "true")
public class DefaultCashAssetInitializer implements ApplicationRunner {

	private final LedgerBookRepository bookRepository;
	private final AssetRepository assetRepository;

	public DefaultCashAssetInitializer(
			LedgerBookRepository bookRepository,
			AssetRepository assetRepository) {
		this.bookRepository = bookRepository;
		this.assetRepository = assetRepository;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		bookRepository.findAll().forEach(book -> {
			boolean hasCash = assetRepository.findByBookIdOrderByBalanceDescIdAsc(book.getId()).stream()
					.anyMatch(a -> a.getType() == AssetType.CASH && "현금".equals(a.getName()));
			if (!hasCash) {
				assetRepository.save(new Asset(book.getId(), AssetType.CASH, "현금", 0L, true, "기본 현금 지갑"));
			}
		});
	}
}
