package com.sanctum.backend.websocket;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sanctum.backend.service.OllamaService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.io.IOException;
import java.util.Map;
import java.util.concurrent.*;

/**
 * WebSocket handler for real-time code monitoring.
 * - Accepts code from browser editor OR VS Code extension
 * - Debounces 800ms so we don't call AI on every single keystroke
 * - Calls Ollama to analyze code
 * - Broadcasts results back to ALL connected clients (browser + VS Code)
 */
@Component
public class CodeMonitorHandler extends TextWebSocketHandler {

    private static final Logger log = LoggerFactory.getLogger(CodeMonitorHandler.class);

    // All connected sessions: sessionId -> WebSocketSession
    private final Map<String, WebSocketSession> sessions = new ConcurrentHashMap<>();

    // Per-session debounce timers
    private final Map<String, ScheduledFuture<?>> debounceTimers = new ConcurrentHashMap<>();

    private final ScheduledExecutorService scheduler = Executors.newScheduledThreadPool(4);
    private final ObjectMapper mapper;
    private final OllamaService ollamaService;

    public CodeMonitorHandler(ObjectMapper mapper, OllamaService ollamaService) {
        this.mapper = mapper;
        this.ollamaService = ollamaService;
    }

    // ── Connection lifecycle ─────────────────────────────────────────────────

    @Override
    public void afterConnectionEstablished(WebSocketSession session) {
        sessions.put(session.getId(), session);
        String clientType = getClientType(session);
        log.info("Client connected: {} type={} total={}", session.getId(), clientType, sessions.size());

        // Send welcome message
        sendToSession(session, buildJson("connected", Map.of(
            "sessionId", session.getId(),
            "message", "SANCTUM Code Monitor connected",
            "totalClients", sessions.size()
        )));
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        sessions.remove(session.getId());
        cancelDebounce(session.getId());
        log.info("Client disconnected: {} total={}", session.getId(), sessions.size());
    }

    @Override
    public void handleTransportError(WebSocketSession session, Throwable ex) {
        log.error("WebSocket error session={}: {}", session.getId(), ex.getMessage());
        sessions.remove(session.getId());
        cancelDebounce(session.getId());
    }

    // ── Message handling ─────────────────────────────────────────────────────

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) {
        try {
            JsonNode msg = mapper.readTree(message.getPayload());
            String type = msg.path("type").asText();

            switch (type) {
                case "code_update" -> handleCodeUpdate(session, msg);
                case "ping"        -> sendToSession(session, buildJson("pong", Map.of("ts", System.currentTimeMillis())));
                case "identify"    -> handleIdentify(session, msg);
                default            -> log.warn("Unknown message type: {}", type);
            }

        } catch (Exception e) {
            log.error("Message parse error: {}", e.getMessage());
            sendToSession(session, buildJson("error", Map.of("message", "Invalid message format")));
        }
    }

    /**
     * Identify message — client says who it is (browser / vscode)
     */
    private void handleIdentify(WebSocketSession session, JsonNode msg) {
        String clientType = msg.path("client").asText("browser");
        session.getAttributes().put("clientType", clientType);
        log.info("Session {} identified as: {}", session.getId(), clientType);
        sendToSession(session, buildJson("identified", Map.of("client", clientType)));
    }

    /**
     * Code update — debounce 800ms then analyze
     */
    private void handleCodeUpdate(WebSocketSession session, JsonNode msg) {
        String code     = msg.path("code").asText();
        String language = msg.path("language").asText("unknown");
        String filename = msg.path("filename").asText("untitled");
        int    cursorLine = msg.path("cursorLine").asInt(0);

        if (code.isBlank()) return;

        // Cancel previous debounce timer for this session
        cancelDebounce(session.getId());

        // Send "analyzing" indicator immediately
        sendToSession(session, buildJson("analyzing", Map.of(
            "filename", filename,
            "lines", code.split("\n").length
        )));

        // Debounce: wait 800ms after last keystroke before calling AI
        ScheduledFuture<?> timer = scheduler.schedule(() -> {
            analyzeCode(session, code, language, filename, cursorLine);
        }, 800, TimeUnit.MILLISECONDS);

        debounceTimers.put(session.getId(), timer);
    }

    // ── AI Analysis ──────────────────────────────────────────────────────────

    private void analyzeCode(WebSocketSession session, String code,
                              String language, String filename, int cursorLine) {
        try {
            log.info("Analyzing code: {} lang={} lines={}", filename, language, code.split("\n").length);

            String systemPrompt = """
                You are an expert code reviewer and real-time AI coding assistant inside SANCTUM.
                Analyze the given code and return ONLY a valid JSON object — no extra text, no markdown.
                
                JSON format:
                {
                  "summary": "one sentence overall assessment",
                  "score": <integer 0-100, code quality score>,
                  "issues": [
                    {
                      "line": <line number, integer>,
                      "severity": "error|warning|info",
                      "message": "clear description of the issue",
                      "suggestion": "how to fix it"
                    }
                  ],
                  "quickFixes": ["fix suggestion 1", "fix suggestion 2"],
                  "hasErrors": <true|false>
                }
                
                Severity rules:
                - "error": syntax errors, null pointer risks, compilation errors, undefined variables
                - "warning": bad practices, potential bugs, performance issues, unused variables
                - "info": style suggestions, improvements, best practices
                
                Return maximum 8 issues. Focus on the most important ones.
                If code is clean, return empty issues array and score 90+.
                """;

            // Truncate very long code
            String codeToAnalyze = code.length() > 3000
                ? code.substring(0, 3000) + "\n// ... [truncated]"
                : code;

            String userMessage = String.format(
                "Language: %s\nFile: %s\nCursor at line: %d\n\nCODE:\n```%s\n%s\n```\n\nRespond with JSON only.",
                language, filename, cursorLine, language, codeToAnalyze
            );

            String aiResponse = ollamaService.chat(systemPrompt, userMessage, 0.1, 600);

            // Parse AI JSON response
            ObjectNode result = parseAnalysisResponse(aiResponse, code);

            // Add metadata
            result.put("filename", filename);
            result.put("language", language);
            result.put("analyzedAt", System.currentTimeMillis());
            result.put("linesAnalyzed", code.split("\n").length);

            // Build final message
            ObjectNode finalMsg = mapper.createObjectNode();
            finalMsg.put("type", "analysis_result");
            finalMsg.set("data", result);

            // Broadcast to ALL connected clients (browser panel + VS Code)
            broadcastToAll(finalMsg.toString());

            log.info("Analysis done: {} issues found, score={}",
                result.path("issues").size(), result.path("score").asInt());

        } catch (Exception e) {
            log.error("Analysis failed: {}", e.getMessage());
            sendToSession(session, buildJson("error", Map.of(
                "message", "Analysis failed: " + e.getMessage()
            )));
        }
    }

    /**
     * Parse AI JSON response — handles extra text around JSON
     */
    private ObjectNode parseAnalysisResponse(String aiResponse, String code) {
        try {
            // Find JSON block
            int start = aiResponse.indexOf('{');
            int end   = aiResponse.lastIndexOf('}');
            if (start >= 0 && end > start) {
                String jsonStr = aiResponse.substring(start, end + 1);
                JsonNode parsed = mapper.readTree(jsonStr);
                if (parsed.has("issues") && parsed.has("score")) {
                    return (ObjectNode) parsed;
                }
            }
        } catch (Exception e) {
            log.warn("Could not parse AI JSON: {}", e.getMessage());
        }

        // Fallback: basic static analysis
        return buildFallbackAnalysis(code);
    }

    /**
     * Fallback analysis using simple pattern matching (no AI needed)
     */
    private ObjectNode buildFallbackAnalysis(String code) {
        ObjectNode result = mapper.createObjectNode();
        ArrayNode issues  = mapper.createArrayNode();
        String[] lines    = code.split("\n");
        int errorCount = 0;

        for (int i = 0; i < lines.length; i++) {
            String line = lines[i];
            String trimmed = line.trim();
            int lineNum = i + 1;

            // Common issues
            if (trimmed.contains("TODO") || trimmed.contains("FIXME")) {
                ObjectNode issue = mapper.createObjectNode();
                issue.put("line", lineNum);
                issue.put("severity", "info");
                issue.put("message", "TODO/FIXME comment found");
                issue.put("suggestion", "Resolve this before production");
                issues.add(issue);
            }
            if (trimmed.startsWith("//") && trimmed.contains("console.log")) {
                ObjectNode issue = mapper.createObjectNode();
                issue.put("line", lineNum);
                issue.put("severity", "warning");
                issue.put("message", "Commented-out console.log found");
                issue.put("suggestion", "Remove debug statements before committing");
                issues.add(issue);
            }
            if (line.length() > 120) {
                ObjectNode issue = mapper.createObjectNode();
                issue.put("line", lineNum);
                issue.put("severity", "info");
                issue.put("message", "Line too long (" + line.length() + " chars)");
                issue.put("suggestion", "Break into multiple lines for readability");
                issues.add(issue);
            }
            if (trimmed.matches(".*\\bvar\\b.*=.*")) {
                ObjectNode issue = mapper.createObjectNode();
                issue.put("line", lineNum);
                issue.put("severity", "warning");
                issue.put("message", "Using 'var' instead of 'let'/'const'");
                issue.put("suggestion", "Use const for constants, let for variables");
                issues.add(issue);
            }
        }

        int score = Math.max(50, 100 - (errorCount * 20) - (issues.size() * 5));
        result.put("summary", "Static analysis complete — " + issues.size() + " issue(s) found");
        result.put("score", score);
        result.set("issues", issues);
        result.put("hasErrors", errorCount > 0);
        ArrayNode fixes = mapper.createArrayNode();
        fixes.add("Review flagged lines above");
        result.set("quickFixes", fixes);
        return result;
    }

    // ── Helpers ──────────────────────────────────────────────────────────────

    private void broadcastToAll(String message) {
        sessions.values().forEach(s -> sendToSession(s, message));
    }

    private void sendToSession(WebSocketSession session, String message) {
        try {
            if (session.isOpen()) {
                synchronized (session) {
                    session.sendMessage(new TextMessage(message));
                }
            }
        } catch (IOException e) {
            log.error("Send error to {}: {}", session.getId(), e.getMessage());
        }
    }

    private void sendToSession(WebSocketSession session, ObjectNode json) {
        sendToSession(session, json.toString());
    }

    private void cancelDebounce(String sessionId) {
        ScheduledFuture<?> timer = debounceTimers.remove(sessionId);
        if (timer != null) timer.cancel(false);
    }

    private String getClientType(WebSocketSession session) {
        Object t = session.getAttributes().get("clientType");
        return t != null ? t.toString() : "browser";
    }

    private ObjectNode buildJson(String type, Map<String, Object> data) {
        ObjectNode node = mapper.createObjectNode();
        node.put("type", type);
        ObjectNode dataNode = mapper.createObjectNode();
        data.forEach((k, v) -> {
            if (v instanceof String)  dataNode.put(k, (String) v);
            else if (v instanceof Integer) dataNode.put(k, (Integer) v);
            else if (v instanceof Long)    dataNode.put(k, (Long) v);
            else if (v instanceof Boolean) dataNode.put(k, (Boolean) v);
            else dataNode.put(k, v.toString());
        });
        node.set("data", dataNode);
        return node;
    }

    public int getConnectedCount() { return sessions.size(); }
}
