package com.sanctum.backend.controller;

import com.sanctum.backend.websocket.CodeMonitorHandler;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/code-monitor")
public class CodeMonitorController {

    private final CodeMonitorHandler handler;

    public CodeMonitorController(CodeMonitorHandler handler) {
        this.handler = handler;
    }

    @GetMapping("/status")
    public ResponseEntity<Map<String, Object>> status() {
        return ResponseEntity.ok(Map.of(
            "status", "UP",
            "connectedClients", handler.getConnectedCount(),
            "websocketUrl", "ws://localhost:8080/ws/code-monitor",
            "service", "SANCTUM Code Monitor"
        ));
    }
}
