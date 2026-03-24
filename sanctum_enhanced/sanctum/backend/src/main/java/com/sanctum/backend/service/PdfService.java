package com.sanctum.backend.service;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;

@Service
public class PdfService {

    private static final Logger log = LoggerFactory.getLogger(PdfService.class);
    private static final int MAX_CHARS = 8000; // Keep context manageable for LLM

    /**
     * Extract text from uploaded PDF using Apache PDFBox — 100% offline, no CDN.
     */
    public String extractText(MultipartFile file) throws IOException {
        log.info("Extracting text from PDF: {} ({} bytes)", file.getOriginalFilename(), file.getSize());

        try (InputStream is = file.getInputStream();
             PDDocument doc = PDDocument.load(is)) {

            int pages = doc.getNumberOfPages();
            log.info("PDF has {} pages", pages);

            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);

            // Extract all text
            String fullText = stripper.getText(doc).trim();

            // Truncate if too long, but keep meaningful content
            if (fullText.length() > MAX_CHARS) {
                log.info("Truncating PDF text from {} to {} chars", fullText.length(), MAX_CHARS);
                fullText = fullText.substring(0, MAX_CHARS) + "\n...[truncated]";
            }

            log.info("Extracted {} chars from PDF", fullText.length());
            return fullText;
        }
    }

    /**
     * Extract text from a plain text file.
     */
    public String extractTextFromTxt(MultipartFile file) throws IOException {
        String text = new String(file.getBytes()).trim();
        if (text.length() > MAX_CHARS) {
            text = text.substring(0, MAX_CHARS) + "\n...[truncated]";
        }
        return text;
    }
}
