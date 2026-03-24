package com.sanctum.backend.controller;

import com.sanctum.backend.service.OllamaService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/mood")
public class MoodController {

    private static final Logger log = LoggerFactory.getLogger(MoodController.class);

    private final OllamaService ollamaService;
    private final ObjectMapper objectMapper;

    public MoodController(OllamaService ollamaService, ObjectMapper objectMapper) {
        this.ollamaService = ollamaService;
        this.objectMapper = objectMapper;
    }

    /**
     * POST /api/mood/analyze
     * Body: { "text": "I feel really stressed today..." }
     * Returns: { "score": 2, "mood": "Stressed", "emoji": "😔", "insight": "..." }
     */
    @PostMapping("/analyze")
    public ResponseEntity<Map<String, Object>> analyzeMood(@RequestBody Map<String, String> body) {
        String text = body.getOrDefault("text", "").trim();

        if (text.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Text cannot be empty"));
        }

        log.info("Analyzing mood for text: {}", text.substring(0, Math.min(60, text.length())));

        String systemPrompt = """
            You are an empathetic mood analyzer. Analyze the emotional tone of journal entries.
            Always respond with ONLY a valid JSON object — no explanation, no markdown, no extra text.
            The JSON must have exactly these fields:
            {
              "score": <integer 1-5>,
              "mood": "<one word label>",
              "emoji": "<single emoji>",
              "insight": "<one supportive sentence about the emotional state>"
            }
            Score guide: 1=Very distressed/anxious, 2=Low/sad, 3=Neutral/okay, 4=Good/positive, 5=Great/happy.
            """;

        String userMessage = "Journal entry: \"" + text + "\"\n\nRespond with JSON only.";

        String aiResponse = ollamaService.chat(systemPrompt, userMessage, 0.2, 150);

        // Parse JSON from AI response
        Map<String, Object> result = parseJsonFromResponse(aiResponse);

        if (result == null) {
            // Fallback: simple keyword-based analysis
            log.warn("AI JSON parse failed, using keyword fallback. Raw: {}", aiResponse);
            result = keywordFallback(text);
        }

        log.info("Mood result: {}", result);
        return ResponseEntity.ok(result);
    }

    /**
     * Extract JSON object from AI response (handles extra text around JSON).
     */
    private Map<String, Object> parseJsonFromResponse(String response) {
        if (response == null || response.isEmpty()) return null;
        try {
            // Find JSON block: { ... }
            Pattern p = Pattern.compile("\\{[^{}]*\"score\"[^{}]*\\}", Pattern.DOTALL);
            Matcher m = p.matcher(response);
            if (m.find()) {
                String jsonStr = m.group();
                @SuppressWarnings("unchecked")
                Map<String, Object> parsed = objectMapper.readValue(jsonStr, Map.class);
                // Validate required fields
                if (parsed.containsKey("score") && parsed.containsKey("mood")
                        && parsed.containsKey("emoji") && parsed.containsKey("insight")) {
                    // Ensure score is int 1-5
                    int score = ((Number) parsed.get("score")).intValue();
                    score = Math.max(1, Math.min(5, score));
                    parsed.put("score", score);
                    return parsed;
                }
            }
        } catch (Exception e) {
            log.warn("JSON parse error: {}", e.getMessage());
        }
        return null;
    }

    /**
     * Simple keyword-based fallback when AI response can't be parsed.
     */
    private Map<String, Object> keywordFallback(String text) {
        String lower = text.toLowerCase();

        String[] veryPos = {"amazing","fantastic","wonderful","ecstatic","thrilled","overjoyed","elated"};
        String[] pos     = {"happy","good","great","excited","love","joy","calm","peaceful","grateful","content","glad"};
        String[] neg     = {"sad","bad","upset","unhappy","disappointed","tired","bored","lonely","confused"};
        String[] veryNeg = {"terrible","awful","horrible","anxious","stressed","depressed","angry","furious","hopeless","overwhelmed","panic","fear","hate"};

        double score = 3.0;
        for (String w : veryPos) if (lower.contains(w)) score += 1.2;
        for (String w : pos)     if (lower.contains(w)) score += 0.7;
        for (String w : neg)     if (lower.contains(w)) score -= 0.7;
        for (String w : veryNeg) if (lower.contains(w)) score -= 1.2;
        score = Math.max(1, Math.min(5, Math.round(score)));

        int s = (int) score;
        Map<String, Object> result = new HashMap<>();
        result.put("score", s);
        switch (s) {
            case 5 -> { result.put("mood", "Great");   result.put("emoji", "😄"); result.put("insight", "You seem to be in a wonderful place right now — cherish this feeling!"); }
            case 4 -> { result.put("mood", "Good");    result.put("emoji", "🙂"); result.put("insight", "You're doing well — positive energy shows in your words."); }
            case 3 -> { result.put("mood", "Neutral"); result.put("emoji", "😐"); result.put("insight", "It's okay to have a calm, ordinary day — balance is healthy."); }
            case 2 -> { result.put("mood", "Low");     result.put("emoji", "😔"); result.put("insight", "It sounds like a tough moment — be gentle with yourself today."); }
            default -> { result.put("mood", "Anxious"); result.put("emoji", "😰"); result.put("insight", "You seem to be going through something hard — remember this feeling will pass."); }
        }
        return result;
    }
}
