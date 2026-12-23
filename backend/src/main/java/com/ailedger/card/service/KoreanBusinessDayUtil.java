package com.ailedger.card.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.MonthDay;
import java.time.YearMonth;
import java.util.Set;

/**
 * Computes Korean banking business days for credit card payment dates:
 * if the nominal payment day falls on a weekend or Korean public holiday,
 * shifts forward to the next banking business day.
 */
public final class KoreanBusinessDayUtil {

	private static final Set<MonthDay> FIXED_HOLIDAYS = Set.of(
			MonthDay.of(1, 1),   // 신정
			MonthDay.of(3, 1),   // 삼일절
			MonthDay.of(5, 5),   // 어린이날
			MonthDay.of(6, 6),   // 현충일
			MonthDay.of(8, 15),  // 광복절
			MonthDay.of(10, 3),  // 개천절
			MonthDay.of(10, 9),  // 한글날
			MonthDay.of(12, 25)  // 성탄절
	);

	/** Major lunar/substitute Korean public holidays (2025-2027). */
	private static final Set<LocalDate> LUNAR_AND_SUB_HOLIDAYS = Set.of(
			// 2025
			LocalDate.of(2025, 1, 28), LocalDate.of(2025, 1, 29), LocalDate.of(2025, 1, 30),
			LocalDate.of(2025, 3, 3), LocalDate.of(2025, 5, 6),
			LocalDate.of(2025, 10, 5), LocalDate.of(2025, 10, 6), LocalDate.of(2025, 10, 7),
			LocalDate.of(2025, 10, 8),
			// 2026
			LocalDate.of(2026, 2, 16), LocalDate.of(2026, 2, 17), LocalDate.of(2026, 2, 18),
			LocalDate.of(2026, 3, 2), LocalDate.of(2026, 5, 24), LocalDate.of(2026, 5, 25),
			LocalDate.of(2026, 8, 17),
			LocalDate.of(2026, 9, 24), LocalDate.of(2026, 9, 25), LocalDate.of(2026, 9, 26),
			LocalDate.of(2026, 10, 5),
			// 2027
			LocalDate.of(2027, 2, 6), LocalDate.of(2027, 2, 7), LocalDate.of(2027, 2, 8),
			LocalDate.of(2027, 2, 9), LocalDate.of(2027, 5, 13), LocalDate.of(2027, 8, 16),
			LocalDate.of(2027, 9, 14), LocalDate.of(2027, 9, 15), LocalDate.of(2027, 9, 16),
			LocalDate.of(2027, 10, 4), LocalDate.of(2027, 10, 11), LocalDate.of(2027, 12, 27));

	private KoreanBusinessDayUtil() {
	}

	public static boolean isHolidayOrWeekend(LocalDate date) {
		DayOfWeek dow = date.getDayOfWeek();
		if (dow == DayOfWeek.SATURDAY || dow == DayOfWeek.SUNDAY) {
			return true;
		}
		if (FIXED_HOLIDAYS.contains(MonthDay.from(date))) {
			return true;
		}
		return LUNAR_AND_SUB_HOLIDAYS.contains(date);
	}

	public static PaymentDateResult resolvePaymentDate(YearMonth yearMonth, int paymentDay) {
		int clamped = Math.max(1, Math.min(paymentDay, yearMonth.lengthOfMonth()));
		LocalDate nominal = yearMonth.atDay(clamped);
		LocalDate adjusted = nominal;
		while (isHolidayOrWeekend(adjusted)) {
			adjusted = adjusted.plusDays(1);
		}
		return new PaymentDateResult(nominal, adjusted, !adjusted.equals(nominal));
	}

	public record PaymentDateResult(
			LocalDate nominalDate,
			LocalDate adjustedDate,
			boolean shifted) {
	}
}
