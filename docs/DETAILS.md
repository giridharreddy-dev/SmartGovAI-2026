# SmartGovAI — Detailed Capabilities, Safety & Operations Guide

> This document contains detailed technical notes, offline boundaries, safety guardrails, and operational caveats moved from `README.md` to keep the landing page focused.

## Why This Project Exists & Target Audience

Citizens—especially elderly residents and families in rural regions—often encounter complex administrative English, multi-step government portals, and unreliable connectivity when searching for healthcare support.

Intended audiences (note: real-world field adoption has not yet been formally validated):
- Citizens across India and Andhra Pradesh seeking central & state healthcare schemes
- Telugu (`తెలుగు`), Hindi (`हिन्दी`), and English users
- Family members, caregivers, ASHA/community health workers, and NGOs assisting beneficiaries

## Feature & Implementation Matrix

| Feature | Status | Details |
|---|---|---|
| Trilingual Citizen Interface | **Implemented** | Defaults to English (`en`) with instant strict single-language switching to Telugu (`తెలుగు`) and Hindi (`हिन्दी`) across cards, modals, WhatsApp/SMS share, and exports (`tests/test_localization.py`, `tests/test_v2_features.py`). |
| Offline PWA Cache | **Implemented** | Network-first Service Worker (`smartgov-health-v11`) caches `/offline-cache` scheme data and static assets for offline fallback. |
| Scheme Catalog & Analytics | **Implemented** | 133 trilingual schemes in `data/merged_schemes.json` with comparison modal, 6-slide guided walkthrough, and interactive Recharts analytics dashboard. |
| RAG AI Chat | **Implemented** | Gemini API (`google-genai`) & trilingual local catalog fallback answer queries (`POST /api/chat`). |
| PDF Simplification & Printable Export | **Implemented** | Extracts PDFs/images (`pdfplumber` + `pytesseract` OCR fallback) and simplifies via Gemini, plus trilingual A4 printable summaries (`/api/download-scheme-pdf`). |
| Healthcare Facility Locator | **Implemented** | 1,485 local facilities (`data/facilities.json`) rendered with bundled Leaflet.js and Haversine distance lookup. |
| Audio & TTS | **Implemented** | Cached MP3 narration + dynamic `/api/tts` (`en-IN`, `te-IN`, `hi-IN`) with browser `speechSynthesis` fallback. |
| Document Checklist & Eligibility | **Implemented** | Interactive eligibility Q&A and checklists stored locally in browser `localStorage`. |
| Admin Analytics Portal | **Implemented** | `/analytics` SQLite telemetry & explorer view protected by `ADMIN_TOKEN` + `secrets.compare_digest`. |
| Security Hardening | **Implemented** | Flask-WTF CSRF, per-request CSP nonces, SSRF-guarded portal proxy (`/api/proxy-portal`), trusted-proxy IP handling, security headers, and `Flask-Limiter`. |

## Offline vs. Online Capabilities

**Works Offline:**
- Browsing the 133-scheme trilingual catalog, eligibility criteria, benefits, steps, and comparisons
- Running local eligibility checklists and document checklists
- Playing pre-cached audio files and offline fallback facility distance lookup

**Requires Internet:**
- Live Gemini AI chat (`POST /api/chat` falls back offline to deterministic local catalog matching)
- Uploading PDFs/images for Gemini simplification
- Loading live OpenStreetMap tiles and opening external government portal links

## AI Safety, Privacy & Security Architecture

- **Grounded Prompts & Deterministic Fallback:** `/chat` passes matched scheme records as context to Gemini. AI outputs can still contain inaccuracies and must be checked against official portals before applying. When `GEMINI_API_KEY` is absent or offline, the server degrades gracefully to local catalog retrieval.
- **Privacy Boundaries:** Citizen eligibility answers, checklists, favorites, and search history remain in `localStorage`. Anonymous telemetry (search analytics, 1–5 star ratings, WhatsApp share counters) is stored in local SQLite (`feedback.db`).
- **Backend Hardening:** Modular Flask application factory (`create_app()`) with Blueprint routes (`routes/public.py`, `routes/health.py`, `routes/ai.py`, `routes/feedback.py`, `routes/admin.py`), strict upload extension/MIME/magic-byte validation, CSP nonces, `HttpOnly` / `SameSite=Lax` session cookies, non-root Docker execution (`appuser`), and `/healthz` + `/readyz` checks.

## Current Limitations & Validation Status

- **Independent Tool:** Not affiliated with any government authority; final eligibility and scheme grants are determined by hospital helpdesks and official government portals.
- **Static Catalogs:** `data/merged_schemes.json` and `data/facilities.json` require periodic refresh when scheme terms change.
- **Field Validation Pending:** Accessibility and AI summary accuracy have been verified through automated tests (`pytest`, `ruff`) and headless browser verification, not yet a formal rural field study.

## Python 3.14+ / 3.15+ Compatibility Note

`chromadb` is marked optional in `requirements.txt` (`python_version < "3.14"`) because upstream releases pin `numpy<2.0.0` without Python 3.15 wheels. All core features, catalog search, Gemini chat/simplification, TTS, PDF export, and tests run cleanly on Python 3.10–3.15 without `chromadb` (which remains active on Python 3.12 CI and Docker).

## Setup & Deployment Summary

1. Copy `.env.example` to `.env` and set `SECRET_KEY` and `ADMIN_TOKEN` (optionally set `GEMINI_API_KEY`, `REDIS_URL`, `SESSION_COOKIE_SECURE`).
2. Local setup: run `setup.bat` (Windows) or `./setup.sh` (macOS/Linux), or install `.venv` with `pip install -r requirements.txt`.
3. Docker / Render deployment: `Dockerfile` builds on `python:3.12-slim` with `tesseract-ocr`, `tesseract-ocr-tel`, `poppler-utils`, and Gunicorn as non-root `appuser` (`.python-version` pins `3.12.3`).
