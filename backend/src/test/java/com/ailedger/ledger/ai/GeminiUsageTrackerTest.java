package com.ailedger.ledger.ai;

import static org.assertj.core.api.Assertions.assertThat;

import com.ailedger.config.GeminiProperties;
import org.junit.jupiter.api.Test;

class GeminiUsageTrackerTest {

	@Test
	void enforcesDailyLimitAtomicallyAndTracksTokens() {
		GeminiProperties props = new GeminiProperties("dummy-key", "gemini-test", "http://localhost", 2);
		GeminiUsageTracker tracker = new GeminiUsageTracker(props);

		assertThat(tracker.tryConsumeRequest()).isTrue();
		tracker.recordTokens(120);
		assertThat(tracker.tryConsumeRequest()).isTrue();
		tracker.recordTokens(80);

		// 3rd request must be rejected once daily limit (2) is reached
		assertThat(tracker.tryConsumeRequest()).isFalse();

		GeminiUsageTracker.UsageSnapshot snap = tracker.snapshot();
		assertThat(snap.dailyUsed()).isEqualTo(2);
		assertThat(snap.dailyRemaining()).isEqualTo(0);
		assertThat(snap.dailyTokens()).isEqualTo(200);
	}
}
