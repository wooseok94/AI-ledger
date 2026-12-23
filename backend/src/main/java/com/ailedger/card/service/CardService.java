package com.ailedger.card.service;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.domain.AssetBalanceHistory;
import com.ailedger.asset.repository.AssetBalanceHistoryRepository;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.auth.security.CurrentUserContext;
import com.ailedger.card.domain.Card;
import com.ailedger.card.domain.CardType;
import com.ailedger.card.domain.CreditCardPayment;
import com.ailedger.card.dto.CardResponse;
import com.ailedger.card.dto.CreateCardRequest;
import com.ailedger.card.dto.CreditCardBillResponse;
import com.ailedger.card.dto.PayCreditCardBillRequest;
import com.ailedger.card.dto.UpdateCardRequest;
import com.ailedger.card.repository.CardRepository;
import com.ailedger.card.repository.CreditCardPaymentRepository;
import com.ailedger.common.exception.ResourceNotFoundException;
import com.ailedger.ledger.domain.LedgerEntry;
import com.ailedger.ledger.domain.TransactionType;
import com.ailedger.ledger.repository.LedgerEntryRepository;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class CardService {

	private static final ZoneId KOREA_ZONE = ZoneId.of("Asia/Seoul");

	private final CardRepository cardRepository;
	private final AssetRepository assetRepository;
	private final AssetBalanceHistoryRepository balanceHistoryRepository;
	private final LedgerEntryRepository ledgerEntryRepository;
	private final CreditCardPaymentRepository paymentRepository;
	private final CurrentUserContext currentUserContext;

	public CardService(
			CardRepository cardRepository,
			AssetRepository assetRepository,
			AssetBalanceHistoryRepository balanceHistoryRepository,
			LedgerEntryRepository ledgerEntryRepository,
			CreditCardPaymentRepository paymentRepository,
			CurrentUserContext currentUserContext) {
		this.cardRepository = cardRepository;
		this.assetRepository = assetRepository;
		this.balanceHistoryRepository = balanceHistoryRepository;
		this.ledgerEntryRepository = ledgerEntryRepository;
		this.paymentRepository = paymentRepository;
		this.currentUserContext = currentUserContext;
	}

	public List<CardResponse> getAll() {
		Long bookId = currentUserContext.requireActiveBookId();
		Map<Long, String> assetNames = assetRepository.findByBookIdOrderByBalanceDescIdAsc(bookId).stream()
				.collect(Collectors.toMap(Asset::getId, Asset::getName));
		return cardRepository.findByBookIdOrderByTypeAscIdAsc(bookId).stream()
				.map(card -> CardResponse.from(
						card,
						card.getLinkedAssetId() != null ? assetNames.get(card.getLinkedAssetId()) : null))
				.toList();
	}

	@Transactional
	public CardResponse create(CreateCardRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		String linkedAssetName = resolveLinkedAssetName(bookId, request.linkedAssetId());
		if (request.type() == CardType.CREDIT && request.paymentDay() == null) {
			throw new IllegalArgumentException("신용카드는 결제일(1~31일)을 입력해야 합니다.");
		}
		String memo = request.memo() != null && !request.memo().isBlank() ? request.memo().trim() : null;
		Card saved = cardRepository.save(new Card(
				bookId,
				request.type(),
				request.name().trim(),
				request.linkedAssetId(),
				request.paymentDay(),
				request.billingStartMonthOffset(),
				request.billingStartDay(),
				request.billingEndMonthOffset(),
				request.billingEndDay(),
				memo));
		return CardResponse.from(saved, linkedAssetName);
	}

	@Transactional
	public CardResponse update(Long id, UpdateCardRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		Card card = cardRepository.findByIdAndBookId(id, bookId)
				.orElseThrow(() -> new ResourceNotFoundException("카드를 찾을 수 없습니다. id=" + id));

		if (request.linkedAssetId() != null) {
			resolveLinkedAssetName(bookId, request.linkedAssetId());
		}

		card.update(
				request.type(),
				request.name(),
				request.linkedAssetId(),
				request.paymentDay(),
				request.billingStartMonthOffset(),
				request.billingStartDay(),
				request.billingEndMonthOffset(),
				request.billingEndDay(),
				request.memo());

		if (card.getLinkedAssetId() == null) {
			throw new IllegalArgumentException("결제 계좌를 선택해 주세요.");
		}

		String linkedAssetName = resolveLinkedAssetName(bookId, card.getLinkedAssetId());
		return CardResponse.from(card, linkedAssetName);
	}

	@Transactional
	public void delete(Long id) {
		Long bookId = currentUserContext.requireActiveBookId();
		Card card = cardRepository.findByIdAndBookId(id, bookId)
				.orElseThrow(() -> new ResourceNotFoundException("카드를 찾을 수 없습니다. id=" + id));
		paymentRepository.deleteByCardId(card.getId());
		cardRepository.delete(card);
	}

	public List<CreditCardBillResponse> getMonthlyBills(Integer year, Integer month) {
		Long bookId = currentUserContext.requireActiveBookId();
		LocalDate today = LocalDate.now(KOREA_ZONE);
		YearMonth targetYm = YearMonth.of(
				year != null ? year : today.getYear(),
				month != null ? month : today.getMonthValue());
		String billingMonthKey = targetYm.toString();

		Map<Long, String> assetNames = assetRepository.findByBookIdOrderByBalanceDescIdAsc(bookId).stream()
				.collect(Collectors.toMap(Asset::getId, Asset::getName));
		Map<Long, CreditCardPayment> paidMap = paymentRepository.findByBillingMonth(billingMonthKey)
				.stream()
				.collect(Collectors.toMap(CreditCardPayment::getCardId, p -> p));

		return cardRepository.findByBookIdOrderByTypeAscIdAsc(bookId).stream()
				.filter(card -> card.getType() == CardType.CREDIT)
				.map(card -> buildBillResponse(bookId, card, targetYm, assetNames, paidMap.get(card.getId())))
				.toList();
	}

	@Transactional
	public CreditCardBillResponse payBill(Long cardId, PayCreditCardBillRequest request) {
		Long bookId = currentUserContext.requireActiveBookId();
		Card card = cardRepository.findByIdAndBookId(cardId, bookId)
				.orElseThrow(() -> new ResourceNotFoundException("카드를 찾을 수 없습니다. id=" + cardId));
		if (card.getType() != CardType.CREDIT) {
			throw new IllegalArgumentException("신용카드만 대금 납부를 진행할 수 있습니다.");
		}
		if (card.getLinkedAssetId() == null) {
			throw new IllegalArgumentException("카드에 연결된 결제 계좌가 없습니다. 카드 관리에서 결제 계좌를 지정해 주세요.");
		}

		YearMonth targetYm = YearMonth.parse(request.billingMonth());
		String billingMonthKey = targetYm.toString();

		if (paymentRepository.findByCardIdAndBillingMonth(cardId, billingMonthKey).isPresent()) {
			throw new IllegalArgumentException(
					targetYm.getMonthValue() + "월 카드대금은 이미 납부 완료되었습니다.");
		}

		Asset asset = assetRepository.findByIdAndBookId(card.getLinkedAssetId(), bookId)
				.orElseThrow(() -> new ResourceNotFoundException(
						"결제 계좌 자산을 찾을 수 없습니다. id=" + card.getLinkedAssetId()));

		UsageRange range = computeUsageRange(card, targetYm);
		long billedAmount = calculateBilledAmount(bookId, card, range.start(), range.end());
		KoreanBusinessDayUtil.PaymentDateResult payDate = KoreanBusinessDayUtil.resolvePaymentDate(
				targetYm, card.getPaymentDay() != null ? card.getPaymentDay() : 14);

		long paidAmount = request.paidAmount();
		long prevBalance = asset.getBalance();
		if (paidAmount > 0) {
			asset.applyDelta(-paidAmount);
			String reason = buildPaymentHistoryReason(card.getName(), targetYm.getMonthValue(), billedAmount, paidAmount);
			balanceHistoryRepository.save(new AssetBalanceHistory(
					asset.getId(),
					prevBalance,
					asset.getBalance(),
					reason));
		}

		CreditCardPayment savedPayment = paymentRepository.save(new CreditCardPayment(
				card.getId(),
				billingMonthKey,
				billedAmount,
				paidAmount,
				asset.getId(),
				payDate.adjustedDate()));

		return buildBillResponse(
				bookId,
				card,
				targetYm,
				Map.of(asset.getId(), asset.getName()),
				savedPayment);
	}

	private CreditCardBillResponse buildBillResponse(
			Long bookId,
			Card card,
			YearMonth targetYm,
			Map<Long, String> assetNames,
			CreditCardPayment payment) {
		UsageRange range = computeUsageRange(card, targetYm);
		long billedAmount = payment != null
				? payment.getBilledAmount()
				: calculateBilledAmount(bookId, card, range.start(), range.end());
		int payDay = card.getPaymentDay() != null ? card.getPaymentDay() : 14;
		KoreanBusinessDayUtil.PaymentDateResult payDate = KoreanBusinessDayUtil.resolvePaymentDate(targetYm, payDay);

		return new CreditCardBillResponse(
				card.getId(),
				card.getName(),
				card.getLinkedAssetId(),
				card.getLinkedAssetId() != null ? assetNames.get(card.getLinkedAssetId()) : null,
				targetYm.toString(),
				range.start(),
				range.end(),
				payDate.nominalDate(),
				payDate.adjustedDate(),
				payDate.shifted(),
				billedAmount,
				payment != null,
				payment != null ? payment.getPaidAmount() : null,
				payment != null ? payment.getPaidAt() : null);
	}

	private UsageRange computeUsageRange(Card card, YearMonth paymentMonth) {
		int startOffset = card.getBillingStartMonthOffset() != null ? card.getBillingStartMonthOffset() : -1;
		int startDay = card.getBillingStartDay() != null ? card.getBillingStartDay() : 1;
		int endOffset = card.getBillingEndMonthOffset() != null ? card.getBillingEndMonthOffset() : -1;
		int endDay = card.getBillingEndDay() != null ? card.getBillingEndDay() : 0;

		YearMonth startYm = paymentMonth.plusMonths(startOffset);
		YearMonth endYm = paymentMonth.plusMonths(endOffset);

		LocalDate start = startYm.atDay(Math.max(1, Math.min(startDay, startYm.lengthOfMonth())));
		LocalDate end = endDay <= 0
				? endYm.atEndOfMonth()
				: endYm.atDay(Math.max(1, Math.min(endDay, endYm.lengthOfMonth())));

		if (end.isBefore(start)) {
			end = startYm.atEndOfMonth();
		}
		return new UsageRange(start, end);
	}

	private long calculateBilledAmount(Long bookId, Card card, LocalDate start, LocalDate end) {
		String linkedMethod = card.linkedPaymentMethod();
		return ledgerEntryRepository
				.findByBookIdAndTransactionDateBetweenOrderByTransactionDateDescIdDesc(bookId, start, end)
				.stream()
				.filter(e -> e.getType() == TransactionType.EXPENSE)
				.filter(e -> linkedMethod.equals(e.getPaymentMethod()))
				.mapToLong(LedgerEntry::getAmount)
				.sum();
	}

	private String buildPaymentHistoryReason(String cardName, int month, long billedAmount, long paidAmount) {
		String base = cardName + " " + month + "월 카드대금 납부";
		long diff = billedAmount - paidAmount;
		if (diff > 0) {
			return base + " (할인/차감 " + String.format("%,d", diff) + "원)";
		}
		if (diff < 0) {
			return base + " (조정 +" + String.format("%,d", Math.abs(diff)) + "원)";
		}
		return base;
	}

	private String resolveLinkedAssetName(Long bookId, Long assetId) {
		if (assetId == null) {
			throw new IllegalArgumentException("결제 계좌는 필수입니다.");
		}
		Optional<Asset> found = assetRepository.findByIdAndBookId(assetId, bookId);
		return found.map(Asset::getName)
				.orElseThrow(() -> new ResourceNotFoundException("연결할 자산을 찾을 수 없습니다. id=" + assetId));
	}

	private record UsageRange(LocalDate start, LocalDate end) {
	}
}
