package com.ailedger.card.controller;

import com.ailedger.card.dto.CardResponse;
import com.ailedger.card.dto.CreateCardRequest;
import com.ailedger.card.dto.CreditCardBillResponse;
import com.ailedger.card.dto.PayCreditCardBillRequest;
import com.ailedger.card.dto.UpdateCardRequest;
import com.ailedger.card.service.CardService;
import jakarta.validation.Valid;
import java.util.List;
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
@RequestMapping("/api/cards")
public class CardController {

	private final CardService cardService;

	public CardController(CardService cardService) {
		this.cardService = cardService;
	}

	@GetMapping
	public List<CardResponse> getAll() {
		return cardService.getAll();
	}

	@GetMapping("/bills")
	public List<CreditCardBillResponse> getMonthlyBills(
			@RequestParam(required = false) Integer year,
			@RequestParam(required = false) Integer month) {
		return cardService.getMonthlyBills(year, month);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public CardResponse create(@Valid @RequestBody CreateCardRequest request) {
		return cardService.create(request);
	}

	@PatchMapping("/{id}")
	public CardResponse update(@PathVariable Long id, @Valid @RequestBody UpdateCardRequest request) {
		return cardService.update(id, request);
	}

	@PostMapping("/{id}/pay")
	public CreditCardBillResponse payBill(
			@PathVariable Long id,
			@Valid @RequestBody PayCreditCardBillRequest request) {
		return cardService.payBill(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		cardService.delete(id);
	}
}
