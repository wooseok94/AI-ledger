package com.ailedger.config;

import com.ailedger.asset.domain.Asset;
import com.ailedger.asset.domain.AssetBalanceHistory;
import com.ailedger.asset.domain.AssetType;
import com.ailedger.asset.repository.AssetBalanceHistoryRepository;
import com.ailedger.asset.repository.AssetRepository;
import com.ailedger.auth.domain.User;
import com.ailedger.auth.domain.UserRole;
import com.ailedger.auth.domain.UserStatus;
import com.ailedger.auth.repository.UserRepository;
import com.ailedger.book.domain.BookRole;
import com.ailedger.book.domain.LedgerBook;
import com.ailedger.book.domain.LedgerBookMember;
import com.ailedger.book.repository.LedgerBookMemberRepository;
import com.ailedger.book.repository.LedgerBookRepository;
import com.ailedger.budget.domain.Budget;
import com.ailedger.budget.domain.CategoryBudget;
import com.ailedger.budget.repository.BudgetRepository;
import com.ailedger.budget.repository.CategoryBudgetRepository;
import com.ailedger.card.domain.Card;
import com.ailedger.card.domain.CardType;
import com.ailedger.card.repository.CardRepository;
import com.ailedger.ledger.domain.LedgerEntry;
import com.ailedger.ledger.domain.StatsPeriod;
import com.ailedger.ledger.domain.TransactionType;
import com.ailedger.ledger.repository.LedgerEntryRepository;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Order(5)
@ConditionalOnProperty(name = "app.seed-dummy-data", havingValue = "true")
public class DataSeeder implements ApplicationRunner {

	private static final ZoneId KOREA_ZONE = ZoneId.of("Asia/Seoul");

	private final UserRepository userRepository;
	private final LedgerBookRepository bookRepository;
	private final LedgerBookMemberRepository memberRepository;
	private final PasswordEncoder passwordEncoder;
	private final AssetRepository assetRepository;
	private final AssetBalanceHistoryRepository balanceHistoryRepository;
	private final CardRepository cardRepository;
	private final BudgetRepository budgetRepository;
	private final CategoryBudgetRepository categoryBudgetRepository;
	private final LedgerEntryRepository ledgerEntryRepository;

	public DataSeeder(
			UserRepository userRepository,
			LedgerBookRepository bookRepository,
			LedgerBookMemberRepository memberRepository,
			PasswordEncoder passwordEncoder,
			AssetRepository assetRepository,
			AssetBalanceHistoryRepository balanceHistoryRepository,
			CardRepository cardRepository,
			BudgetRepository budgetRepository,
			CategoryBudgetRepository categoryBudgetRepository,
			LedgerEntryRepository ledgerEntryRepository) {
		this.userRepository = userRepository;
		this.bookRepository = bookRepository;
		this.memberRepository = memberRepository;
		this.passwordEncoder = passwordEncoder;
		this.assetRepository = assetRepository;
		this.balanceHistoryRepository = balanceHistoryRepository;
		this.cardRepository = cardRepository;
		this.budgetRepository = budgetRepository;
		this.categoryBudgetRepository = categoryBudgetRepository;
		this.ledgerEntryRepository = ledgerEntryRepository;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (userRepository.count() > 0 || bookRepository.count() > 0) {
			return;
		}

		User demoUser = userRepository.save(new User(
				"demo@ailedger.com",
				passwordEncoder.encode("demo1234"),
				"우석",
				UserRole.ADMIN,
				UserStatus.APPROVED,
				null));

		LedgerBook demoBook = bookRepository.save(new LedgerBook(
				"우리집 공유 가계부", "DEMO2026", demoUser.getId()));
		memberRepository.save(new LedgerBookMember(demoBook.getId(), demoUser.getId(), BookRole.OWNER));
		demoUser.setActiveBookId(demoBook.getId());

		Long bookId = demoBook.getId();
		Long uid = demoUser.getId();
		String uname = demoUser.getName();

		Asset cash = assetRepository.save(new Asset(
				bookId, AssetType.CASH, "현금", 180_000L, true, "지갑 기본 현금"));
		Asset kakaoBank = assetRepository.save(new Asset(
				bookId, AssetType.DEPOSIT, "카카오뱅크", 3_450_000L, true, "생활비 입출금 통장"));
		Asset shinhan = assetRepository.save(new Asset(
				bookId, AssetType.DEPOSIT, "신한은행", 1_200_000L, false, "비상금 계좌"));
		Asset savings = assetRepository.save(new Asset(
				bookId, AssetType.SAVINGS, "청년적금", 5_400_000L, true, "매월 30만원 자동이체"));
		Asset kakaoPay = assetRepository.save(new Asset(
				bookId, AssetType.PAY, "카카오페이", 145_000L, true, "간편결제 잔액"));

		balanceHistoryRepository.saveAll(List.of(
				new AssetBalanceHistory(cash.getId(), 0L, 180_000L, "처음 금액 입력"),
				new AssetBalanceHistory(kakaoBank.getId(), 0L, 3_200_000L, "처음 금액 입력"),
				new AssetBalanceHistory(kakaoBank.getId(), 3_200_000L, 3_450_000L, "실제 통장 잔액 맞춤 (이자 포함)"),
				new AssetBalanceHistory(shinhan.getId(), 0L, 1_200_000L, "처음 금액 입력"),
				new AssetBalanceHistory(savings.getId(), 0L, 5_400_000L, "처음 금액 입력"),
				new AssetBalanceHistory(kakaoPay.getId(), 0L, 160_000L, "처음 금액 입력"),
				new AssetBalanceHistory(kakaoPay.getId(), 160_000L, 145_000L, "자동충전 차액 조정")));

		cardRepository.saveAll(List.of(
				new Card(bookId, CardType.CREDIT, "현대카드", shinhan.getId(), 20, -1, 1, -1, 0, "생활비 주력 신용카드"),
				new Card(bookId, CardType.CHECK, "카카오뱅크 체크", kakaoBank.getId(), "교통·소액 결제용")));

		LocalDate today = LocalDate.now(KOREA_ZONE);
		LocalDate yesterday = today.minusDays(1);
		LocalDate twoDaysAgo = today.minusDays(2);
		LocalDate fiveDaysAgo = today.minusDays(5);
		LocalDate tenDaysAgo = today.minusDays(10);
		LocalDate lastMonth = today.minusMonths(1);
		LocalDate thisWeekMonday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
		YearMonth currentYm = YearMonth.from(today);
		YearMonth prevYm = currentYm.minusMonths(1);

		budgetRepository.saveAll(List.of(
				new Budget(bookId, StatsPeriod.MONTHLY, prevYm.toString(), 1_500_000L),
				new Budget(bookId, StatsPeriod.MONTHLY, currentYm.toString(), 1_500_000L),
				new Budget(bookId, StatsPeriod.WEEKLY, thisWeekMonday.toString(), 300_000L)));

		categoryBudgetRepository.saveAll(List.of(
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, prevYm.toString(), "식비", 450_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, prevYm.toString(), "생활/마트", 300_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, prevYm.toString(), "카페/간식", 150_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, prevYm.toString(), "교통", 150_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, prevYm.toString(), "쇼핑", 225_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, currentYm.toString(), "식비", 450_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, currentYm.toString(), "생활/마트", 300_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, currentYm.toString(), "카페/간식", 150_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, currentYm.toString(), "교통", 150_000L),
				new CategoryBudget(bookId, StatsPeriod.MONTHLY, currentYm.toString(), "쇼핑", 225_000L)));

		ledgerEntryRepository.saveAll(List.of(
				new LedgerEntry(bookId, uid, uname, today, TransactionType.EXPENSE, "식비", "점심 김치찌개", 11_000L,
						"신용카드 - 현대카드", null, "직장 근처 식당", "오늘 점심 김치찌개 11000원 현대카드"),
				new LedgerEntry(bookId, uid, uname, today, TransactionType.EXPENSE, "카페/간식", "아이스 아메리카노", 4_500L,
						"페이결제(이체) - 카카오페이", kakaoPay.getId(), null, "커피 4500원 카카오페이"),
				new LedgerEntry(bookId, uid, uname, today, TransactionType.EXPENSE, "교통", "지하철·버스", 3_100L,
						"체크카드 - 카카오뱅크 체크", kakaoBank.getId(), "출퇴근", null),

				new LedgerEntry(bookId, uid, uname, yesterday, TransactionType.EXPENSE, "생활/마트", "이마트 장보기", 58_400L,
						"신용카드 - 현대카드", null, "주간 식재료", "어제 마트 장보기 58400원 현대카드"),
				new LedgerEntry(bookId, uid, uname, yesterday, TransactionType.EXPENSE, "카페/간식", "베이커리 빵", 12_000L,
						"현금", cash.getId(), "동네 빵집", "어제 빵 12000원 현금"),

				new LedgerEntry(bookId, uid, uname, twoDaysAgo, TransactionType.EXPENSE, "식비", "저녁 삼겹살", 46_000L,
						"신용카드 - 현대카드", null, "외식", null),
				new LedgerEntry(bookId, uid, uname, twoDaysAgo, TransactionType.INCOME, "부수입", "중고거래 판매", 65_000L,
						"카카오페이", kakaoPay.getId(), "당근마켓", null),

				new LedgerEntry(bookId, uid, uname, fiveDaysAgo, TransactionType.EXPENSE, "주거/통신", "휴대폰 통신비", 55_000L,
						"계좌이체 - 카카오뱅크", kakaoBank.getId(), "자동이체", null),
				new LedgerEntry(bookId, uid, uname, fiveDaysAgo, TransactionType.EXPENSE, "쇼핑", "겨울 니트", 79_000L,
						"신용카드 - 현대카드", null, "온라인 쇼핑", null),

				new LedgerEntry(bookId, uid, uname, tenDaysAgo, TransactionType.INCOME, "급여", "월급", 3_200_000L,
						"카카오뱅크", kakaoBank.getId(), "정기 급여", null),
				new LedgerEntry(bookId, uid, uname, tenDaysAgo, TransactionType.EXPENSE, "의료/건강", "약국 감기약", 8_500L,
						"체크카드 - 카카오뱅크 체크", kakaoBank.getId(), null, null),
				new LedgerEntry(bookId, uid, uname, tenDaysAgo, TransactionType.EXPENSE, "문화/여가", "영화 예매", 30_000L,
						"신용카드 - 현대카드", null, "주말 영화", null),

				new LedgerEntry(bookId, uid, uname, lastMonth, TransactionType.INCOME, "급여", "지난달 월급", 3_200_000L,
						"카카오뱅크", kakaoBank.getId(), null, null),
				new LedgerEntry(bookId, uid, uname, lastMonth, TransactionType.EXPENSE, "식비", "지난달 외식", 92_000L,
						"신용카드 - 현대카드", null, null, null),
				new LedgerEntry(bookId, uid, uname, lastMonth, TransactionType.EXPENSE, "생활/마트", "지난달 생필품", 64_000L,
						"계좌이체 - 카카오뱅크", kakaoBank.getId(), null, null)));
	}
}
