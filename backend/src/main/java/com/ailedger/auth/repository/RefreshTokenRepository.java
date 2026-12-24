package com.ailedger.auth.repository;

import com.ailedger.auth.domain.RefreshToken;
import jakarta.persistence.LockModeType;
import java.time.OffsetDateTime;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

	Optional<RefreshToken> findByToken(String token);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("select r from RefreshToken r where r.token = :token")
	Optional<RefreshToken> findByTokenForUpdate(@Param("token") String token);

	void deleteByToken(String token);

	void deleteByUserId(Long userId);

	long deleteByExpiresAtBefore(OffsetDateTime cutoff);
}
