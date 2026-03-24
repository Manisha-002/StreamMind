package com.sanctum.backend.controller;

import com.sanctum.backend.service.OllamaService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {

    private final OllamaService ollamaService;

    public HealthController(OllamaService ollamaService) {
        this.ollamaService = ollamaService;
    }

    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> health() {
        boolean ollamaUp = ollamaService.isHealthy();
        return ResponseEntity.ok(Map.of(
            "status", "UP",
            "ollama", ollamaUp ? "UP" : "DOWN",
            "model", ollamaService.getModel(),
            "service", "SANCTUM Backend"
        ));
    }
}
