package com.ailedger.auth.controller;

import com.ailedger.auth.dto.AdminUserResponse;
import com.ailedger.auth.service.AdminUserService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

	private final AdminUserService adminUserService;

	public AdminUserController(AdminUserService adminUserService) {
		this.adminUserService = adminUserService;
	}

	@GetMapping
	public List<AdminUserResponse> listUsers() {
		return adminUserService.listUsers();
	}

	@PostMapping("/{id}/approve")
	public AdminUserResponse approve(@PathVariable Long id) {
		return adminUserService.approveUser(id);
	}

	@PostMapping("/{id}/reject")
	public AdminUserResponse reject(@PathVariable Long id) {
		return adminUserService.rejectUser(id);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		adminUserService.deleteUser(id);
	}
}
