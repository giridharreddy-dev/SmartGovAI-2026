"""Catalog loading and validation helpers for schemes and healthcare facilities."""

import json
import os
from functools import lru_cache
from typing import Any

from config import SCHEMES_DIR
from logger_config import logger
from services.scheme_metadata import enrich_scheme_entry
from utils import generate_slug, safe_url


def validate_scheme(name: str, data: dict[str, Any]) -> bool:
    """Validate required fields in the scheme data structure."""
    if not name or not isinstance(data, dict):
        return False

    for field in ("category", "original_complex_text", "required_documents"):
        if field not in data:
            logger.warning(
                "Scheme '%s' validation failure: missing top-level field '%s'",
                name,
                field,
            )
            return False

    for section in ("simplified", "telugu"):
        block = data.get(section)
        if not isinstance(block, dict):
            logger.warning(
                "Scheme '%s' validation failure: missing or invalid '%s' section",
                name,
                section,
            )
            return False
        for field in ("eligibility", "benefits", "documents", "steps"):
            if field not in block:
                logger.warning(
                    "Scheme '%s' validation failure: missing '%s.%s' field",
                    name,
                    section,
                    field,
                )
                return False

    # Sanitize URL fields to prevent javascript: or data: scheme injection
    for url_field in ("source_url", "official_website"):
        if url_field in data:
            sanitized = safe_url(data[url_field])
            if sanitized != data[url_field]:
                logger.warning(
                    "Scheme '%s': sanitized unsafe URL in '%s'",
                    name,
                    url_field,
                )
                data[url_field] = sanitized

    return True


@lru_cache(maxsize=1)
def load_schemes() -> dict[str, Any]:
    """Load and merge all valid scheme definitions from JSON files in the data directory."""
    merged_schemes: dict[str, Any] = {}
    if not os.path.exists(SCHEMES_DIR):
        logger.warning("Schemes directory '%s' does not exist.", SCHEMES_DIR)
        return merged_schemes

    for filename in sorted(os.listdir(SCHEMES_DIR)):
        if not filename.endswith(".json") or filename in {
            "scheme_schema.json",
            "facilities.json",
        }:
            continue
        filepath = os.path.join(SCHEMES_DIR, filename)
        try:
            with open(filepath, encoding="utf-8") as handle:
                data = json.load(handle)
        except (json.JSONDecodeError, OSError) as exc:
            logger.error("Failed to load or parse scheme file '%s': %s", filename, exc)
            continue

        if not isinstance(data, dict):
            logger.error(
                "Skipping '%s': Expected a JSON dictionary of schemes, but got %s",
                filename,
                type(data).__name__,
            )
            continue

        for scheme_name, scheme_data in data.items():
            if validate_scheme(scheme_name, scheme_data):
                merged_schemes[scheme_name] = scheme_data
            else:
                logger.warning(
                    "Skipping invalid scheme '%s' in file '%s'",
                    scheme_name,
                    filename,
                )

    for scheme_name, scheme_data in merged_schemes.items():
        scheme_data["slug"] = generate_slug(scheme_name)
        enrich_scheme_entry(scheme_name, scheme_data)

    return merged_schemes


def load_facilities() -> list[dict[str, Any]]:
    """Load healthcare facilities from JSON file."""
    facilities_path = os.path.join(SCHEMES_DIR, "facilities.json")
    try:
        with open(facilities_path, encoding="utf-8") as handle:
            data = json.load(handle)
            return data if isinstance(data, list) else []
    except (FileNotFoundError, json.JSONDecodeError, OSError) as exc:
        logger.error("Failed to load facilities data: %s", exc)
        return []
