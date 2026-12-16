"""Production-readiness regression tests for Blueprints, security, validation, and services."""

import sqlite3
from unittest.mock import MagicMock, patch

import pytest
from flask import url_for
from google.genai import errors as genai_errors

import database
from api_helpers import get_client_ip
from app import app, create_app
from extensions import limiter
from services import audio_service, catalog_service, chat_service, semantic_search


@pytest.fixture
def isolated_db(tmp_path, monkeypatch):
    """Point database helpers to a temporary SQLite file for isolated write tests."""
    db_file = str(tmp_path / "test_feedback.db")
    monkeypatch.setattr(database, "DB_PATH", db_file)
    database.init_db()
    return db_file


def test_create_app_registers_blueprints_and_secure_cookies():
    test_app = create_app({"TESTING": True})
    assert {"public", "health", "ai", "feedback", "admin"}.issubset(test_app.blueprints.keys())
    assert test_app.config["SESSION_COOKIE_HTTPONLY"] is True
    assert test_app.config["SESSION_COOKIE_SAMESITE"] == "Lax"
    assert test_app.config["TEMPLATES_AUTO_RELOAD"] is True


def test_create_app_requires_secret_key_outside_testing(monkeypatch):
    monkeypatch.delenv("SECRET_KEY", raising=False)
    monkeypatch.setenv("TESTING", "false")
    with pytest.raises(RuntimeError, match="SECRET_KEY is not set"):
        create_app({"TESTING": False, "SECRET_KEY": ""})


def test_legacy_url_for_aliases_match_blueprint_endpoints():
    with app.test_request_context():
        assert url_for("index") == url_for("public.index")
        assert url_for("simplify") == url_for("ai.simplify")
        assert url_for("feedback") == url_for("feedback.feedback")
        assert url_for("admin_login") == url_for("admin.admin_login")
        assert url_for("analytics") == url_for("admin.analytics")


def test_security_headers_and_csp_nonce_on_homepage():
    with app.test_client() as client:
        resp = client.get("/")
    assert resp.status_code == 200
    assert resp.headers["X-Content-Type-Options"] == "nosniff"
    assert resp.headers["X-Frame-Options"] == "SAMEORIGIN"
    assert "geolocation=(self)" in resp.headers["Permissions-Policy"]
    assert "script-src 'self' 'nonce-" in resp.headers["Content-Security-Policy"]


def test_get_client_ip_respects_trusted_proxies(monkeypatch):
    with app.test_request_context("/", headers={"X-Forwarded-For": "203.0.113.5, 10.0.0.1"}):
        monkeypatch.setenv("TRUSTED_PROXIES", "0")
        assert get_client_ip() != "203.0.113.5"

        monkeypatch.setenv("TRUSTED_PROXIES", "1")
        assert get_client_ip() == "203.0.113.5"


def test_admin_login_session_safe_redirect_and_logout(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "super-secret-admin-token")
    with app.test_client() as client:
        bad = client.post("/admin/login", data={"token": "wrong"})
        assert bad.status_code == 200
        with client.session_transaction() as sess:
            assert not sess.get("admin_authenticated")

        ok = client.post(
            "/admin/login?next=//evil.example.com",
            data={"token": "super-secret-admin-token"},
        )
        assert ok.status_code == 302
        assert ok.headers["Location"].endswith("/analytics")
        with client.session_transaction() as sess:
            assert sess.get("admin_authenticated") is True

        dash = client.get("/analytics")
        assert dash.status_code == 200

        logout = client.get("/admin/logout")
        assert logout.status_code == 302
        with client.session_transaction() as sess:
            assert "admin_authenticated" not in sess


def test_analytics_rejects_invalid_bearer_token(monkeypatch):
    monkeypatch.setenv("ADMIN_TOKEN", "expected-token")
    with app.test_client() as client:
        resp = client.get("/analytics", headers={"Authorization": "Bearer wrong-token"})
    assert resp.status_code == 401
    assert resp.get_json()["error_code"] == "INVALID_TOKEN"


def test_api_tts_validation_and_error_sanitization(mocker):
    with app.test_client() as client:
        non_dict = client.post("/api/tts", json=["not", "an", "object"])
        assert non_dict.status_code == 400
        assert non_dict.get_json()["error_code"] == "INVALID_JSON_PAYLOAD"

        bad_type = client.post("/api/tts", json={"text": 12345})
        assert bad_type.status_code == 400
        assert bad_type.get_json()["error_code"] == "INVALID_TEXT"

        too_long = client.post("/api/tts", json={"text": "a" * 5001})
        assert too_long.status_code == 400
        assert too_long.get_json()["error_code"] == "TEXT_TOO_LONG"

        mocker.patch("app.generate_text_audio", side_effect=RuntimeError("secret internal path"))
        err_resp = client.post("/api/tts", json={"text": "hello", "lang": "en"})
        assert err_resp.status_code == 500
        payload = err_resp.get_json()
        assert payload["error_code"] == "AUDIO_GENERATION_FAILED"
        assert "secret internal path" not in payload["error"]


def test_rate_limiting_returns_json_429_when_enabled():
    limiter.reset()
    app.config["RATELIMIT_ENABLED"] = True
    try:
        with app.test_client() as client:
            for _ in range(15):
                res = client.post("/chat", json={"question": "Aarogyasri"})
                assert res.status_code == 200
            throttled = client.post("/chat", json={"question": "Aarogyasri"})
            assert throttled.status_code == 429
            assert throttled.is_json
            assert throttled.get_json()["error_code"] == "RATE_LIMITED"
    finally:
        app.config["RATELIMIT_ENABLED"] = False
        limiter.enabled = False
        limiter.reset()


@pytest.mark.parametrize(
    "endpoint",
    [
        "/chat",
        "/simplify",
        "/feedback",
        "/enhanced-feedback",
        "/staff-report",
        "/whatsapp-share",
        "/eligibility-check",
    ],
)
def test_json_post_endpoints_reject_array_payloads(endpoint):
    with app.test_client() as client:
        resp = client.post(endpoint, json=["unexpected-list"])
    assert resp.status_code == 400
    assert resp.get_json()["error_code"] == "INVALID_JSON_PAYLOAD"


def test_feedback_validation_and_persistence(isolated_db):
    with app.test_client() as client:
        # Invalid request_id values
        for bad_id in ("abc", True, 0, -5):
            resp = client.post("/feedback", json={"request_id": bad_id, "rating": 5})
            assert resp.status_code == 400
            assert resp.get_json()["error_code"] == "INVALID_REQUEST_ID"

        # Non-existent FK request_id returns 400 instead of 500
        missing_fk = client.post("/feedback", json={"request_id": 999999, "rating": 5})
        assert missing_fk.status_code == 400
        assert missing_fk.get_json()["error_code"] == "INVALID_REQUEST_ID"

        # Valid flow: catalog simplify -> feedback -> enhanced-feedback
        first_scheme = next(iter(app.extensions["smartgov"]["schemes"].keys()))
        sim = client.post("/simplify", json={"scheme_name": first_scheme})
        assert sim.status_code == 200
        req_id = sim.get_json()["request_id"]
        assert isinstance(req_id, int) and req_id > 0

        fb = client.post("/feedback", json={"request_id": req_id, "rating": 5, "comment": "Helpful"})
        assert fb.status_code == 200

        efb = client.post(
            "/enhanced-feedback",
            json={"request_id": req_id, "rating": 4, "village": "Guntur", "problem": "None"},
        )
        assert efb.status_code == 200

        report = client.post(
            "/staff-report",
            json={
                "scheme_name": first_scheme,
                "feedback_type": "wrong_contact",
                "village": "Tenali",
                "feedback_text": "Phone updated",
            },
        )
        assert report.status_code == 200


def test_staff_report_rejects_invalid_feedback_type():
    first_scheme = next(iter(app.extensions["smartgov"]["schemes"].keys()))
    with app.test_client() as client:
        resp = client.post(
            "/staff-report",
            json={"scheme_name": first_scheme, "feedback_type": ["invalid"]},
        )
    assert resp.status_code == 400
    assert resp.get_json()["error_code"] == "INVALID_FEEDBACK_TYPE"


def test_facilities_validation_and_distance_sorting():
    with app.test_client() as client:
        nan_resp = client.get("/api/facilities?lat=nan&lng=80.0")
        assert nan_resp.status_code == 400
        assert nan_resp.get_json()["error_code"] == "INVALID_COORDINATES"

        inf_radius = client.get("/api/facilities?lat=16.5&lng=80.6&radius=inf")
        assert inf_radius.status_code == 400
        assert inf_radius.get_json()["error_code"] == "INVALID_RADIUS"

        valid = client.get("/api/facilities?lat=16.5062&lng=80.6480&radius=1000")
        assert valid.status_code == 200
        items = valid.get_json()["data"]
        distances = [item["distance_km"] for item in items]
        assert distances == sorted(distances)


def test_semantic_search_top_k_bounds():
    with app.test_client() as client:
        bad_k = client.get("/api/semantic-search?q=hospital&top_k=0")
        assert bad_k.status_code == 400
        assert bad_k.get_json()["error_code"] == "INVALID_TOP_K"

    with patch("app.perform_semantic_search", return_value={"status": "success", "results": []}) as mock_search:
        with app.test_client() as client:
            ok = client.get("/api/semantic-search?q=hospital&top_k=999")
        assert ok.status_code == 200
        mock_search.assert_called_once_with("hospital", top_k=20)


def test_readyz_degraded_when_database_fails(monkeypatch):
    def failing_conn():
        raise sqlite3.OperationalError("disk unavailable")

    monkeypatch.setattr(database, "get_connection", failing_conn)
    with app.test_client() as client:
        resp = client.get("/readyz")
    assert resp.status_code == 503
    payload = resp.get_json()
    assert payload["status"] == "degraded"
    assert payload["checks"]["database"] == "failed"


def test_chat_service_narrowed_error_classification():
    mock_client = MagicMock()

    mock_client.models.generate_content.side_effect = genai_errors.ServerError(
        code=503, response_json={}, response=None
    )
    text, code = chat_service.generate_chat_response_with_status("test?", [], client=mock_client)
    assert text is None
    assert code == "AI_SERVICE_UNAVAILABLE"

    mock_client.models.generate_content.side_effect = genai_errors.ClientError(
        code=429, response_json={}, response=None
    )
    _, code = chat_service.generate_chat_response_with_status("test?", [], client=mock_client)
    assert code == "AI_RATE_LIMITED"

    mock_client.models.generate_content.side_effect = genai_errors.ClientError(
        code=403, response_json={}, response=None
    )
    _, code = chat_service.generate_chat_response_with_status("test?", [], client=mock_client)
    assert code == "AI_CONFIGURATION_ERROR"

    mock_client.models.generate_content.side_effect = TimeoutError("timed out")
    _, code = chat_service.generate_chat_response_with_status("test?", [], client=mock_client)
    assert code == "AI_NETWORK_ERROR"

    leaked = chat_service._sanitize_response("Here is GEMINI_API_KEY=123", lang="en")
    assert "GEMINI_API_KEY" not in leaked
    assert leaked == "This information is not available."


def test_audio_service_error_codes_and_path_traversal(monkeypatch):
    rel, code = audio_service.generate_text_audio_with_status("   ")
    assert rel is None
    assert code == "AUDIO_EMPTY_TEXT"

    assert audio_service.get_relative_audio_path("../../etc/passwd") is None
    assert audio_service._sanitize_scheme_slug("../Dr. NTR: Vaidya/Seva?") == "Dr_NTR_Vaidya_Seva"

    monkeypatch.setattr(audio_service.subprocess, "run", MagicMock(side_effect=FileNotFoundError()))
    rel, code = audio_service.generate_text_audio_with_status("unique text missing binary", lang="en")
    assert rel is None
    assert code == "AUDIO_TOOL_MISSING"


def test_catalog_validation_and_semantic_search_safety(monkeypatch):
    scheme = {
        "category": "Health",
        "original_complex_text": "Details",
        "required_documents": [],
        "simplified": {"eligibility": "a", "benefits": "b", "documents": "c", "steps": "d"},
        "telugu": {"eligibility": "a", "benefits": "b", "documents": "c", "steps": "d"},
        "source_url": "javascript:alert(1)",
        "official_website": "https://ap.gov.in",
    }
    assert catalog_service.validate_scheme("Sample", scheme) is True
    assert scheme["source_url"] == ""
    assert scheme["official_website"] == "https://ap.gov.in"

    monkeypatch.setattr(semantic_search, "collection", None)
    assert semantic_search.semantic_search("query")["status"] == "error"

    failing_collection = MagicMock()
    failing_collection.query.side_effect = RuntimeError("internal sqlite path leak")
    monkeypatch.setattr(semantic_search, "collection", failing_collection)
    err = semantic_search.semantic_search("query")
    assert err["status"] == "error"
    assert "internal sqlite path leak" not in err["message"]
