package com.sanctum.backend.controller;

import com.sanctum.backend.service.OllamaService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/recap")
public class RecapController {

    private static final Logger log = LoggerFactory.getLogger(RecapController.class);
    private final OllamaService ollamaService;

    public RecapController(OllamaService ollamaService) {
        this.ollamaService = ollamaService;
    }

    /**
     * POST /api/recap/generate
     * Body: {
     *   "messages": [{"role":"user","content":"..."}],
     *   "moodEntries": [{"mood":"Good","score":4,"text":"..."}]
     * }
     * Returns: { "recap": "..." }
     */
    @PostMapping("/generate")
    public ResponseEntity<Map<String, Object>> generateRecap(@RequestBody Map<String, Object> body) {

        @SuppressWarnings("unchecked")
        List<Map<String, String>> messages = (List<Map<String, String>>) body.getOrDefault("messages", List.of());

        @SuppressWarnings("unchecked")
        List<Map<String, Object>> moodEntries = (List<Map<String, Object>>) body.getOrDefault("moodEntries", List.of());

        log.info("Generating recap: {} messages, {} mood entries", messages.size(), moodEntries.size());

        if (messages.isEmpty() && moodEntries.isEmpty()) {
            return ResponseEntity.ok(Map.of("recap", "Nothing to recap yet — start chatting or log your mood first!"));
        }

        // Build conversation summary (last 20 user messages)
        StringBuilder chatSummary = new StringBuilder();
        messages.stream()
                .filter(m -> "user".equals(m.get("role")))
                .limit(20)
                .forEach(m -> {
                    String content = m.getOrDefault("content", "");
                    if (!content.startsWith("🎤")) { // skip empty voice placeholders
                        chatSummary.append("- ").append(content, 0, Math.min(120, content.length())).append("\n");
                    }
                });

        // Build mood summary
        StringBuilder moodSummary = new StringBuilder();
        moodEntries.stream().limit(7).forEach(e -> {
            String emoji   = (String) e.getOrDefault("emoji", "");
            String mood    = (String) e.getOrDefault("mood", "");
            String text    = (String) e.getOrDefault("text", "");
            double score   = ((Number) e.getOrDefault("score", 3)).doubleValue();
            moodSummary.append(String.format("%s %s (%.0f/5)", emoji, mood, score));
            if (!text.isEmpty()) moodSummary.append(": \"").append(text, 0, Math.min(80, text.length())).append("\"");
            moodSummary.append("\n");
        });

        String systemPrompt = """
            You are SANCTUM, a warm and insightful personal AI assistant.
            Generate a thoughtful, personal recap based on the user's recent activity.
            Be supportive, empathetic, and concise (4-6 sentences).
            Structure: (1) Key topics/themes from conversations, (2) Emotional pattern observed, (3) One encouraging observation.
            Write in second person ("You discussed...", "Your mood shows...").
            Do not be generic — reference specific details from the data.
            """;

        String userMessage = String.format("""
            RECENT CONVERSATIONS (what I asked about):
            %s
            
            MOOD ENTRIES (recent feelings):
            %s
            
            Please write my personal recap.
            """,
            chatSummary.isEmpty() ? "No conversations yet." : chatSummary,
            moodSummary.isEmpty() ? "No mood entries yet." : moodSummary
        );

        String recap = ollamaService.chat(systemPrompt, userMessage, 0.6, 400);
        return ResponseEntity.ok(Map.of("recap", recap));
    }
}
