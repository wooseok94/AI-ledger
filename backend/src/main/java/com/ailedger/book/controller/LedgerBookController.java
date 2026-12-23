package com.ailedger.book.controller;

import com.ailedger.book.dto.CreateBookRequest;
import com.ailedger.book.dto.JoinBookRequest;
import com.ailedger.book.dto.LedgerBookResponse;
import com.ailedger.book.service.LedgerBookService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/books")
public class LedgerBookController {

	private final LedgerBookService bookService;

	public LedgerBookController(LedgerBookService bookService) {
		this.bookService = bookService;
	}

	@GetMapping
	public List<LedgerBookResponse> getMyBooks() {
		return bookService.getMyBooks();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public LedgerBookResponse createBook(@Valid @RequestBody CreateBookRequest request) {
		return bookService.createBook(request);
	}

	@PostMapping("/join")
	public LedgerBookResponse joinBook(@Valid @RequestBody JoinBookRequest request) {
		return bookService.joinBook(request);
	}

	@PostMapping("/{id}/activate")
	public List<LedgerBookResponse> activateBook(@PathVariable Long id) {
		return bookService.activateBook(id);
	}

	@PatchMapping("/{id}")
	public LedgerBookResponse renameBook(
			@PathVariable Long id,
			@Valid @RequestBody CreateBookRequest request) {
		return bookService.renameBook(id, request);
	}

	@PostMapping("/{id}/regenerate-invite")
	public LedgerBookResponse regenerateInvite(@PathVariable Long id) {
		return bookService.regenerateInviteCode(id);
	}
}
