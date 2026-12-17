# SmartGovAI

[![Live Demo](https://img.shields.io/badge/demo-smartgovai--2026.onrender.com-0f4a7c?style=flat-square&logo=render)](https://smartgovai-2026.onrender.com/)
[![pytest](https://github.com/giridharreddy-dev/SmartGovAI-2026/actions/workflows/pytest.yml/badge.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026/actions/workflows/pytest.yml)
[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026)
[![Python](https://img.shields.io/badge/python-3.10%2B-blue.svg)](https://www.python.org/downloads/)
[![Coverage](https://img.shields.io/badge/coverage-79%25-green.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026)

**Live Demo:** [https://smartgovai-2026.onrender.com/](https://smartgovai-2026.onrender.com/)

## Overview

SmartGovAI is an offline-first Progressive Web Application (PWA) powered by a modular Python + Flask + SQLite backend. It helps citizens discover, compare, evaluate eligibility for, and understand **133** public health and welfare schemes and **1,485** healthcare facilities through an accessible trilingual interface (**English** default, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**).

## Why This Project Exists

Citizens, particularly elderly residents and families in rural areas, face barriers when navigating centralized healthcare portals. Key challenges include:
- **Language Barriers:** Official notifications are often published only in dense administrative English.
- **Digital Literacy & Accessibility:** Multi-step portals are hard to scan quickly; Light, Dark, and High-Contrast themes, font resizing, Guided Mode, and audio read-aloud (`en-IN` / `te-IN` / `hi-IN`) lower friction.
- **Connectivity:** Low-bandwidth or intermittent internet access hinders web portal usage.
- **Complexity:** Comparing benefits, checking eligibility criteria, and preparing required documents is difficult without plain-language guidance.

This project combines a strict single-language trilingual UI (`en` default, `te`, `hi`), offline PWA caching, interactive Recharts scheme analytics, a Leaflet healthcare facility map, printable briefing summaries, and optional Gemini AI simplification/chat.

## Who It Is For

The application is built with the following target audiences in mind (note: real-world adoption is proposed but not yet validated):
- Rural citizens in Andhra Pradesh
- Telugu-speaking users
- Users with limited digital literacy
- Family members or caregivers assisting citizens
- Community health workers (e.g., ASHAs)
- NGOs and community organizations

## What We Have Built

| Feature | Status | Evidence/Description |
|---|---|---|
| Trilingual Citizen Interface | **IMPLEMENTED** | Defaults to English with instant, strict single-language switching to Telugu (`తెలుగు`) and Hindi (`हिन्दी`) across UI, modals, sharing, and exports. Verified via `test_localization.py` & `test_v2_features.py`. |
| Offline PWA Cache | **IMPLEMENTED** | Network-first Service Worker (`smartgov-health-v11`) caches `/offline-cache` scheme data and static assets for offline use. |
| Scheme Catalog & Analytics | **IMPLEMENTED** | 133 trilingual schemes in `data/merged_schemes.json` with comparison modal, guided walkthrough, and interactive Recharts analytics dashboard. |
| RAG AI Chat | **IMPLEMENTED** | Gemini API & trilingual local catalog search answer user queries (`POST /api/chat`). |
| PDF Simplification | **IMPLEMENTED** | Parses uploaded PDFs/images (with OCR fallback) and simplifies text via Gemini (requires internet), plus printable A4 briefings (`/api/download-scheme-pdf`). |
| Healthcare Facility Locator | **IMPLEMENTED** | 1,485 local facilities (`facilities.json`) with Leaflet.js map and Haversine distance logic. |
| Deterministic Audio (TTS) | **IMPLEMENTED** | Cached pre-generated audio + dynamic TTS (`/api/tts`) with Web Speech fallback (`en-IN`, `te-IN`, `hi-IN`). |
| Document Checklist | **IMPLEMENTED** | Interactive eligibility Q&A and trilingual document checklists computed locally in browser storage. |
| Analytics Dashboard | **IMPLEMENTED** | `/analytics` SQLite telemetry portal protected by token auth (`ADMIN_TOKEN`). |
| Security Features | **IMPLEMENTED** | CSRF protection, CSP nonces, SSRF-guarded portal proxy, strict headers, and Flask-Limiter. |
| Real-World Field Pilot | **PROPOSED** | Live demo hosted at [smartgovai-2026.onrender.com](https://smartgovai-2026.onrender.com/); field adoption study pending. |

## Why It Is Different

The project combines several approaches to improve accessibility:
- **Accessible Trilingual UX:** Defaults to English with seamless switching between English, Telugu (`తెలుగు`), and Hindi (`हिन्दी`), Light/Dark/High-Contrast themes, and adjustable font sizes.
- **Offline-first Architecture:** Navigating the catalog, checking eligibility, and listening to pre-cached audio works without an internet connection.
- **AI Assistance:** Optional Gemini integration helps simplify complex policy PDFs and answer questions, falling back to local search if offline.
- **Privacy-Aware Design:** Core features (eligibility checking, checklists) process data entirely within the browser's `localStorage` without sending PII to the server.

## Architecture

SmartGovAI uses a decoupled client-server architecture:
- **Client-Side:** HTML5, Vanilla CSS3, ES6+ JavaScript (`enhanced-features.js`, `i18n.js`, `static/js/` including Recharts Analytics & Leaflet map), Service Worker, `localStorage`.
- **Server-Side:** Python 3.10+ with Flask (`create_app()` factory + modular Blueprints under `routes/`), SQLite (`feedback.db`), `pdfplumber`/Tesseract for parsing, optional `chromadb` vector search (Python < 3.14), and Google Gemini API for AI features.

## AI Safety / Responsible AI

- **Grounding:** The `/chat` endpoint restricts Gemini to use only the provided scheme context.
- **Limitations:** AI is prone to hallucination. The system is NOT hallucination-proof. Users must verify final eligibility with official government sources.
- **Fallback Behavior:** If Gemini is unavailable, unconfigured, or offline, the app gracefully degrades to a deterministic local catalog search.

## Privacy and Security

- **Client-Side Processing:** No Personally Identifiable Information (PII) is sent to the server for eligibility checks.
- **Security Mechanisms:** Implements CSRF protection, Content Security Policy (CSP), rate-limiting (via Flask-Limiter), and robust file validation (magic bytes checking for PDFs).

## Offline Capability

**What works offline:**
- Viewing the scheme catalog and details.
- Checking basic eligibility.
- Viewing document checklists.
- Playing pre-cached audio descriptions.
- Healthcare facility lookup (map tiles may not load, but data and distances work).

**What requires internet:**
- The AI Chat Assistant (Gemini API).
- Uploading and simplifying new PDFs.
- Live map tile rendering.

## Current Limitations

- **No Official Government Tie-in:** This is an independent tool and cannot guarantee eligibility or grant benefits.
- **AI Dependency:** Advanced simplification relies on Google Gemini; if the API is down or unavailable, features degrade.
- **Static Facilities Data:** The `facilities.json` file is static and must be manually updated.

## What Still Needs Validation

- **Real Rural User Testing:** The UI's effectiveness for citizens with low digital literacy has not been measured in the field.
- **AI Accuracy Evaluation:** The accuracy of multilingual AI simplification and RAG responses requires formal evaluation.
- **Data Freshness:** Establishing a pipeline to automatically update schemes when government policy changes.

## Testing & Code Quality

The project is tested with `pytest` and linted with `ruff` (configured in `pyproject.toml`).
- Run tests with coverage: `pytest` (or `.venv\Scripts\python.exe -m pytest` on Windows)
- Run linter: `ruff check .` (or `.venv\Scripts\ruff.exe check .`)
- Syntax check: `python -m compileall -q app.py auth.py api_helpers.py config.py database.py extensions.py logger_config.py utils.py routes services`

## Installation / Running

1. Clone the repository: `git clone https://github.com/giridharreddy-dev/SmartGovAI-2026.git`
2. Run setup: `setup.bat` (Windows) or `./setup.sh` (macOS/Linux), or create `.venv` manually and run `pip install -r requirements.txt`.
3. Configure `.env` (copy from `.env.example`, set `SECRET_KEY` and `ADMIN_TOKEN`; optionally set `GEMINI_API_KEY`, `REDIS_URL`, `SESSION_COOKIE_SECURE`).
4. Activate virtual environment and run: `python app.py` (or in Docker via `docker compose up --build`, which runs Gunicorn as non-root `appuser` with a `/healthz` `HEALTHCHECK`).

> **Note on Python 3.14+/3.15+:** `chromadb` is marked optional in `requirements.txt` (`python_version < "3.14"`) because older `chromadb` releases pin `numpy<2.0.0` without Python 3.15 wheels. Core app features, catalog search, Gemini chat/PDF simplification, TTS, and all unit tests run cleanly without `chromadb`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This project is licensed under the [MIT License](LICENSE).

## Disclaimer

SmartGovAI is an independent information tool and academic project. It is not an official government authority. Eligibility determinations made by this application are informational only.