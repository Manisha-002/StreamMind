package com.sanctum.backend.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

public class OllamaRequest {

    @JsonProperty("model")
    private String model;

    @JsonProperty("messages")
    private List<Message> messages;

    @JsonProperty("stream")
    private boolean stream = false;

    @JsonProperty("options")
    private Options options;

    public OllamaRequest() {}

    public OllamaRequest(String model, List<Message> messages) {
        this.model = model;
        this.messages = messages;
        this.stream = false;
        this.options = new Options(0.3, 512);
    }

    public OllamaRequest(String model, List<Message> messages, double temperature, int maxTokens) {
        this.model = model;
        this.messages = messages;
        this.stream = false;
        this.options = new Options(temperature, maxTokens);
    }

    // Getters & Setters
    public String getModel() { return model; }
    public void setModel(String model) { this.model = model; }
    public List<Message> getMessages() { return messages; }
    public void setMessages(List<Message> messages) { this.messages = messages; }
    public boolean isStream() { return stream; }
    public void setStream(boolean stream) { this.stream = stream; }
    public Options getOptions() { return options; }
    public void setOptions(Options options) { this.options = options; }

    public static class Message {
        @JsonProperty("role")
        private String role;
        @JsonProperty("content")
        private String content;

        public Message() {}
        public Message(String role, String content) {
            this.role = role;
            this.content = content;
        }

        public String getRole() { return role; }
        public void setRole(String role) { this.role = role; }
        public String getContent() { return content; }
        public void setContent(String content) { this.content = content; }
    }

    public static class Options {
        @JsonProperty("temperature")
        private double temperature;
        @JsonProperty("num_predict")
        private int numPredict;

        public Options() {}
        public Options(double temperature, int numPredict) {
            this.temperature = temperature;
            this.numPredict = numPredict;
        }

        public double getTemperature() { return temperature; }
        public void setTemperature(double temperature) { this.temperature = temperature; }
        public int getNumPredict() { return numPredict; }
        public void setNumPredict(int numPredict) { this.numPredict = numPredict; }
    }
}
