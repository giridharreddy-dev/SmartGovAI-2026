"""AI chat, PDF simplification, semantic search, and TTS endpoints."""

import hashlib
import inspect
import json
import os
import sqlite3
import time
import uuid
from typing import Any

from flask import (
    Blueprint,
    Response,
    current_app,
    jsonify,
    request,
    send_file,
    stream_with_context,
    url_for,
)

import database
from api_helpers import (
    api_error,
    api_response,
    get_client_ip,
    get_json_object,
    get_smartgov_state,
    resolve_app_attr,
)
from config import OCR_LANGUAGES, UPLOAD_DIR
from extensions import CHAT_LIMIT, SIMPLIFY_LIMIT, TTS_LIMIT, limiter
from logger_config import logger
from services.audio_service import (
    generate_telugu_audio,
    generate_text_audio,
    generate_text_audio_with_status,
)
from services.chat_service import (
    catalog_chat_fallback,
    generate_chat_response,
    retrieve_relevant_schemes,
)
from services.gemini_service import get_client as get_gemini_client
from services.gemini_service import is_gemini_available, simplify_document, validate_gemini_response
from services.pdf_service import extract_text_with_ocr_fallback
from services.semantic_search import semantic_search as perform_semantic_search
from utils import allowed_file, allowed_stream_document, validate_image_bytes, validate_pdf_content

try:
    from google.genai import errors as genai_errors
    from google.genai import types as genai_types
except ImportError:
    genai_errors = None
    genai_types = None

ai_bp = Blueprint("ai", __name__)

_MAX_TTS_TEXT_LENGTH = 5000


def _sse_event(event_name: str, payload: dict[str, Any]) -> str:
    """Format a Server-Sent Event frame."""
    return f"event: {event_name}\ndata: {json.dumps(payload, ensure_ascii=False)}\n\n"


def _call_chat_generator(
    chat_fn: Any,
    question: str,
    matched_schemes: list[dict[str, Any]],
    lang: str,
    history: list[dict[str, str]] | None,
    mode: str,
) -> str | None:
    """Call generate_chat_response cleanly even if tests mock a simplified signature."""
    try:
        params = inspect.signature(chat_fn).parameters
        kwargs: dict[str, Any] = {"lang": lang}
        if "history" in params:
            kwargs["history"] = history
        if "mode" in params:
            kwargs["mode"] = mode
        return chat_fn(question, matched_schemes, **kwargs)
    except (TypeError, ValueError):
        return chat_fn(question, matched_schemes, lang=lang)


def _parse_lang(raw_lang: Any, text_hint: str = "") -> str:
    """Normalize explicit language or infer from script when omitted."""
    if raw_lang is not None and str(raw_lang).strip():
        lower = str(raw_lang).strip().lower()
        if lower.startswith("te"):
            return "te"
        if lower.startswith("hi"):
            return "hi"
        if lower.startswith("en"):
            return "en"
    for ch in text_hint or "":
        if "\u0c00" <= ch <= "\u0c7f":
            return "te"
        if "\u0900" <= ch <= "\u097f":
            return "hi"
    return "en"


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
        "telugu_name": scheme_data.get("telugu_name", scheme_name),
        "hindi_name": scheme_data.get("hindi_name", scheme_name),
        "level": scheme_data.get("level", ""),
        "category": scheme_data.get("category", ""),
        "source_name": scheme_data.get("source_name", "Official source"),
        "source_url": scheme_data.get("source_url", ""),
        "official_website": scheme_data.get("official_website", ""),
        "contact_office": scheme_data.get("contact_office", ""),
        "contact_office_te": scheme_data.get("contact_office_te", ""),
        "eligibility_confirmation": scheme_data.get("eligibility_confirmation", ""),
        "eligibility_confirmation_te": scheme_data.get("eligibility_confirmation_te", ""),
        "eligibility_confirmation_hi": scheme_data.get("eligibility_confirmation_hi", ""),
        "english_description": scheme_data.get("english_description", ""),
        "telugu_description": scheme_data.get("telugu_description", ""),
        "hindi_description": scheme_data.get("hindi_description", ""),
        "benefit_amount": scheme_data.get("benefit_amount", ""),
        "benefit_amount_te": scheme_data.get("benefit_amount_te", ""),
        "benefit_amount_hi": scheme_data.get("benefit_amount_hi", ""),
        "coverage_type": scheme_data.get("coverage_type", ""),
        "coverage_type_te": scheme_data.get("coverage_type_te", ""),
        "coverage_type_hi": scheme_data.get("coverage_type_hi", ""),
        "target_beneficiary": scheme_data.get("target_beneficiary", ""),
        "target_beneficiary_te": scheme_data.get("target_beneficiary_te", ""),
        "target_beneficiary_hi": scheme_data.get("target_beneficiary_hi", ""),
        "facility_type": scheme_data.get("facility_type", ""),
        "facility_type_te": scheme_data.get("facility_type_te", ""),
        "facility_type_hi": scheme_data.get("facility_type_hi", ""),
        "application_mode": scheme_data.get("application_mode", ""),
        "application_mode_te": scheme_data.get("application_mode_te", ""),
        "application_mode_hi": scheme_data.get("application_mode_hi", ""),
        "processing_time": scheme_data.get("processing_time", ""),
        "processing_time_te": scheme_data.get("processing_time_te", ""),
        "processing_time_hi": scheme_data.get("processing_time_hi", ""),
        "validity_period": scheme_data.get("validity_period", ""),
        "validity_period_te": scheme_data.get("validity_period_te", ""),
        "validity_period_hi": scheme_data.get("validity_period_hi", ""),
        "key_treatments": scheme_data.get("key_treatments", []),
        "key_treatments_te": scheme_data.get("key_treatments_te", []),
        "key_treatments_hi": scheme_data.get("key_treatments_hi", []),
        "helpline_numbers": scheme_data.get("helpline_numbers", []),
        "exclusions": scheme_data.get("exclusions", []),
        "exclusions_te": scheme_data.get("exclusions_te", []),
        "exclusions_hi": scheme_data.get("exclusions_hi", []),
        "eligibility_questions": scheme_data.get("eligibility_questions", []),
        "required_documents": scheme_data.get("required_documents", []),
        "local_help_locations": scheme_data.get("local_help_locations", {}),
        "simplified": scheme_data["simplified"],
        "telugu": scheme_data["telugu"],
        "hindi": scheme_data.get("hindi", scheme_data["simplified"]),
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
@ai_bp.route("/api/chat", methods=["POST"])
@limiter.limit(CHAT_LIMIT)
def chat() -> Any:
    """Answer scheme questions using catalog retrieval and optional Gemini grounding."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    raw_question = data.get("question")
    if raw_question is None:
        raw_question = data.get("query") if data.get("query") is not None else data.get("message", "")
    question = raw_question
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

    lang = _parse_lang(data.get("lang"), text_hint=question)
    mode = "accurate" if str(data.get("mode", "fast")).lower() == "accurate" else "fast"
    history = data.get("history") if isinstance(data.get("history"), list) else None

    schemes = get_smartgov_state()["schemes"]
    retrieve_fn = resolve_app_attr("retrieve_relevant_schemes", retrieve_relevant_schemes)
    chat_fn = resolve_app_attr("generate_chat_response", generate_chat_response)
    fallback_fn = resolve_app_attr("catalog_chat_fallback", catalog_chat_fallback)

    matched_schemes = retrieve_fn(question, schemes, lang=lang)
    answer = _call_chat_generator(chat_fn, question, matched_schemes, lang, history, mode)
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
                    "hindi_name": scheme.get("hindi_name", scheme["scheme_name"]),
                }
                for scheme in matched_schemes
            ],
            "matched_scheme_names": [scheme["scheme_name"] for scheme in matched_schemes],
            "used_ai": used_ai,
            "mode": mode,
            "lang": lang,
            "model": "Gemini AI" if used_ai else "Local Scheme Knowledge Base",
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


@ai_bp.route("/simplify-stream", methods=["POST"])
@limiter.limit(SIMPLIFY_LIMIT)
def simplify_stream() -> Any:
    """Stream real-time Server-Sent Events progress for PDF or image simplification."""
    file = request.files.get("document")
    if not file:
        return api_error("Please upload a PDF or scanned document image.", 400, "MISSING_FILE")

    valid, result, kind = allowed_stream_document(file)
    if not valid:
        return api_error(result, 400, error_code="INVALID_FILE_TYPE")

    consent = request.form.get("consent", "").strip().lower()
    if consent != "true":
        return api_error(
            "You must consent to document text being processed for simplification.",
            400,
            error_code="CONSENT_REQUIRED",
        )

    raw_bytes = file.read()
    scheme_title = (request.form.get("scheme_name") or "").strip() or os.path.splitext(result)[0]

    if kind == "image":
        ok_img, img_err = validate_image_bytes(raw_bytes)
        if not ok_img:
            return api_error(img_err, 400, error_code="INVALID_IMAGE")
        mime_type = (file.mimetype or "image/png").lower()
    else:
        if not raw_bytes.startswith(b"%PDF"):
            return api_error("Uploaded file is not a valid PDF.", 400, error_code="INVALID_PDF")
        mime_type = "application/pdf"

    def _generate_events():
        temp_path = ""
        try:
            yield _sse_event(
                "progress",
                {
                    "stage": "reading",
                    "pct": 12,
                    "badge": "Upload Verified",
                    "title": f"Reading {result}...",
                    "sub": "Validating uploaded document signature and preparing extractor...",
                },
            )

            extracted_text = ""
            if kind == "pdf":
                temp_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}.pdf")
                with open(temp_path, "wb") as handle:
                    handle.write(raw_bytes)
                validate_pdf_fn = resolve_app_attr("validate_pdf_content", validate_pdf_content)
                ok_pdf, pdf_err = validate_pdf_fn(temp_path)
                if not ok_pdf:
                    yield _sse_event(
                        "error",
                        {"error": pdf_err, "error_en": pdf_err, "error_code": "INVALID_PDF"},
                    )
                    return

                yield _sse_event(
                    "progress",
                    {
                        "stage": "ocr_ingest",
                        "pct": 45,
                        "badge": "Extracting",
                        "title": "Running PDF & OCR Extraction",
                        "sub": "Extracting bilingual text lines and tables from PDF document...",
                    },
                )
                extract_fn = resolve_app_attr(
                    "extract_text_with_ocr_fallback", extract_text_with_ocr_fallback
                )
                extracted_text = extract_fn(temp_path)
            else:
                yield _sse_event(
                    "progress",
                    {
                        "stage": "ocr_ingest",
                        "pct": 45,
                        "badge": "OCR Stream",
                        "title": "Scanning Image Document (OCR)",
                        "sub": "Extracting text from scanned certificate, GO, or medical card...",
                    },
                )
                try:
                    import io as _io

                    import pytesseract
                    from PIL import Image

                    with Image.open(_io.BytesIO(raw_bytes)) as img:
                        extracted_text = pytesseract.image_to_string(img, lang=OCR_LANGUAGES).strip()
                except (ImportError, OSError, ValueError, RuntimeError):
                    extracted_text = ""

            yield _sse_event(
                "progress",
                {
                    "stage": "analyzing",
                    "pct": 78,
                    "badge": "Analyzing",
                    "title": "Interpreting Scheme Criteria...",
                    "sub": "Synthesizing eligibility rules, benefits, and required documents...",
                },
            )

            ai_result = None
            gemini_avail_fn = resolve_app_attr("is_gemini_available", is_gemini_available)
            simplify_fn = resolve_app_attr("simplify_document", simplify_document)

            gemini_errs: tuple[type[BaseException], ...] = (ValueError, RuntimeError, OSError)
            if genai_errors is not None and hasattr(genai_errors, "APIError"):
                gemini_errs = (*gemini_errs, genai_errors.APIError)

            if extracted_text.strip() and gemini_avail_fn():
                try:
                    ai_result = simplify_fn(extracted_text, scheme_title)
                except gemini_errs as exc:
                    logger.warning("SSE simplify_document failed cleanly: %s", exc)
            elif kind == "image" and gemini_avail_fn() and genai_types is not None:
                client = get_gemini_client()
                if client is not None:
                    try:
                        prompt = (
                            "Extract and summarize this Indian/AP healthcare scheme image cleanly in JSON "
                            'with keys "simplified": {"eligibility","benefits","documents","steps"} '
                            'and "telugu": {"eligibility","benefits","documents","steps"}.'
                        )
                        parts = [
                            genai_types.Part.from_bytes(data=raw_bytes, mime_type=mime_type),
                            prompt,
                        ]
                        resp = client.models.generate_content(
                            model="gemini-3.5-flash",
                            contents=parts,
                            config=genai_types.GenerateContentConfig(
                                response_mime_type="application/json",
                                temperature=0.2,
                            ),
                        )
                        ai_result = validate_gemini_response(json.loads((resp.text or "").strip()))
                    except gemini_errs as exc:
                        logger.warning("SSE Gemini Vision fallback failed cleanly: %s", exc)

            if ai_result is None and extracted_text.strip():
                snippet = " ".join(extracted_text.split())[:700]
                ai_result = {
                    "simplified": {
                        "eligibility": f"Extracted from uploaded file: {snippet}",
                        "benefits": "Verify benefits on the official scheme brochure or at your nearest Sachivalayam.",
                        "documents": "Aadhaar Card, Ration/Rice Card, and Doctor Referral.",
                        "steps": "Visit Grama/Ward Sachivalayam or an empanelled hospital help desk.",
                    },
                    "telugu": {
                        "eligibility": f"అప్‌లోడ్ చేసిన పత్రం సమాచారం: {snippet}",
                        "benefits": "పూర్తి ప్రయోజనాల కోసం దగ్గరలోని గ్రామ/వార్డు సచివాలయంలో సరిచూసుకోండి.",
                        "documents": "ఆధార్ కార్డు, బియ్యం/తెల్ల రేషన్ కార్డు, డాక్టర్ రిఫరల్.",
                        "steps": "గ్రామ/వార్డు సచివాలయం లేదా నెట్‌వర్క్ ఆసుపత్రి సహాయ కేంద్రాన్ని సంప్రదించండి.",
                    },
                    "hindi": {
                        "eligibility": f"अपलोड किए गए दस्तावेज़ का सारांश: {snippet}",
                        "benefits": "पूर्ण लाभों के लिए आधिकारिक योजना विवरण या नजदीकी ग्राम/वार्ड सचिवालय में सत्यापित करें।",
                        "documents": "आधार कार्ड, राशन कार्ड और डॉक्टर की रेफरल पर्ची।",
                        "steps": "ग्राम/वार्ड सचिवालय या सूचीबद्ध अस्पताल सहायता केंद्र पर जाएं।",
                    },
                }

            if ai_result is None:
                yield _sse_event(
                    "error",
                    {
                        "error": "పత్రం నుండి చదవగలిగే సమాచారం లేదా Gemini AI కీ అందుబాటులో లేదు.",
                        "error_en": "Could not extract readable text from the upload (check OCR / GEMINI_API_KEY configuration).",
                        "error_hi": "दस्तावेज़ से पठनीय पाठ नहीं निकाला जा सका (OCR / GEMINI_API_KEY जांचें)।",
                        "error_code": "SIMPLIFY_UNAVAILABLE",
                    },
                )
                return

            audio_fn = resolve_app_attr("generate_telugu_audio", generate_telugu_audio)
            audio_rel_path = audio_fn(ai_result["telugu"], scheme_title)
            voice_url = url_for("static", filename=audio_rel_path) if audio_rel_path else None

            yield _sse_event(
                "complete",
                {
                    "status": "success",
                    "request_id": None,
                    "scheme_name": scheme_title,
                    "telugu_name": scheme_title,
                    "hindi_name": scheme_title,
                    "level": "Uploaded Image" if kind == "image" else "Uploaded PDF",
                    "category": "Document",
                    "source_name": result,
                    "source_url": "",
                    "simplified": ai_result["simplified"],
                    "telugu": ai_result["telugu"],
                    "hindi": ai_result.get("hindi", ai_result["simplified"]),
                    "voice_url": voice_url,
                    "is_ai_generated": True,
                },
            )
        finally:
            if temp_path and os.path.exists(temp_path):
                os.remove(temp_path)

    return Response(
        stream_with_context(_generate_events()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@ai_bp.route("/api/process-scheme-pdf", methods=["POST"])
@limiter.limit(SIMPLIFY_LIMIT)
def api_process_scheme_pdf() -> Any:
    """Validate and extract simplified structured scheme details from an uploaded PDF."""
    file = request.files.get("document")
    if not file:
        return api_error("Please upload a valid PDF document.", 400, "MISSING_FILE")

    valid, result = allowed_file(file)
    if not valid:
        return api_error(result, 400, error_code="INVALID_FILE_TYPE")

    header = file.read(4)
    file.seek(0)
    if not header.startswith(b"%PDF"):
        return api_error("Invalid or corrupted PDF file signature.", 400, error_code="INVALID_PDF")

    temp_path = os.path.join(UPLOAD_DIR, f"{uuid.uuid4()}.pdf")
    file.save(temp_path)
    try:
        validate_pdf_fn = resolve_app_attr("validate_pdf_content", validate_pdf_content)
        ok_pdf, pdf_err = validate_pdf_fn(temp_path)
        if not ok_pdf:
            return api_error(pdf_err, 400, error_code="INVALID_PDF")

        extract_fn = resolve_app_attr(
            "extract_text_with_ocr_fallback", extract_text_with_ocr_fallback
        )
        extracted_text = extract_fn(temp_path)
        if not extracted_text.strip():
            return api_error("The uploaded PDF contains no readable text.", 400, "EMPTY_PDF_TEXT")

        scheme_name = os.path.splitext(result)[0]
        if resolve_app_attr("is_gemini_available", is_gemini_available)():
            try:
                simplify_fn = resolve_app_attr("simplify_document", simplify_document)
                ai_data = simplify_fn(extracted_text, scheme_name)
                return jsonify({"success": True, "data": ai_data, "scheme_name": scheme_name})
            except Exception as exc:  # noqa: BLE001 - classified into HTTP codes
                return _handle_gemini_simplification_error(exc, scheme_name)

        return api_error(
            "PDF simplification requires GEMINI_API_KEY configuration.",
            503,
            error_code="SERVICE_UNAVAILABLE",
        )
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)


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


@ai_bp.route("/api/tts", methods=["GET", "POST"])
@limiter.limit(TTS_LIMIT)
def api_tts() -> Any:
    """Generate Edge-TTS MP3 audio for citizen playback (JSON on POST, MP3 stream on GET)."""
    if request.method == "GET":
        raw_text = (request.args.get("text") or "").strip()
        if not raw_text:
            return api_error("No text provided", 400, error_code="MISSING_TEXT")
        if len(raw_text) > _MAX_TTS_TEXT_LENGTH:
            return api_error(
                f"Text must be {_MAX_TTS_TEXT_LENGTH} characters or fewer.",
                400,
                error_code="TEXT_TOO_LONG",
            )
        lang = _parse_lang(request.args.get("lang"), text_hint=raw_text)

        tts_fn = resolve_app_attr("generate_text_audio", generate_text_audio)
        if tts_fn is not generate_text_audio:
            audio_rel_path = tts_fn(raw_text, lang)
        else:
            audio_rel_path, err_code = generate_text_audio_with_status(raw_text, lang)
            if not audio_rel_path:
                logger.warning("GET /api/tts generation failed: code=%s", err_code)

        if not audio_rel_path:
            return api_error(
                "Audio generation timed out or failed.",
                500,
                error_code="AUDIO_GENERATION_FAILED",
            )
        static_root = os.path.realpath(os.path.join(current_app.root_path, "static"))
        abs_audio_path = os.path.realpath(
            os.path.join(static_root, audio_rel_path.replace("/", os.sep))
        )
        if not abs_audio_path.startswith(static_root + os.sep) or not os.path.isfile(abs_audio_path):
            return api_error("Audio file not available.", 404, error_code="AUDIO_NOT_FOUND")
        return send_file(abs_audio_path, mimetype="audio/mpeg")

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

    lang = _parse_lang(data.get("lang"), text_hint=text)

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
