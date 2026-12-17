"""Regression and security tests for SmaerGovAI-v2 features implemented in Flask."""

import io
import re
from pathlib import Path
from unittest.mock import patch

import httpx
import pytest
from PIL import Image

import database
from app import app
from services import portal_proxy_service


@pytest.fixture
def client():
    app.config["TESTING"] = True
    with app.test_client() as test_client:
        yield test_client


@pytest.fixture
def isolated_db(tmp_path, monkeypatch):
    db_file = str(tmp_path / "test_v2.db")
    monkeypatch.setattr(database, "DB_PATH", db_file)
    database.init_db()
    return db_file


def test_rendered_templates_have_zero_inline_event_handlers(client, monkeypatch):
    """Strict CSP forbids inline HTML event attributes across all views."""
    monkeypatch.setenv("ADMIN_TOKEN", "test-csp-token")
    inline_attr_re = re.compile(r"\bon(?:click|input|change|submit|error|load)\s*=", re.I)
    script_style_re = re.compile(r"<(?:script|style)\b[^>]*>.*?</(?:script|style)>", re.I | re.S)

    for path in ("/", "/offline.html", "/admin/login"):
        res = client.get(path)
        html_no_scripts = script_style_re.sub("", res.get_data(as_text=True))
        assert not inline_attr_re.search(html_no_scripts), f"Found inline event handler in {path}"

    dash = client.get("/analytics", headers={"Authorization": "Bearer test-csp-token"})
    assert dash.status_code == 200
    dash_html = dash.get_data(as_text=True)
    assert not inline_attr_re.search(script_style_re.sub("", dash_html))
    assert "SQLite" in dash_html


def test_schemes_summary_and_batch_endpoints(client):
    summary = client.get("/api/schemes/summary")
    assert summary.status_code == 200
    summary_data = summary.get_json()
    assert summary_data["success"] is True
    assert summary_data["totalSchemes"] >= 100
    assert summary_data["apCount"] > 0

    batch = client.get("/api/schemes/batch?page=1&limit=10&level=ap")
    assert batch.status_code == 200
    batch_data = batch.get_json()
    assert batch_data["success"] is True
    assert batch_data["count"] <= 10
    assert all(item["level"] == "Andhra Pradesh" for item in batch_data["schemesList"])

    full = client.get("/api/schemes")
    assert full.status_code == 200
    assert len(full.get_json()) >= 100


def test_facilities_nearby_endpoint(client):
    bad = client.get("/api/facilities/nearby?lat=invalid&lng=80.6")
    assert bad.status_code == 400
    assert bad.get_json()["error_code"] == "INVALID_COORDINATES"

    ok = client.get("/api/facilities/nearby?lat=16.5062&lng=80.6480&radius=50")
    assert ok.status_code == 200
    payload = ok.get_json()
    assert payload["success"] is True
    dists = [f["distance_km"] for f in payload["facilities"]]
    assert dists == sorted(dists)


def test_download_scheme_pdf_html_escapes_and_handles_missing(client):
    first_scheme = next(iter(app.extensions["smartgov"]["schemes"].keys()))
    ok = client.get(f"/api/download-scheme-pdf?scheme_name={first_scheme}&lang=en")
    assert ok.status_code == 200
    html_text = ok.get_data(as_text=True)
    assert "SmartGovAI Official Scheme Briefing" in html_text
    assert 'onclick="' not in html_text.lower()

    missing = client.get("/api/download-scheme-pdf?scheme_name=__no_such_scheme__")
    assert missing.status_code == 404


def test_proxy_portal_ssrf_blocks_private_and_untrusted_targets(client, monkeypatch):
    blocked_urls = [
        "http://127.0.0.1:5000/analytics",
        "http://localhost/admin",
        "http://169.254.169.254/latest/meta-data/",
        "https://evil.example.com/phish",
        "javascript:alert(1)",
    ]
    for url in blocked_urls:
        res = client.get(f"/api/proxy-portal?url={url}")
        assert res.status_code == 403, f"Expected SSRF 403 for {url}"

    # Simulate DNS resolving a .gov.in host to loopback IP (DNS rebinding guard)
    monkeypatch.setattr(
        portal_proxy_service.socket,
        "getaddrinfo",
        lambda *_a, **_kw: [(2, 1, 6, "", ("127.0.0.1", 443))],
    )
    rebind = client.get("/api/proxy-portal?url=https://drntrvaidyaseva.ap.gov.in/")
    assert rebind.status_code == 403

    # Mock public DNS + upstream HTML response
    monkeypatch.setattr(
        portal_proxy_service.socket,
        "getaddrinfo",
        lambda *_a, **_kw: [(2, 1, 6, "", ("164.100.10.20", 443))],
    )

    class _FakeResp:
        status_code = 200
        headers = {"content-type": "text/html; charset=utf-8"}
        content = b"<html><head><title>AP Portal</title></head><body>OK</body></html>"

    class _FakeClient:
        def __init__(self, **_kw):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *_a):
            return False

        def get(self, *_a, **_kw):
            return _FakeResp()

    monkeypatch.setattr(httpx, "Client", _FakeClient)
    allowed = client.get("/api/proxy-portal?url=https://drntrvaidyaseva.ap.gov.in/&lang=en")
    assert allowed.status_code == 200
    assert '<base href="https://drntrvaidyaseva.ap.gov.in/">' in allowed.get_data(as_text=True)


def test_api_chat_and_tts_get_mode(client, tmp_path, monkeypatch):
    chat_res = client.post(
        "/api/chat",
        json={"message": "What is Aarogyasri?", "lang": "en", "mode": "accurate"},
    )
    assert chat_res.status_code == 200
    chat_json = chat_res.get_json()
    assert "answer" in chat_json
    assert chat_json["mode"] == "accurate"

    # GET /api/tts audio streaming
    fake_mp3 = Path(app.root_path) / "static" / "audio" / "test_stream_dummy.mp3"
    fake_mp3.parent.mkdir(parents=True, exist_ok=True)
    fake_mp3.write_bytes(b"ID3\x03\x00dummy-mp3-bytes")
    try:
        monkeypatch.setattr(
            "app.generate_text_audio",
            lambda *_a, **_kw: "audio/test_stream_dummy.mp3",
        )
        tts_res = client.get("/api/tts?text=Hello&lang=en")
        assert tts_res.status_code == 200
        assert tts_res.mimetype == "audio/mpeg"
        assert tts_res.data.startswith(b"ID3")
        tts_res.close()
    finally:
        if fake_mp3.exists():
            fake_mp3.unlink()


@patch("app.is_gemini_available", return_value=True)
@patch("app.validate_pdf_content", return_value=(True, ""))
@patch("app.extract_text_with_ocr_fallback", return_value="AP Free Health Scheme Circular")
@patch("app.simplify_document")
@patch("app.generate_telugu_audio", return_value=None)
def test_simplify_stream_pdf_and_image_validation(
    _mock_audio, mock_simplify, _mock_extract, _mock_validate, _mock_gemini, client
):
    mock_simplify.return_value = {
        "simplified": {"eligibility": "All citizens", "benefits": "Free care", "documents": "Aadhaar", "steps": "Visit PHC"},
        "telugu": {"eligibility": "అందరూ", "benefits": "ఉచిత వైద్యం", "documents": "ఆధార్", "steps": "PHC కి వెళ్లండి"},
    }

    # Missing consent rejected
    no_consent = client.post(
        "/simplify-stream",
        data={"document": (io.BytesIO(b"%PDF-1.4\n%EOF"), "go.pdf")},
        content_type="multipart/form-data",
    )
    assert no_consent.status_code == 400
    assert no_consent.get_json()["error_code"] == "CONSENT_REQUIRED"

    # Spoofed PNG header rejected
    bad_img = client.post(
        "/simplify-stream",
        data={"document": (io.BytesIO(b"not-a-png"), "fake.png"), "consent": "true"},
        content_type="multipart/form-data",
    )
    assert bad_img.status_code == 400
    assert bad_img.get_json()["error_code"] == "INVALID_IMAGE"

    # Valid PDF SSE stream emits progress & complete events
    sse_res = client.post(
        "/simplify-stream",
        data={"document": (io.BytesIO(b"%PDF-1.4\n%EOF"), "ap_scheme.pdf"), "consent": "true"},
        content_type="multipart/form-data",
    )
    assert sse_res.status_code == 200
    assert sse_res.mimetype == "text/event-stream"
    body = sse_res.get_data(as_text=True)
    assert "event: progress" in body
    assert "event: complete" in body
    assert "All citizens" in body

    # Valid PNG image upload accepted & processed cleanly with OCR/fallback text
    img_buf = io.BytesIO()
    Image.new("RGB", (32, 32), color="white").save(img_buf, format="PNG")
    img_buf.seek(0)
    with patch("pytesseract.image_to_string", return_value="Dr NTR Vaidya Seva Eligibility card", create=True):
        img_sse = client.post(
            "/simplify-stream",
            data={"document": (img_buf, "circular.png"), "consent": "true"},
            content_type="multipart/form-data",
        )
        img_body = img_sse.get_data(as_text=True)
    assert img_sse.status_code == 200
    assert "event: complete" in img_body


def test_admin_sqlite_explorer_and_general_feedback(client, isolated_db, monkeypatch):
    # Global feedback works cleanly with issue_type alias
    fb = client.post(
        "/staff-report",
        json={"scheme_name": "General Feedback", "issue_type": "suggestion", "feedback_text": "Great UI!"},
    )
    assert fb.status_code == 200

    # Unauthenticated SQLite API blocked
    unauth = client.get("/api/admin/sqlite/summary")
    assert unauth.status_code == 401

    monkeypatch.setenv("ADMIN_TOKEN", "sqlite-admin-secret")
    headers = {"Authorization": "Bearer sqlite-admin-secret"}

    table_res = client.get("/api/admin/sqlite/table/staff_feedback", headers=headers)
    assert table_res.status_code == 200
    rows = table_res.get_json()["rows"]
    assert len(rows) == 1
    assert rows[0]["feedback_text"] == "Great UI!"

    bad_table = client.get("/api/admin/sqlite/table/sqlite_master", headers=headers)
    assert bad_table.status_code == 404

    del_res = client.delete(f"/api/admin/sqlite/table/staff_feedback/{rows[0]['id']}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.get_json()["deleted"] is True

    cat_res = client.get("/api/admin/sqlite/schemes?q=Vaidya", headers=headers)
    assert cat_res.status_code == 200
    assert cat_res.get_json()["count"] >= 1


def test_trilingual_catalog_and_whatsapp_share_strict_isolation(client):
    """Verify all 133 schemes have Telugu & Hindi metadata and WhatsApp share respects en/te/hi cleanly."""
    import json
    from pathlib import Path

    catalog_path = Path(__file__).resolve().parent.parent / "data" / "merged_schemes.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    assert len(catalog) >= 133

    for name, item in catalog.items():
        assert str(item.get("telugu_name") or "").strip(), f"Missing telugu_name on {name}"
        assert str(item.get("hindi_name") or "").strip(), f"Missing hindi_name on {name}"
        assert str(item.get("hindi_description") or "").strip(), f"Missing hindi_description on {name}"
        hi_block = item.get("hindi") or {}
        assert str(hi_block.get("eligibility") or "").strip(), f"Missing hindi.eligibility on {name}"
        assert str(hi_block.get("benefits") or "").strip(), f"Missing hindi.benefits on {name}"
        assert str(hi_block.get("steps") or "").strip(), f"Missing hindi.steps on {name}"

    scheme_key = "Dr. NTR Vaidya Seva (AP Cashless Hospital Care)"

    # Default (omitted lang) & explicit English must have zero Telugu or Hindi characters
    for payload in ({"scheme_name": scheme_key}, {"scheme_name": scheme_key, "lang": "en"}):
        res_en = client.post("/whatsapp-share", json=payload)
        assert res_en.status_code == 200
        msg_en = res_en.get_json()["whatsapp_text"]
        assert "Scheme:" in msg_en
        assert "Eligibility:" in msg_en
        assert not any("\u0c00" <= ch <= "\u0c7f" for ch in msg_en)
        assert not any("\u0900" <= ch <= "\u097f" for ch in msg_en)

    # Telugu share uses localized Telugu name, labels, and zero Hindi
    res_te = client.post("/whatsapp-share", json={"scheme_name": scheme_key, "lang": "te"})
    assert res_te.status_code == 200
    msg_te = res_te.get_json()["whatsapp_text"]
    assert "పథకం:" in msg_te
    assert "అర్హత:" in msg_te
    assert scheme_key not in msg_te
    assert not any("\u0900" <= ch <= "\u097f" for ch in msg_te)

    # Hindi share uses localized Hindi name, labels, and zero Telugu
    res_hi = client.post("/whatsapp-share", json={"scheme_name": scheme_key, "lang": "hi"})
    assert res_hi.status_code == 200
    msg_hi = res_hi.get_json()["whatsapp_text"]
    assert "योजना:" in msg_hi
    assert "पात्रता:" in msg_hi
    assert "आवश्यक दस्तावेज़:" in msg_hi
    assert not any("\u0c00" <= ch <= "\u0c7f" for ch in msg_hi)


def test_hindi_chat_tts_pdf_and_theme_button_hygiene(client, monkeypatch):
    """Verify Hindi chat/TTS/PDF routes, chat quick-question attrs, and single light-mode symbol."""
    from pathlib import Path

    # Home page quick-suggestions carry data-question-hi and single theme icon
    page = client.get("/")
    assert page.status_code == 200
    html_text = page.get_data(as_text=True)
    assert "data-question-hi=" in html_text

    i18n_text = (Path(__file__).resolve().parent.parent / "static" / "i18n.js").read_text(encoding="utf-8")
    assert "themeLight: 'Light'" in i18n_text
    assert "☀️ Light" not in i18n_text

    recharts_text = (
        Path(__file__).resolve().parent.parent / "static" / "js" / "recharts-dashboard.bundle.js"
    ).read_text(encoding="utf-8")
    assert "specialties" in recharts_text.lower()
    assert "\\u092F\\u094B\\u091C\\u0928\\u093E \\u0935\\u093F\\u0936\\u094D\\u0932\\u0947\\u0937\\u0923" in recharts_text

    # Printable scheme briefing supports Hindi & defaults to English
    pdf_en = client.get("/api/download-scheme-pdf?scheme_name=Ayushman")
    assert pdf_en.status_code == 200
    assert '<html lang="en">' in pdf_en.get_data(as_text=True)

    pdf_hi = client.get("/api/download-scheme-pdf?scheme_name=Ayushman&lang=hi")
    assert pdf_hi.status_code == 200
    pdf_hi_html = pdf_hi.get_data(as_text=True)
    assert '<html lang="hi">' in pdf_hi_html
    assert "पात्रता शर्तें" in pdf_hi_html
    assert "प्रिंट करें" in pdf_hi_html

    # Hindi chat returns Hindi language & Hindi answer
    chat_res = client.post("/api/chat", json={"question": "मुफ्त इलाज के लिए आयुष्मान योजना", "lang": "hi"})
    assert chat_res.status_code == 200
    chat_data = chat_res.get_json()
    assert chat_data["lang"] == "hi"
    assert any("\u0900" <= ch <= "\u097f" for ch in chat_data["answer"])

    # Hindi TTS route passes lang="hi" cleanly
    captured = {}

    from pathlib import Path as _Path

    static_audio_dir = _Path(__file__).resolve().parent.parent / "static" / "audio" / "dynamic"
    static_audio_dir.mkdir(parents=True, exist_ok=True)
    fake_mp3 = static_audio_dir / "test_fake_hi.mp3"
    fake_mp3.write_bytes(b"ID3testmp3")
    try:
        def fake_generate_audio_status(text, lang="en"):
            captured["text"] = text
            captured["lang"] = lang
            return "audio/dynamic/test_fake_hi.mp3", None

        def fake_generate_audio(text, lang="en"):
            captured["text"] = text
            captured["lang"] = lang
            return "audio/dynamic/test_fake_hi.mp3"

        monkeypatch.setattr("app.generate_text_audio_with_status", fake_generate_audio_status, raising=False)
        monkeypatch.setattr("app.generate_text_audio", fake_generate_audio, raising=False)
        monkeypatch.setattr("routes.ai.generate_text_audio_with_status", fake_generate_audio_status)
        monkeypatch.setattr("routes.ai.generate_text_audio", fake_generate_audio)

        tts_res = client.get("/api/tts?lang=hi&text=नमस्ते")
        assert tts_res.status_code == 200
        _ = tts_res.get_data()
        tts_res.close()
        assert captured["lang"] == "hi"

        captured.clear()
        tts_post = client.post("/api/tts", json={"lang": "hi", "text": "आयुष्मान भारत"})
        assert tts_post.status_code == 200
        assert "test_fake_hi.mp3" in tts_post.get_json()["audio_url"]
        assert captured["lang"] == "hi"
    finally:
        fake_mp3.unlink(missing_ok=True)
