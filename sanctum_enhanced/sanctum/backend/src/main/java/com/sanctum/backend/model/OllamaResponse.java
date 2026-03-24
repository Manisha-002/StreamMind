package com.sanctum.backend.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public class OllamaResponse {

    @JsonProperty("message")
    private Message message;

    @JsonProperty("done")
    private boolean done;

    @JsonProperty("error")
    private String error;

    public Message getMessage() { return message; }
    public void setMessage(Message message) { this.message = message; }
    public boolean isDone() { return done; }
    public void setDone(boolean done) { this.done = done; }
    public String getError() { return error; }
    public void setError(String error) { this.error = error; }

    public String getContent() {
        return (message != null) ? message.getContent() : "";
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Message {
        @JsonProperty("content")
        private String content;
        @JsonProperty("role")
        private String role;

        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }
    }
}
