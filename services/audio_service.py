"""Utilities for generating and resolving English, Telugu, and Hindi audio assets."""

import hashlib
import os
import re
import subprocess
import threading
import time

from config import AUDIO_DIR, BASE_DIR
from logger_config import logger

_TTS_TIMEOUT_SECONDS = 15.0
_STATIC_DIR = os.path.realpath(os.path.join(BASE_DIR, "static"))


def _sanitize_scheme_slug(scheme_name: str) -> str:
    """Return a filesystem-safe identifier for scheme audio filenames."""
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", scheme_name).strip("_")
    return cleaned[:60] or "scheme"


def _to_static_rel_path(abs_path: str) -> str:
    """Convert an absolute path inside static/ to a forward-slash relative path."""
    return os.path.relpath(abs_path, os.path.join(BASE_DIR, "static")).replace("\\", "/")


def get_relative_audio_path(static_path: str | None) -> str | None:
    """Return a static-relative path for an existing audio file, or None if invalid."""
    if not static_path:
        return None
    normalized = static_path.replace("\\", "/").lstrip("/")
    abs_path = os.path.join(BASE_DIR, normalized)
    real_path = os.path.realpath(abs_path)
    if not (real_path == _STATIC_DIR or real_path.startswith(_STATIC_DIR + os.sep)):
        logger.warning("Blocked audio path outside static directory: '%s'", static_path)
        return None
    if os.path.isfile(abs_path) and os.path.getsize(abs_path) > 0:
        logger.info("Reusing existing audio: static_path='%s'", normalized)
        return normalized.removeprefix("static/")
    return None


def _audio_filename(
    telugu_data: dict[str, str],
    scheme_name: str,
    static_path: str | None = None,
) -> str:
    if static_path:
        return os.path.join(BASE_DIR, static_path.replace("\\", "/").lstrip("/"))
    voice_text_str = voice_text(telugu_data, scheme_name)
    safe_hash = hashlib.sha256(voice_text_str.encode("utf-8")).hexdigest()
    scheme_safe = _sanitize_scheme_slug(scheme_name)
    return os.path.join(AUDIO_DIR, f"{scheme_safe}-{safe_hash}.mp3")


def _cleanup_temp_file(tmp_filename: str) -> None:
    """Best-effort removal of a temporary audio file."""
    if os.path.exists(tmp_filename):
        try:
            os.remove(tmp_filename)
        except OSError:
            pass


def _run_tts_generation(
    voice: str,
    text: str,
    filename: str,
    context_label: str,
    timeout: float = _TTS_TIMEOUT_SECONDS,
) -> tuple[str | None, str | None]:
    """Run edge-tts in a bounded worker thread and return (rel_path, error_code)."""
    cancel_event = threading.Event()
    error_holder: list[str] = []

    def _generate() -> None:
        tmp_filename = f"{filename}.{threading.get_ident()}.tmp"
        try:
            os.makedirs(os.path.dirname(filename), exist_ok=True)
            subprocess.run(
                [
                    "edge-tts",
                    "--voice",
                    voice,
                    "--text",
                    text,
                    "--write-media",
                    tmp_filename,
                ],
                capture_output=True,
                text=True,
                check=True,
            )
            if cancel_event.is_set():
                _cleanup_temp_file(tmp_filename)
                return
            os.replace(tmp_filename, filename)
            logger.info("Generated audio: filename='%s' %s", filename, context_label)
        except FileNotFoundError:
            error_holder.append("AUDIO_TOOL_MISSING")
            logger.error("Audio generation failed (%s): edge-tts executable not found.", context_label)
            _cleanup_temp_file(tmp_filename)
        except subprocess.CalledProcessError as exc:
            error_holder.append("AUDIO_SUBPROCESS_FAILED")
            logger.exception(
                "Audio generation failed (%s). stderr=%s",
                context_label,
                exc.stderr,
            )
            _cleanup_temp_file(tmp_filename)
        except (subprocess.SubprocessError, OSError):
            error_holder.append("AUDIO_IO_ERROR")
            logger.exception("Audio generation I/O error (%s).", context_label)
            _cleanup_temp_file(tmp_filename)

    worker = threading.Thread(target=_generate, daemon=True)
    worker.start()
    worker.join(timeout=timeout)

    if worker.is_alive():
        cancel_event.set()
        logger.warning(
            "Audio generation exceeded %.1fs timeout (%s), returning None.",
            timeout,
            context_label,
        )
        return None, "AUDIO_TIMEOUT"

    if error_holder:
        return None, error_holder[0]

    if os.path.isfile(filename) and os.path.getsize(filename) > 0:
        return _to_static_rel_path(filename), None

    return None, "AUDIO_EMPTY_OUTPUT"


_TTS_VOICES = {
    "en": "en-IN-NeerjaNeural",
    "te": "te-IN-ShrutiNeural",
    "hi": "hi-IN-SwaraNeural",
}


def normalize_audio_lang(lang: str = "en") -> str:
    """Normalize a language tag into one of 'en', 'te', or 'hi'."""
    lower = str(lang or "").strip().lower()
    if lower.startswith("te"):
        return "te"
    if lower.startswith("hi"):
        return "hi"
    if lower.startswith("en"):
        return "en"
    return "en"


def generate_text_audio_with_status(
    text: str, lang: str = "en"
) -> tuple[str | None, str | None]:
    """Generate audio for arbitrary text and return `(relative_static_path, error_code)`."""
    if not text or not isinstance(text, str) or not text.strip():
        return None, "AUDIO_EMPTY_TEXT"

    normalized_lang = normalize_audio_lang(lang)
    safe_hash = hashlib.sha256(f"{normalized_lang}_{text}".encode()).hexdigest()
    filename = os.path.join(AUDIO_DIR, f"tts_{normalized_lang}_{safe_hash}.mp3")

    if os.path.isfile(filename) and os.path.getsize(filename) > 0:
        return _to_static_rel_path(filename), None

    voice = _TTS_VOICES[normalized_lang]
    return _run_tts_generation(
        voice=voice,
        text=text,
        filename=filename,
        context_label=f"lang={normalized_lang}",
    )


def generate_text_audio(text: str, lang: str = "en") -> str | None:
    """Generate audio for arbitrary text, returning the relative static path."""
    rel_path, _ = generate_text_audio_with_status(text, lang=lang)
    return rel_path


def generate_telugu_audio(
    telugu_data: dict[str, str],
    scheme_name: str,
    static_path: str | None = None,
) -> str | None:
    """Generate Telugu audio for a scheme if missing, returning the static-relative path."""
    existing_rel = get_relative_audio_path(static_path)
    if existing_rel:
        return existing_rel

    text_to_speak = voice_text(telugu_data, scheme_name)
    filename = _audio_filename(telugu_data, scheme_name, static_path)
    if os.path.isfile(filename) and os.path.getsize(filename) > 0:
        logger.info("Reusing generated audio: filename='%s' scheme='%s'", filename, scheme_name)
        return _to_static_rel_path(filename)

    rel_path, _ = _run_tts_generation(
        voice="te-IN-ShrutiNeural",
        text=text_to_speak,
        filename=filename,
        context_label=f"scheme='{scheme_name}'",
    )
    return rel_path


def voice_text(telugu_data: dict[str, str], scheme_name: str) -> str:
    """Build a Telugu voice string from simplified scheme data."""
    return (
        f"{scheme_name}. "
        f"అర్హత: {telugu_data['eligibility']}. "
        f"ప్రయోజనాలు: {telugu_data['benefits']}. "
        f"పత్రాలు: {telugu_data['documents']}. "
        f"దశలు: {telugu_data['steps']}."
    )


def cleanup_old_audio(days: int = 7) -> None:
    """Prune generated audio files older than `days` to prevent disk exhaustion."""
    if not os.path.exists(AUDIO_DIR):
        return

    cutoff_time = time.time() - (days * 86400)
    deleted_count = 0

    try:
        for filename in os.listdir(AUDIO_DIR):
            if not filename.endswith(".mp3"):
                continue

            file_path = os.path.join(AUDIO_DIR, filename)
            if os.path.isfile(file_path) and os.stat(file_path).st_mtime < cutoff_time:
                os.remove(file_path)
                deleted_count += 1

        if deleted_count > 0:
            logger.info("Audio cleanup removed %d old mp3 files.", deleted_count)
    except OSError:
        logger.exception("Failed during audio file cleanup.")
