package com.ailedger;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class AiLedgerApplication {

	public static void main(String[] args) {
		SpringApplication.run(AiLedgerApplication.class, args);
	}
}
