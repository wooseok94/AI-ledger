package com.ailedger.asset.controller;

import com.ailedger.asset.dto.AssetOverviewResponse;
import com.ailedger.asset.dto.AssetResponse;
import com.ailedger.asset.dto.AssetTimelineResponse;
import com.ailedger.asset.dto.CreateAssetRequest;
import com.ailedger.asset.dto.UpdateAssetRequest;
import com.ailedger.asset.service.AssetService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/assets")
public class AssetController {

	private final AssetService assetService;

	public AssetController(AssetService assetService) {
		this.assetService = assetService;
	}

	@GetMapping
	public AssetOverviewResponse getOverview() {
		return assetService.getOverview();
	}

	@GetMapping("/{id}/timeline")
	public AssetTimelineResponse getTimeline(@PathVariable Long id) {
		return assetService.getTimeline(id);
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public AssetResponse create(@Valid @RequestBody CreateAssetRequest request) {
		return assetService.create(request);
	}

	@PatchMapping("/{id}")
	public AssetResponse update(@PathVariable Long id, @Valid @RequestBody UpdateAssetRequest request) {
		return assetService.update(id, request);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id) {
		assetService.delete(id);
	}
}
