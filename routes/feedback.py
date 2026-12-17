"""Feedback, staff reports, WhatsApp share, checklist, and eligibility endpoints."""

import sqlite3
import urllib.parse
from typing import Any

from flask import Blueprint, request

import database
from api_helpers import (
    api_error,
    api_response,
    get_json_object,
    get_smartgov_state,
    parse_positive_int,
    resolve_app_attr,
)
from extensions import FEEDBACK_LIMIT, REPORT_LIMIT, limiter
from logger_config import logger
from utils import safe_url

feedback_bp = Blueprint("feedback", __name__)


def _parse_rating(value: Any) -> int | None:
    """Parse an integer rating rejecting booleans."""
    if isinstance(value, bool):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


@feedback_bp.route("/feedback", methods=["POST"])
@limiter.limit(FEEDBACK_LIMIT)
def feedback() -> Any:
    """Receive feedback for a request and persist it."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    if "request_id" not in data or "rating" not in data:
        return api_error(
            "Missing request_id or rating",
            400,
            error_code="MISSING_REQUEST_ID_OR_RATING",
        )

    request_id = parse_positive_int(data.get("request_id"))
    if request_id is None:
        return api_error(
            "request_id must be a positive integer.",
            400,
            error_code="INVALID_REQUEST_ID",
        )

    rating = _parse_rating(data["rating"])
    if rating is None:
        return api_error("Rating must be a number", 400, error_code="INVALID_RATING")
    if rating < 1 or rating > 5:
        return api_error("Rating must be between 1 and 5", 400, error_code="INVALID_RATING_RANGE")

    raw_comment = data.get("comment", "")
    comment = "" if raw_comment is None else str(raw_comment)
    if len(comment) > 1000:
        return api_error(
            "Comment must be 1000 characters or fewer.",
            400,
            error_code="COMMENT_TOO_LONG",
        )

    db_module = resolve_app_attr("database", database)
    try:
        db_module.save_feedback(request_id, rating, comment)
        logger.info("Feedback submitted: request_id=%s rating=%s", request_id, rating)
        return api_response({"status": "success"})
    except sqlite3.IntegrityError:
        logger.warning("Feedback rejected for unknown request_id=%s", request_id)
        return api_error(
            "Referenced request_id was not found.",
            400,
            error_code="INVALID_REQUEST_ID",
        )
    except sqlite3.Error as exc:
        logger.exception(
            "Feedback save failed in database for request_id=%s: %s",
            request_id,
            exc,
        )
        return api_error("Unable to save feedback.", 500, error_code="FEEDBACK_SAVE_FAILED")


@feedback_bp.route("/eligibility-check", methods=["POST"])
def eligibility_check() -> Any:
    """Evaluate basic eligibility answers for a scheme."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    schemes = get_smartgov_state()["schemes"]
    scheme_name = data.get("scheme_name")
    answers = data.get("answers", {})
    if not scheme_name or not isinstance(scheme_name, str) or scheme_name not in schemes:
        return api_error("Scheme not found", 404, error_code="SCHEME_NOT_FOUND")

    if not isinstance(answers, dict):
        return api_error(
            "Answers must be a structured key-value object.",
            400,
            error_code="INVALID_ANSWERS_TYPE",
        )

    scheme = schemes[scheme_name]
    questions = scheme.get("eligibility_questions", [])
    if not questions:
        return api_response(
            {
                "scheme_name": scheme_name,
                "likely_eligible": True,
                "message_te": "ఈ పథకం సర్వసాధారణ సేవ - ఎవరూ ఉపయోగించవచ్చు.",
                "message_en": "This is a general scheme - anyone can use it.",
            }
        )

    score = 0
    total_weight = 0
    matched_criteria = []
    unmatched_criteria = []
    unknown_criteria = []

    for idx, question in enumerate(questions):
        weight = {"critical": 3, "high": 2, "medium": 1}.get(
            question.get("weight", "medium"),
            1,
        )
        total_weight += weight

        q_text_te = question.get("question_te", "")
        q_text_en = question.get("question_en", "")
        ans = answers.get(str(idx))

        if ans == "yes":
            score += weight
            matched_criteria.append({"text_te": q_text_te, "text_en": q_text_en})
        elif ans == "no":
            unmatched_criteria.append({"text_te": q_text_te, "text_en": q_text_en})
        else:
            unknown_criteria.append({"text_te": q_text_te, "text_en": q_text_en})

    eligibility_percentage = int(score / total_weight * 100) if total_weight > 0 else 0

    if len(unknown_criteria) == len(questions):
        status = "insufficient_information"
        likely_eligible = False
    elif eligibility_percentage == 100 and len(unknown_criteria) == 0:
        status = "eligible"
        likely_eligible = True
    elif eligibility_percentage >= 60:
        status = "likely_eligible"
        likely_eligible = True
    else:
        status = "not_eligible"
        likely_eligible = False

    return api_response(
        {
            "scheme_name": scheme_name,
            "eligibility_percentage": eligibility_percentage,
            "likely_eligible": likely_eligible,
            "status": status,
            "matched_criteria": matched_criteria,
            "unmatched_criteria": unmatched_criteria,
            "unknown_criteria": unknown_criteria,
            "message_te": "అర్హత సంభవనీయమైనది" if likely_eligible else "మరిన్ని వివరాలు చెక్ చేయండి",
            "message_en": "Likely eligible" if likely_eligible else "Check details further",
            "next_step_te": (
                f"అధికారిక {scheme.get('eligibility_confirmation', 'ఆఫీస్')} కు సందర్శించండి"
            ),
            "next_step_en": f"Visit official {scheme.get('eligibility_confirmation', 'office')}",
        }
    )


@feedback_bp.route("/document-checklist", methods=["GET"])
def document_checklist() -> Any:
    """Return a document checklist for a given scheme."""
    schemes = get_smartgov_state()["schemes"]
    scheme_name = request.args.get("scheme_name")
    if not scheme_name or scheme_name not in schemes:
        return api_error("Scheme not found", 404, error_code="SCHEME_NOT_FOUND")
    scheme = schemes[scheme_name]
    required_docs = scheme.get("required_documents", [])
    return api_response(
        {
            "scheme_name": scheme_name,
            "documents": required_docs,
            "instructions_te": "నిల్వ చేయడానికి ముందు కాపీలు తీసుకోండి.",
            "instructions_en": "Make copies before submission.",
            "warning_te": "ఆధార్, ప్రెస్క్రిప్షన్లు లేదా వ్యక్తిగత ఫైలులను అప్‌లోడ్ చేయవద్దు.",
            "warning_en": "Do not upload Aadhaar, prescriptions, or private files to this device.",
        }
    )


@feedback_bp.route("/whatsapp-share", methods=["POST"])
def whatsapp_share() -> Any:
    """Build a WhatsApp share message for a scheme."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    schemes = get_smartgov_state()["schemes"]
    scheme_name = data.get("scheme_name")
    if not scheme_name or not isinstance(scheme_name, str) or scheme_name not in schemes:
        return api_error("Scheme not found", 404, error_code="SCHEME_NOT_FOUND")

    scheme = schemes[scheme_name]
    raw_lang = str(data.get("lang", "en")).strip().lower()
    if raw_lang.startswith("te"):
        lang = "te"
    elif raw_lang.startswith("hi"):
        lang = "hi"
    else:
        lang = "en"

    website = safe_url(scheme.get("official_website", ""))

    if lang == "en":
        docs_text = ", ".join(
            doc.get("name") or doc.get("name_en", "")
            for doc in scheme.get("required_documents", [])
            if isinstance(doc, dict) and (doc.get("name") or doc.get("name_en"))
        )
        elig_text = scheme.get("simplified", {}).get("eligibility", "Check official details.")
        contact_text = (
            scheme.get("contact_office")
            or scheme.get("eligibility_confirmation")
            or "Government health office"
        )
        message = (
            f"🏥 {scheme_name}\n\n"
            f"📋 Scheme: {scheme_name}\n\n"
            f"✅ Eligibility:\n"
            f"{elig_text}\n\n"
            f"📄 Documents:\n"
            f"{docs_text}\n\n"
            f"📞 Contact: {contact_text}\n\n"
            f"🔗 More Info: {website}"
        )
    elif lang == "hi":
        hi_name = scheme.get("hindi_name") or scheme_name
        hi_data = scheme.get("hindi", {}) if isinstance(scheme.get("hindi"), dict) else {}
        docs_text = ", ".join(
            doc.get("name_hi") or doc.get("name", "")
            for doc in scheme.get("required_documents", [])
            if isinstance(doc, dict) and (doc.get("name_hi") or doc.get("name"))
        )
        elig_text = (
            hi_data.get("eligibility")
            or scheme.get("simplified", {}).get("eligibility", "आधिकारिक विवरण देखें।")
        )
        contact_text = (
            hi_data.get("contact_office")
            or scheme.get("eligibility_confirmation_hi")
            or "सरकारी स्वास्थ्य कार्यालय"
        )
        message = (
            f"🏥 {hi_name}\n\n"
            f"📋 योजना: {hi_name}\n\n"
            f"✅ पात्रता:\n"
            f"{elig_text}\n\n"
            f"📄 आवश्यक दस्तावेज़:\n"
            f"{docs_text}\n\n"
            f"📞 संपर्क: {contact_text}\n\n"
            f"🔗 अधिक जानकारी: {website}"
        )
    else:
        te_name = scheme.get("telugu_name") or scheme_name
        te_data = scheme.get("telugu", {}) if isinstance(scheme.get("telugu"), dict) else {}
        docs_text = ", ".join(
            doc.get("name_te") or doc.get("name", "")
            for doc in scheme.get("required_documents", [])
            if isinstance(doc, dict) and (doc.get("name_te") or doc.get("name"))
        )
        elig_text = (
            te_data.get("eligibility")
            or scheme.get("simplified", {}).get("eligibility", "వివరాలు చూడండి")
        )
        contact_text = (
            scheme.get("contact_office_te")
            or te_data.get("contact_office")
            or scheme.get("eligibility_confirmation_te")
            or "ప్రభుత్వ ఆరోగ్య కార్యాలయం"
        )
        message = (
            f"🏥 {te_name}\n\n"
            f"📋 పథకం: {te_name}\n\n"
            f"✅ అర్హత:\n"
            f"{elig_text}\n\n"
            f"📄 పత్రాలు:\n"
            f"{docs_text}\n\n"
            f"📞 సంప్రదించండి: {contact_text}\n\n"
            f"🔗 మరిన్ని: {website}"
        )

    db_module = resolve_app_attr("database", database)
    try:
        db_module.log_whatsapp_share(scheme_name)
    except sqlite3.Error:
        logger.warning("Could not log WhatsApp share to database.")

    return api_response(
        {
            "scheme_name": scheme_name,
            "whatsapp_text": message,
            "whatsapp_api": f"https://wa.me/?text={urllib.parse.quote(message)}",
        }
    )


@feedback_bp.route("/enhanced-feedback", methods=["POST"])
@limiter.limit(FEEDBACK_LIMIT)
def enhanced_feedback() -> Any:
    """Save extended feedback metadata for a request."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    required_fields = ["request_id", "rating"]
    if not all(field in data for field in required_fields):
        return api_error(
            f"Missing required fields: {required_fields}",
            400,
            error_code="MISSING_REQUIRED_FIELDS",
        )

    request_id = parse_positive_int(data.get("request_id"))
    if request_id is None:
        return api_error(
            "request_id must be a positive integer.",
            400,
            error_code="INVALID_REQUEST_ID",
        )

    rating = _parse_rating(data["rating"])
    if rating is None:
        return api_error("Invalid rating", 400, error_code="INVALID_RATING")
    if rating < 1 or rating > 5:
        return api_error("Rating must be 1-5", 400, error_code="INVALID_RATING_RANGE")

    village = str(data.get("village", "N/A"))
    problem = str(data.get("problem", "N/A"))
    if len(village) > 500:
        return api_error(
            "Village must be 500 characters or fewer.",
            400,
            error_code="VILLAGE_TOO_LONG",
        )
    if len(problem) > 500:
        return api_error(
            "Problem must be 500 characters or fewer.",
            400,
            error_code="PROBLEM_TOO_LONG",
        )

    db_module = resolve_app_attr("database", database)
    try:
        db_module.save_feedback(
            request_id,
            rating,
            f"Clear: {data.get('was_clear', 'N/A')} | "
            f"Got benefit: {data.get('got_benefit', 'N/A')} | "
            f"Village: {village} | "
            f"Problem: {problem}",
        )
        logger.info("Enhanced feedback submitted: request_id=%s rating=%s", request_id, rating)
        return api_response({"status": "success", "message": "Feedback saved successfully"})
    except sqlite3.IntegrityError:
        logger.warning("Enhanced feedback rejected for unknown request_id=%s", request_id)
        return api_error(
            "Referenced request_id was not found.",
            400,
            error_code="INVALID_REQUEST_ID",
        )
    except sqlite3.Error as exc:
        logger.exception(
            "Enhanced feedback save failed in database for request_id=%s: %s",
            request_id,
            exc,
        )
        return api_error("Unable to save feedback.", 500, error_code="FEEDBACK_SAVE_FAILED")


@feedback_bp.route("/staff-report", methods=["POST"])
@limiter.limit(REPORT_LIMIT)
def staff_report() -> Any:
    """Accept staff reports and store them in the database."""
    data, err_resp = get_json_object()
    if err_resp is not None:
        return err_resp

    raw_feedback_type = data.get("feedback_type") if "feedback_type" in data else data.get("issue_type")
    if "scheme_name" not in data or raw_feedback_type is None:
        return api_error("Missing required fields", 400, error_code="MISSING_REQUIRED_FIELDS")

    schemes = get_smartgov_state()["schemes"]
    scheme_name = data.get("scheme_name")
    if (
        not isinstance(scheme_name, str)
        or (scheme_name != "General Feedback" and scheme_name not in schemes)
    ):
        return api_error("Scheme not found", 404, error_code="SCHEME_NOT_FOUND")

    feedback_type = data.get("feedback_type")
    if feedback_type is None and "issue_type" in data:
        feedback_type = data.get("issue_type")
    if not isinstance(feedback_type, str) or not feedback_type.strip():
        return api_error(
            "feedback_type must be a non-empty string.",
            400,
            error_code="INVALID_FEEDBACK_TYPE",
        )
    feedback_type = feedback_type.strip()
    if len(feedback_type) > 100:
        return api_error(
            "feedback_type must be 100 characters or fewer.",
            400,
            error_code="FEEDBACK_TYPE_TOO_LONG",
        )

    village = str(data.get("village", ""))
    feedback_text = str(data.get("feedback_text", ""))
    if len(village) > 200:
        return api_error(
            "Village name must be 200 characters or fewer.",
            400,
            error_code="VILLAGE_TOO_LONG",
        )
    if len(feedback_text) > 2000:
        return api_error(
            "Feedback text must be 2000 characters or fewer.",
            400,
            error_code="FEEDBACK_TEXT_TOO_LONG",
        )

    db_module = resolve_app_attr("database", database)
    try:
        db_module.save_staff_feedback(scheme_name, village, feedback_text, feedback_type)
        logger.info(
            "Staff report submitted: scheme='%s' feedback_type='%s' village='%s'",
            scheme_name,
            feedback_type,
            village,
        )
        return api_response(
            {
                "status": "success",
                "message": "Thank you for helping improve this service",
                "message_te": "సేవ పెరుగుదలకు సహాయం చేసినందుకు ధన్యవాదాలు",
            }
        )
    except sqlite3.Error as exc:
        logger.exception(
            "Staff feedback save failed in database for scheme='%s': %s",
            scheme_name,
            exc,
        )
        return api_error(
            "Unable to save staff feedback.",
            500,
            error_code="STAFF_FEEDBACK_SAVE_FAILED",
        )
