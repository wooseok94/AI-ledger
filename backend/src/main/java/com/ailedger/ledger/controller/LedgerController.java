package com.ailedger.ledger.controller;

import com.ailedger.ledger.domain.StatsPeriod;
import com.ailedger.ledger.dto.CreateLedgerEntriesRequest;
import com.ailedger.ledger.dto.LedgerEntryResponse;
import com.ailedger.ledger.dto.MonthlySummaryResponse;
import com.ailedger.ledger.dto.ParseLedgerRequest;
import com.ailedger.ledger.dto.ParseLedgerResponse;
import com.ailedger.ledger.dto.UpdateLedgerEntryRequest;
import com.ailedger.ledger.service.LedgerService;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ledger")
public class LedgerController {

	private final LedgerService ledgerService;

	public LedgerController(LedgerService ledgerService) {
		this.ledgerService = ledgerService;
	}

	@PostMapping("/parse")
	public ParseLedgerResponse parse(@Valid @RequestBody ParseLedgerRequest request) {
		return ledgerService.parseNaturalLanguage(request);
	}

	@PostMapping("/entries")
	@ResponseStatus(HttpStatus.CREATED)
	public List<LedgerEntryResponse> createEntries(@Valid @RequestBody CreateLedgerEntriesRequest request) {
		return ledgerService.createEntries(request);
	}

	@GetMapping("/entries")
	public List<LedgerEntryResponse> getEntries(
			@RequestParam(defaultValue = "MONTHLY") StatsPeriod period,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
			@RequestParam(required = false) Integer year,
			@RequestParam(required = false) Integer month) {
		return ledgerService.getEntries(period, date, year, month);
	}

	@PatchMapping("/entries/{id}")
	public LedgerEntryResponse updateEntry(
			@PathVariable Long id,
			@Valid @RequestBody UpdateLedgerEntryRequest request) {
		return ledgerService.updateEntry(id, request);
	}

	@DeleteMapping("/entries/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteEntry(@PathVariable Long id) {
		ledgerService.deleteEntry(id);
	}

	@GetMapping("/summary")
	public MonthlySummaryResponse getSummary(
			@RequestParam(defaultValue = "MONTHLY") StatsPeriod period,
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
			@RequestParam(required = false) Integer year,
			@RequestParam(required = false) Integer month) {
		return ledgerService.getSummary(period, date, year, month);
	}
}
