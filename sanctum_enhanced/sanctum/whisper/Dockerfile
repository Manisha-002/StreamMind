# Whisper transcription microservice
# Runs a lightweight HTTP API around openai-whisper
FROM python:3.11-slim

WORKDIR /app

# Install system deps: ffmpeg for audio conversion
RUN apt-get update && apt-get install -y \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install Python deps
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy app
COPY server.py .

# Pre-download the whisper base model at build time
# so the first request doesn't have to wait
RUN python -c "import whisper; whisper.load_model('base')"

EXPOSE 9000

HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
    CMD curl -f http://localhost:9000/health || exit 1

CMD ["python", "server.py"]
