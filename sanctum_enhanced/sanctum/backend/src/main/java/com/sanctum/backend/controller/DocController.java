package com.sanctum.backend.controller;

import com.sanctum.backend.service.OllamaService;
import com.sanctum.backend.service.PdfService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
@RequestMapping("/api/doc")
public class DocController {

    private static final Logger log = LoggerFactory.getLogger(DocController.class);

    private final PdfService pdfService;
    private final OllamaService ollamaService;

    public DocController(PdfService pdfService, OllamaService ollamaService) {
        this.pdfService = pdfService;
        this.ollamaService = ollamaService;
    }

    /**
     * POST /api/doc/upload
     * Accepts: PDF, TXT, MD file
     * Returns: { "text": "extracted text...", "chars": 1234, "filename": "doc.pdf" }
     */
    @PostMapping("/upload")
    public ResponseEntity<Map<String, Object>> uploadDocument(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "No file provided"));
        }

        String filename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "unknown";
        String contentType = file.getContentType() != null ? file.getContentType() : "";
        log.info("Document upload: {} ({}, {} bytes)", filename, contentType, file.getSize());

        try {
            String text;
            if (filename.toLowerCase().endsWith(".pdf") || contentType.contains("pdf")) {
                text = pdfService.extractText(file);
            } else {
                // TXT, MD, and other text files
                text = pdfService.extractTextFromTxt(file);
            }

            if (text.isBlank()) {
                return ResponseEntity.ok(Map.of(
                    "text", "",
                    "chars", 0,
                    "filename", filename,
                    "warning", "No readable text found in this file."
                ));
            }

            return ResponseEntity.ok(Map.of(
                "text", text,
                "chars", text.length(),
                "filename", filename,
                "size", file.getSize()
            ));

        } catch (Exception e) {
            log.error("Document extraction failed: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError()
                    .body(Map.of("error", "Failed to read file: " + e.getMessage()));
        }
    }

    /**
     * POST /api/doc/ask
     * Body: { "docText": "...", "question": "What is the main topic?", "filename": "doc.pdf" }
     * Returns: { "answer": "..." }
     */
    @PostMapping("/ask")
    public ResponseEntity<Map<String, Object>> askDocument(@RequestBody Map<String, String> body) {
        String docText  = body.getOrDefault("docText", "").trim();
        String question = body.getOrDefault("question", "").trim();
        String filename = body.getOrDefault("filename", "document");

        if (docText.isEmpty()) return ResponseEntity.badRequest().body(Map.of("error", "Document text is empty"));
        if (question.isEmpty()) return ResponseEntity.badRequest().body(Map.of("error", "Question is empty"));

        log.info("Doc Q&A — file: {}, question: {}", filename, question);

        String systemPrompt = """
            You are a precise document assistant. Your job is to answer questions based ONLY on the provided document.
            Rules:
            1. Answer only from the document content — do not use outside knowledge.
            2. If the answer is not in the document, say exactly: "This information is not found in the document."
            3. Be concise and accurate.
            4. Quote relevant sections when helpful.
            5. Do not make up or infer information not present.
            """;

        String userMessage = String.format(
            "DOCUMENT: %s\n\n---\n%s\n---\n\nQUESTION: %s\n\nANSWER:",
            filename, docText, question
        );

        String answer = ollamaService.chat(systemPrompt, userMessage, 0.1, 500);

        return ResponseEntity.ok(Map.of("answer", answer));
    }
}
