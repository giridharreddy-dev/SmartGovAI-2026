# SmartGovAI

[![Live Demo](https://img.shields.io/badge/demo-smartgovai--2026.onrender.com-0f4a7c?style=flat-square&logo=render)](https://smartgovai-2026.onrender.com/)
[![pytest](https://github.com/giridharreddy-dev/SmartGovAI-2026/actions/workflows/pytest.yml/badge.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026/actions/workflows/pytest.yml)
[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux-lightgrey.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026)
[![Python](https://img.shields.io/badge/python-3.10%2B-blue.svg)](https://www.python.org/downloads/)
[![Coverage](https://img.shields.io/badge/coverage-79%25-green.svg)](https://github.com/giridharreddy-dev/SmartGovAI-2026)

**Live Demo:** [https://smartgovai-2026.onrender.com/](https://smartgovai-2026.onrender.com/)

## Overview

SmartGovAI is an offline-first Progressive Web Application (PWA) built with **Python, Flask, and SQLite**. It helps citizens search, compare, check eligibility for, and read or listen to **133** public health and welfare schemes and **1,485** healthcare facilities in **English** (default), **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.

## Core Highlights

- **Trilingual Single-Language UI:** Instant switching across English, Telugu, and Hindi with Light, Dark, and High-Contrast themes and adjustable font sizes.
- **Discovery & Visual Analytics:** Instant scheme search, side-by-side scheme comparison, guided walkthrough, Leaflet hospital locator, and Recharts analytics modal.
- **Offline PWA + AI Assistance:** Network-first Service Worker caching, printable A4 scheme summaries, WhatsApp/SMS sharing, Edge-TTS / Web Speech narration, and optional Google Gemini chat & PDF simplification.
- **Modular & Hardened Flask Backend:** Application factory + Blueprints (`routes/`), SQLite analytics portal (`/analytics`), CSRF/CSP nonces, SSRF portal proxy guard, and rate limiting.

## Quick Start

```powershell
git clone https://github.com/giridharreddy-dev/SmartGovAI-2026.git
cd SmartGovAI-2026
python -m venv .venv
.\.venv\Scripts\pip.exe install -r requirements.txt
# Copy .env.example to .env and set SECRET_KEY and ADMIN_TOKEN
.\.venv\Scripts\python.exe app.py
```

Or run in Docker with `docker compose up --build`.

## Testing & Linting

```powershell
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\python.exe -m compileall -q app.py config.py database.py utils.py routes services tests
.\.venv\Scripts\python.exe -m pytest -Wd
```

## Documentation

- [Detailed Capabilities, Safety & Operations Guide](docs/DETAILS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [User Guide](docs/USER_GUIDE.md)
- [Features Implemented](docs/FEATURES_IMPLEMENTED.md)
- [Engineering Audit](docs/ENGINEERING_AUDIT.md)
- [Contributing](CONTRIBUTING.md)

## License & Disclaimer

Licensed under the [MIT License](LICENSE). SmartGovAI is an independent academic information portal and not an official government authority—always verify final scheme terms with official portals or hospital helpdesks.
