"""
SANCTUM Whisper Microservice
A lightweight Flask HTTP API around openai-whisper.
Spring Boot calls POST /transcribe with an audio file,
this service returns the transcribed text as JSON.
"""

import os
import tempfile
import logging
from flask import Flask, request, jsonify
import whisper

# ── Logging ────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s"
)
log = logging.getLogger(__name__)

# ── Load Whisper model at startup ──────────────────────────────────
MODEL_NAME = os.environ.get("WHISPER_MODEL", "base")
log.info(f"Loading Whisper model: {MODEL_NAME}")
model = whisper.load_model(MODEL_NAME)
log.info(f"Whisper model '{MODEL_NAME}' loaded and ready")

# ── Flask app ──────────────────────────────────────────────────────
app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 50 * 1024 * 1024  # 50MB max upload


@app.route("/health", methods=["GET"])
def health():
    """Health check — used by Docker healthcheck and Spring Boot status endpoint."""
    return jsonify({
        "status": "UP",
        "model": MODEL_NAME,
        "service": "whisper"
    })


@app.route("/transcribe", methods=["POST"])
def transcribe():
    """
    POST /transcribe
    Body: multipart/form-data with field 'audio' (webm/wav/mp3/ogg)
    Returns: { "transcript": "...", "language": "en", "duration": 3.5 }
    """
    if "audio" not in request.files:
        return jsonify({"error": "No audio file provided. Use field name 'audio'"}), 400

    audio_file = request.files["audio"]

    if audio_file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    log.info(f"Received audio: {audio_file.filename}, "
             f"content-type: {audio_file.content_type}, "
             f"size: {request.content_length} bytes")

    # Save to temp file — whisper needs a file path
    suffix = _get_suffix(audio_file.filename, audio_file.content_type)
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp_path = tmp.name
        audio_file.save(tmp_path)
        log.info(f"Saved audio to temp file: {tmp_path}")

    try:
        # Run Whisper transcription
        log.info("Starting transcription...")
        result = model.transcribe(
            tmp_path,
            language="en",          # force English for speed
            fp16=False,             # CPU-compatible
            verbose=False,
        )

        transcript = result.get("text", "").strip()
        language = result.get("language", "en")

        # Calculate duration from segments if available
        segments = result.get("segments", [])
        duration = segments[-1]["end"] if segments else 0.0

        log.info(f"Transcription complete: '{transcript[:100]}...' "
                 f"({len(transcript)} chars, {duration:.1f}s)")

        if not transcript:
            return jsonify({
                "transcript": "",
                "message": "No speech detected. Please speak clearly and try again."
            })

        return jsonify({
            "transcript": transcript,
            "language": language,
            "duration": round(duration, 2),
            "model": MODEL_NAME,
        })

    except Exception as e:
        log.error(f"Transcription failed: {e}", exc_info=True)
        return jsonify({"error": f"Transcription failed: {str(e)}"}), 500

    finally:
        # Always clean up temp file
        try:
            os.unlink(tmp_path)
        except Exception:
            pass


def _get_suffix(filename: str, content_type: str) -> str:
    """Determine file extension from filename or content-type."""
    if filename and "." in filename:
        return "." + filename.rsplit(".", 1)[-1]
    type_map = {
        "audio/webm": ".webm",
        "audio/ogg": ".ogg",
        "audio/wav": ".wav",
        "audio/mpeg": ".mp3",
        "audio/mp4": ".mp4",
    }
    return type_map.get(content_type, ".webm")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 9000))
    log.info(f"Starting Whisper service on port {port}")
    app.run(host="0.0.0.0", port=port, debug=False)
