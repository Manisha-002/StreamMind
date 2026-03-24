package com.sanctum.backend.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sanctum.backend.model.OllamaRequest;
import com.sanctum.backend.model.OllamaResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;
import org.springframework.web.reactive.function.client.WebClientResponseException;

import java.util.List;

@Service
public class OllamaService {

    private static final Logger log = LoggerFactory.getLogger(OllamaService.class);

    private final WebClient webClient;
    private final ObjectMapper objectMapper;

    @Value("${ollama.model:llama3.2:3b}")
    private String model;

    public OllamaService(
            @Value("${ollama.base-url:http://localhost:11434}") String baseUrl,
            ObjectMapper objectMapper) {
        this.webClient = WebClient.builder()
                .baseUrl(baseUrl)
                .codecs(c -> c.defaultCodecs().maxInMemorySize(10 * 1024 * 1024))
                .build();
        this.objectMapper = objectMapper;
        log.info("OllamaService initialized. Base URL: {}", baseUrl);
    }

    public String chat(String systemPrompt, String userMessage) {
        return chat(systemPrompt, userMessage, 0.3, 600);
    }

    public String chat(String systemPrompt, String userMessage, double temperature, int maxTokens) {
        try {
            var messages = List.of(
                new OllamaRequest.Message("system", systemPrompt),
                new OllamaRequest.Message("user", userMessage)
            );
            var request = new OllamaRequest(model, messages, temperature, maxTokens);

            log.info("POST /api/chat  model={}  msg_preview={}",
                model, userMessage.substring(0, Math.min(80, userMessage.length())));

            OllamaResponse response = webClient.post()
                    .uri("/api/chat")           // <-- correct endpoint
                    .contentType(MediaType.APPLICATION_JSON)
                    .bodyValue(request)
                    .retrieve()
                    .bodyToMono(OllamaResponse.class)
                    .block();

            if (response == null) return "No response from Ollama.";
            if (response.getError() != null) {
                log.error("Ollama returned error: {}", response.getError());
                return "AI error: " + response.getError();
            }

            String content = response.getContent();
            log.info("Ollama OK  response_preview={}",
                content.substring(0, Math.min(120, content.length())));
            return content;

        } catch (WebClientResponseException e) {
            log.error("Ollama HTTP error: {} {}  body={}",
                e.getStatusCode(), e.getMessage(), e.getResponseBodyAsString());
            if (e.getStatusCode().value() == 404) {
                return "Ollama model not found. Run this command first:\n  ollama pull " + model;
            }
            return "Ollama error (" + e.getStatusCode() + "): " + e.getMessage();

        } catch (Exception e) {
            log.error("Ollama call failed: {}", e.getMessage());
            if (e.getMessage() != null && e.getMessage().contains("Connection refused")) {
                return "Ollama is not running. Start it with:\n  ollama serve";
            }
            return "AI model unavailable: " + e.getMessage();
        }
    }

    public boolean isHealthy() {
        try {
            String result = webClient.get()
                    .uri("/api/tags")
                    .retrieve()
                    .bodyToMono(String.class)
                    .block();
            return result != null && !result.isEmpty();
        } catch (Exception e) {
            log.warn("Ollama health check failed: {}", e.getMessage());
            return false;
        }
    }

    public String getModel() { return model; }
}
