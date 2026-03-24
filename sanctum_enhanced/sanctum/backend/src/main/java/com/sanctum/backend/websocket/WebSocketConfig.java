package com.sanctum.backend.websocket;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.socket.config.annotation.EnableWebSocket;
import org.springframework.web.socket.config.annotation.WebSocketConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketHandlerRegistry;

@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    private final CodeMonitorHandler codeMonitorHandler;

    public WebSocketConfig(CodeMonitorHandler codeMonitorHandler) {
        this.codeMonitorHandler = codeMonitorHandler;
    }

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(codeMonitorHandler, "/ws/code-monitor")
                .setAllowedOrigins("*"); // Allow VS Code ext + browser
    }
}
