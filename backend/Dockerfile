# Stage 1: Build Spring Boot executable JAR with Gradle wrapper
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /app

COPY gradlew settings.gradle build.gradle ./
COPY gradle ./gradle

# Normalize Windows CRLF on gradlew and pre-fetch dependencies for layer caching
RUN sed -i 's/\r$//' gradlew && chmod +x gradlew && ./gradlew dependencies --no-daemon || true

COPY src ./src
RUN ./gradlew bootJar -x test --no-daemon

# Stage 2: Minimal JRE runtime with non-root user
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

RUN addgroup -S spring && adduser -S spring -G spring

COPY --from=builder /app/build/libs/*.jar /app/libs/
RUN find /app/libs -maxdepth 1 -name '*.jar' ! -name '*-plain.jar' -exec cp {} /app/app.jar \; \
    && rm -rf /app/libs \
    && chown -R spring:spring /app

USER spring:spring

ENV TZ=Asia/Seoul
EXPOSE 8080

HEALTHCHECK --interval=20s --timeout=5s --start-period=35s --retries=3 \
  CMD wget -qO- http://localhost:8080/api/health | grep -q '"status":"UP"' || exit 1

ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
