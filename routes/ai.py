"""AI chat, PDF simplification, semantic search, and TTS endpoints."""

import hashlib
import os
import sqlite3
import time
import uuid
from typing import Any

from flask import Blueprint, request, url_for

import database
from api_helpers import (
    api_error,
    api_response,
    get_client_ip,
    get_json_object,
    get_smartgov_state,
    resolve_app_attr,
)
from config import UPLOAD_DIR
from extensions import CHAT_LIMIT, SIMPLIFY_LIMIT, TTS_LIMIT, limiter
from logger_config import logger
from services.audio_service import generate_telugu_audio, generate_text_audio
from services.chat_service import (
    catalog_chat_fallback,
    generate_chat_response,
    retrieve_relevant_schemes,
)
from services.gemini_service import is_gemini_available, simplify_document
from services.pdf_service import extract_text_with_ocr_fallback
from services.semantic_search import semantic_search as perform_semantic_search
from utils import allowed_file, validate_pdf_content

try:
    from google.genai import errors as genai_errors
except ImportError:
    genai_errors = None

ai_bp = Blueprint("ai", __name__)

_MAX_TTS_TEXT_LENGTH = 5000


def static_scheme_response(
    scheme_name: str,
    scheme_data: dict[str, Any],
    request_id: int | None,
) -> dict[str, Any]:
    """Construct a normalized response payload for a built-in scheme."""
    audio_fn = resolve_app_attr("generate_telugu_audio", generate_telugu_audio)
    audio_rel_path = audio_fn(
        scheme_data["telugu"],
        scheme_name,
        scheme_data.get("audio_file"),
    )
    voice_url = url_for("static", filename=audio_rel_path) if audio_rel_path else None

    return {
        "request_id": request_id,
        "scheme_name": scheme_name,
        "level": scheme_data.get("level", ""),
        "category": scheme_data.get("category", ""),
        "source_name": scheme_data.get("source_name", "Official source"),
        "source_url": scheme_data.get("source_url", ""),
        "simplified": scheme_data["simplified"],
        "telugu": scheme_data["telugu"],
        "voice_url": voice_url,
        "is_ai_generated": False,
    }


def _handle_gemini_simplification_error(exc: Exception, scheme_name: str) -> Any:
    """Map Gemini exceptions during PDF simplification into safe JSON error responses."""
    error_code_val = getattr(exc, "code", None)

    if isinstance(exc, (ValueError, RuntimeError)):
        logger.exception("Gemini simplification failed for scheme '%s': %s", scheme_name, exc)
        return api_error(
            "AI could not simplify the document at this time.",
            502,
            error_code="AI_SIMPLIFICATION_FAILED",
        )

    if genai_errors is not None and isinstance(exc, genai_errors.ServerError):
        logger.error(
            "Gemini server error after retries: scheme='%s' status=%s",
            scheme_name,
            error_code_val,
        )
        return api_error(
            "AI service is temporarily busy. Please try again shortly.",
            503,
            error_code="AI_SERVICE_UNAVAILABLE",
        )

    if genai_errors is not None and isinstance(exc, genai_errors.ClientError):
        if error_code_val == 429:
            logger.warning("Gemini rate limited after retries: scheme='%s'", scheme_name)
            return api_error(
                "AI service is rate limited. Please wait and try again.",
                503,
                error_code="AI_RATE_LIMITED",
            )
        if error_code_val in (401, 403):
            logger.error(
                "Gemini auth/config error: scheme='%s' status=%s",
                scheme_name,
                error_code_val,
            )
            return api_error(
                "AI service configuration error. Please contact support.",
                502,
                error_code="AI_CONFIGURATION_ERROR",
            )
        logger.error("Gemini client error: scheme='%s' status=%s", scheme_name, error_code_val)
        return api_error(
            "AI could not simplify the document at this time.",
            502,
            error_code="AI_SIMPLIFICATION_FAILED",
        )

    if (
        genai_errors is not None
        and hasattr(genai_errors, "APIError")
        and isinstance(exc, genai_errors.APIError)
    ):
        logger.error("Gemini API error: scheme='%s' status=%s", scheme_name, error_code_val)
        return api_error(
            "AI could not simplify the document at this time.",
            502,
            error_code="AI_SIMPLIFICATION_FAILED",
        )

    logger.exception(
        "Unexpected error during Gemini simplification: scheme='%s'",
        scheme_name,
    )
    return api_error(
        "An unexpected error occurred during document simplification.",
        500,
        error_code="INTERNAL_SERVER_ERROR",
    )


@ai_bp.route("/chat", methods=["POST"])
@limiter.limit(CHAT_LIMIT)
def chat() -> Any:
    """Answer scheme questions using catalog retrieval and optional Gemini grounding."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    question = data.get("question", "")
    if not isinstance(question, str):
        return api_error("Question must be text.", 400, error_code="INVALID_QUESTION")

    question = question.strip()
    if not question:
        return api_error("Please enter a question.", 400, error_code="MISSING_QUESTION")
    if len(question) > 500:
        return api_error(
            "Question must be 500 characters or fewer.",
            400,
            error_code="QUESTION_TOO_LONG",
        )

    raw_lang = data.get("lang", "te")
    lang = "en" if str(raw_lang).lower() == "en" else "te"

    schemes = get_smartgov_state()["schemes"]
    retrieve_fn = resolve_app_attr("retrieve_relevant_schemes", retrieve_relevant_schemes)
    chat_fn = resolve_app_attr("generate_chat_response", generate_chat_response)
    fallback_fn = resolve_app_attr("catalog_chat_fallback", catalog_chat_fallback)

    matched_schemes = retrieve_fn(question, schemes, lang=lang)
    answer = chat_fn(question, matched_schemes, lang=lang)
    used_ai = answer is not None
    if answer is None:
        answer = fallback_fn(matched_schemes, lang=lang)

    return api_response(
        {
            "answer": answer,
            "matched_schemes": [
                {
                    "scheme_name": scheme["scheme_name"],
                    "telugu_name": scheme["telugu_name"],
                }
                for scheme in matched_schemes
            ],
            "used_ai": used_ai,
        }
    )


@ai_bp.route("/simplify", methods=["POST"])
@limiter.limit(SIMPLIFY_LIMIT)
def simplify() -> Any:
    """Accept a PDF upload or catalog scheme name and return simplified JSON results."""
    file = request.files.get("document")
    if file:
        valid, result = allowed_file(file)
        if not valid:
            logger.warning("Rejected upload '%s': %s", file.filename, result)
            return api_error(result, 400, error_code="INVALID_FILE_TYPE")

        safe_filename = result
        consent = request.form.get("consent", "").strip().lower()
        if consent != "true":
            return api_error(
                "You must consent to PDF text being sent to Google AI for simplification.",
                400,
                error_code="CONSENT_REQUIRED",
            )

        header = file.read(4)
        file.seek(0)
        if not header.startswith(b"%PDF"):
            logger.warning(
                "Rejected upload: not a valid PDF according to header check: %s",
                safe_filename,
            )
            return api_error("Uploaded file is not a valid PDF.", 400, error_code="INVALID_PDF")

        temp_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}.pdf")
        file.save(temp_path)

        validate_pdf_fn = resolve_app_attr("validate_pdf_content", validate_pdf_content)
        pdf_valid, pdf_error = validate_pdf_fn(temp_path)
        if not pdf_valid:
            if os.path.exists(temp_path):
                os.remove(temp_path)
            logger.warning("PDF content validation failed for '%s': %s", safe_filename, pdf_error)
            return api_error(pdf_error, 400, error_code="INVALID_PDF")

        gemini_avail_fn = resolve_app_attr("is_gemini_available", is_gemini_available)
        if not gemini_avail_fn():
            if os.path.exists(temp_path):
                os.remove(temp_path)
            logger.error("PDF simplification blocked: GEMINI_API_KEY is not configured")
            return api_error(
                "PDF simplification is currently unavailable. Please try again later.",
                503,
                error_code="SERVICE_UNAVAILABLE",
            )

        extract_start = time.time()
        extract_fn = resolve_app_attr(
            "extract_text_with_ocr_fallback",
            extract_text_with_ocr_fallback,
        )
        try:
            complex_text = extract_fn(temp_path)
            extract_duration = time.time() - extract_start
            client_ip = get_client_ip()
            logger.info(
                "PDF audit: client_hash='%s' filename_hash='%s' text_length=%d "
                "consent=%s extract_duration=%.2fs",
                hashlib.sha256(client_ip.encode()).hexdigest()[:12],
                hashlib.sha256(safe_filename.encode()).hexdigest()[:12],
                len(complex_text),
                consent,
                extract_duration,
            )
        except (OSError, ValueError) as exc:
            logger.exception(
                "PDF processing failed due to file/parse error for '%s': %s",
                temp_path,
                exc,
            )
            return api_error(
                "The uploaded PDF could not be processed.",
                400,
                error_code="PDF_PROCESSING_FAILED",
            )
        finally:
            if os.path.exists(temp_path):
                os.remove(temp_path)

        if not complex_text.strip():
            return api_error(
                "The uploaded PDF contains no readable text.",
                400,
                error_code="EMPTY_PDF_TEXT",
            )

        scheme_name = os.path.splitext(safe_filename)[0]
        simplify_fn = resolve_app_attr("simplify_document", simplify_document)

        try:
            ai_result = simplify_fn(complex_text, scheme_name)
            logger.info("Gemini called: scheme='%s' source='pdf'", scheme_name)
        except Exception as exc:  # noqa: BLE001 - classified into HTTP codes via helper
            return _handle_gemini_simplification_error(exc, scheme_name)

        audio_fn = resolve_app_attr("generate_telugu_audio", generate_telugu_audio)
        audio_rel_path = audio_fn(ai_result["telugu"], scheme_name)
        voice_url = url_for("static", filename=audio_rel_path) if audio_rel_path else None

        return api_response(
            {
                "request_id": None,
                "scheme_name": scheme_name,
                "level": "Uploaded PDF",
                "category": "Document",
                "source_name": "Uploaded PDF",
                "source_url": "",
                "simplified": ai_result["simplified"],
                "telugu": ai_result["telugu"],
                "voice_url": voice_url,
                "privacy_notice": "PDF text was processed by Google Gemini AI for simplification.",
                "is_ai_generated": True,
            }
        )

    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    scheme_name = data.get("scheme_name")
    if not scheme_name or not isinstance(scheme_name, str):
        return api_error("Missing scheme_name", 400, error_code="MISSING_SCHEME_NAME")

    schemes = get_smartgov_state()["schemes"]
    scheme_data = schemes.get(scheme_name)
    if not scheme_data:
        return api_error("Scheme not found", 404, error_code="SCHEME_NOT_FOUND")

    db_module = resolve_app_attr("database", database)
    try:
        request_id = db_module.log_request(scheme_name, "catalog")
    except sqlite3.Error:
        logger.warning("Could not log request to database (disk may be read-only).")
        request_id = None

    return api_response(static_scheme_response(scheme_name, scheme_data, request_id))


@ai_bp.route("/api/semantic-search", methods=["GET"])
@limiter.limit("20 per minute")
def api_semantic_search() -> Any:
    """Endpoint for AI semantic search expecting query `q` and optional `top_k`."""
    query = request.args.get("q", "").strip()
    top_k_str = request.args.get("top_k", "5")

    if not query:
        return api_error("Query parameter 'q' is required.", 400, error_code="MISSING_QUERY")

    try:
        top_k = int(top_k_str)
    except ValueError:
        top_k = 5

    if top_k < 1:
        return api_error("Parameter 'top_k' must be at least 1.", 400, error_code="INVALID_TOP_K")
    top_k = min(top_k, 20)

    if len(query) > 500:
        query = query[:500]

    search_fn = resolve_app_attr("perform_semantic_search", perform_semantic_search)
    result = search_fn(query, top_k=top_k)
    if result.get("status") == "success":
        return api_response({"results": result.get("results", [])})

    logger.error("Semantic search failed: %s", result.get("message"))
    return api_error(
        "Semantic search engine is currently unavailable.",
        503,
        error_code="SEMANTIC_SEARCH_UNAVAILABLE",
    )


@ai_bp.route("/api/tts", methods=["POST"])
@limiter.limit(TTS_LIMIT)
def api_tts() -> Any:
    """Generate audio for arbitrary text without leaking internal errors."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    raw_text = data.get("text")
    if raw_text is None:
        return api_error("No text provided", 400, error_code="MISSING_TEXT")
    if not isinstance(raw_text, str):
        return api_error("Text must be a string.", 400, error_code="INVALID_TEXT")

    text = raw_text.strip()
    if not text:
        return api_error("No text provided", 400, error_code="MISSING_TEXT")
    if len(text) > _MAX_TTS_TEXT_LENGTH:
        return api_error(
            f"Text must be {_MAX_TTS_TEXT_LENGTH} characters or fewer.",
            400,
            error_code="TEXT_TOO_LONG",
        )

    raw_lang = data.get("lang", "te")
    lang = "en" if str(raw_lang).lower().startswith("en") else "te"

    tts_fn = resolve_app_attr("generate_text_audio", generate_text_audio)
    try:
        audio_rel_path = tts_fn(text, lang)
    except (OSError, RuntimeError, ValueError):
        logger.exception("Audio generation error in /api/tts")
        return api_error(
            "Audio generation failed. Please try again later.",
            500,
            error_code="AUDIO_GENERATION_FAILED",
        )

    if not audio_rel_path:
        return api_error(
            "Audio generation timed out or failed.",
            500,
            error_code="AUDIO_GENERATION_FAILED",
        )

    voice_url = url_for("static", filename=audio_rel_path)
    return api_response({"audio_url": voice_url}, 200)
