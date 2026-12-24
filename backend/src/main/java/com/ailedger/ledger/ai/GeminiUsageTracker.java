package com.ailedger.ledger.ai;

import com.ailedger.config.GeminiProperties;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.stereotype.Component;

@Component
public class GeminiUsageTracker {

	private static final ZoneId KOREA_ZONE = ZoneId.of("Asia/Seoul");

	private final GeminiProperties properties;
	private final AtomicReference<LocalDate> trackedDate = new AtomicReference<>(LocalDate.now(KOREA_ZONE));
	private final AtomicInteger dailyRequests = new AtomicInteger(0);
	private final AtomicLong dailyTokens = new AtomicLong(0);

	public GeminiUsageTracker(GeminiProperties properties) {
		this.properties = properties;
	}

	/**
	 * Atomically checks daily quota and consumes one request slot.
	 * Returns false if the configured daily limit has been reached.
	 */
	public boolean tryConsumeRequest() {
		resetIfNewDay();
		int limit = properties.dailyLimit();
		if (limit <= 0) {
			return false;
		}
		while (true) {
			int current = dailyRequests.get();
			if (current >= limit) {
				return false;
			}
			if (dailyRequests.compareAndSet(current, current + 1)) {
				return true;
			}
		}
	}

	public void recordTokens(long totalTokens) {
		resetIfNewDay();
		if (totalTokens > 0) {
			dailyTokens.addAndGet(totalTokens);
		}
	}

	public void recordUsage(long totalTokens) {
		resetIfNewDay();
		dailyRequests.incrementAndGet();
		if (totalTokens > 0) {
			dailyTokens.addAndGet(totalTokens);
		}
	}

	public UsageSnapshot snapshot() {
		resetIfNewDay();
		int limit = properties.dailyLimit();
		int used = dailyRequests.get();
		int remaining = Math.max(0, limit - used);
		return new UsageSnapshot(
				trackedDate.get(),
				used,
				limit,
				remaining,
				dailyTokens.get());
	}

	private void resetIfNewDay() {
		LocalDate today = LocalDate.now(KOREA_ZONE);
		LocalDate current = trackedDate.get();
		if (!today.equals(current) && trackedDate.compareAndSet(current, today)) {
			dailyRequests.set(0);
			dailyTokens.set(0);
		}
	}

	public record UsageSnapshot(
			LocalDate date,
			int dailyUsed,
			int dailyLimit,
			int dailyRemaining,
			long dailyTokens) {
	}
}
