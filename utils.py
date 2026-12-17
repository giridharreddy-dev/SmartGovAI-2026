"""Utility helpers for validating uploaded files and formatting scheme data."""

import hashlib
import io
import math
import re
import urllib.parse

import pdfplumber
from werkzeug.datastructures import FileStorage
from werkzeug.utils import secure_filename

from config import (
    ALLOWED_EXTENSIONS,
    ALLOWED_IMAGE_EXTENSIONS,
    ALLOWED_IMAGE_MIME_TYPES,
    ALLOWED_MIME_TYPES,
    MAX_PDF_PAGES,
)
from logger_config import logger

try:
    from pdfminer.psexceptions import PSException
    from pdfplumber.utils.exceptions import PdfminerException

    _PDF_PARSE_ERRORS: tuple[type[BaseException], ...] = (
        PdfminerException,
        PSException,
        OSError,
        ValueError,
        TypeError,
        KeyError,
    )
except ImportError:
    _PDF_PARSE_ERRORS = (OSError, ValueError, TypeError, KeyError)


def allowed_file(file: FileStorage) -> tuple[bool, str]:
    """Validate uploaded PDF files and return `(success, message_or_filename)`."""
    if not file:
        return False, "No file uploaded."
    if not file.filename:
        return False, "No file selected."
    filename = secure_filename(file.filename)
    if "." not in filename:
        return False, "Invalid filename."
    extension = filename.rsplit(".", 1)[1].lower()
    if extension not in ALLOWED_EXTENSIONS:
        return False, "Only PDF files are supported."
    if file.mimetype not in ALLOWED_MIME_TYPES:
        return False, "Invalid file type."
    return True, filename


def allowed_stream_document(file: FileStorage) -> tuple[bool, str, str]:
    """Validate uploaded PDF or scanned image files for streaming simplification.

    Returns ``(is_valid, safe_filename_or_error, kind)`` where ``kind`` is
    ``'pdf'``, ``'image'``, or ``''`` on failure.
    """
    if not file or not file.filename:
        return False, "No file selected.", ""
    filename = secure_filename(file.filename)
    if "." not in filename:
        return False, "Invalid filename.", ""
    extension = filename.rsplit(".", 1)[1].lower()
    mimetype = (file.mimetype or "").lower()

    if extension in ALLOWED_EXTENSIONS and mimetype in ALLOWED_MIME_TYPES:
        return True, filename, "pdf"
    if extension in ALLOWED_IMAGE_EXTENSIONS and mimetype in ALLOWED_IMAGE_MIME_TYPES:
        return True, filename, "image"
    return False, "Unsupported file type. Upload a PDF or PNG/JPG/WEBP image.", ""


def validate_image_bytes(raw_bytes: bytes) -> tuple[bool, str]:
    """Verify that uploaded image bytes represent a valid PNG, JPEG, or WebP image."""
    if not raw_bytes:
        return False, "Empty image file."

    is_png = raw_bytes.startswith(b"\x89PNG\r\n\x1a\n")
    is_jpeg = raw_bytes.startswith(b"\xff\xd8\xff")
    is_webp = raw_bytes[:4] == b"RIFF" and raw_bytes[8:12] == b"WEBP"
    if not (is_png or is_jpeg or is_webp):
        return False, "Uploaded file signature does not match a valid image."

    try:
        from PIL import Image, UnidentifiedImageError

        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
    except (ImportError, UnidentifiedImageError, OSError, ValueError):
        return False, "Uploaded image could not be decoded safely."

    return True, ""


def safe_url(value: str | None) -> str:
    """Return *value* only if its scheme is http or https, otherwise empty string.

    This prevents ``javascript:``, ``data:``, and other dangerous URI
    schemes from being injected into ``href`` attributes.
    """
    if not value:
        return ""
    parsed = urllib.parse.urlparse(value)
    return value if parsed.scheme in {"http", "https"} and parsed.netloc else ""


def validate_pdf_content(file_path: str) -> tuple[bool, str]:
    """Validate a saved PDF file by checking magic bytes and page count."""
    try:
        with open(file_path, "rb") as handle:
            header = handle.read(4)
        if not header.startswith(b"%PDF"):
            return False, "Uploaded file is not a valid PDF."
    except OSError as exc:
        logger.warning("Failed to read PDF header from '%s': %s", file_path, exc)
        return False, "Could not read uploaded file."

    try:
        with pdfplumber.open(file_path) as pdf:
            page_count = len(pdf.pages)
            if page_count > MAX_PDF_PAGES:
                return False, f"PDF has {page_count} pages (limit is {MAX_PDF_PAGES})."
    except _PDF_PARSE_ERRORS as exc:
        logger.warning("Failed to open/parse PDF '%s': %s", file_path, exc)
        return False, "Uploaded PDF could not be parsed."

    return True, ""


def generate_slug(name: str) -> str:
    """Generate a stable, URL-safe slug for a scheme name."""
    short_hash = hashlib.sha256(name.encode("utf-8")).hexdigest()[:6]

    eng_match = re.search(r"\((.*?)\)", name)
    base_str = eng_match.group(1) if eng_match else name

    cleaned = re.sub(r"[^\w\s-]", "", base_str.lower())
    slug_base = re.sub(r"[-\s]+", "-", cleaned).strip("-")[:50] or "scheme"

    return f"{slug_base}-{short_hash}"


def calculate_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great circle distance between two points on Earth in km."""
    lon1_r, lat1_r, lon2_r, lat2_r = map(math.radians, [lon1, lat1, lon2, lat2])

    dlon = lon2_r - lon1_r
    dlat = lat2_r - lat1_r
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1_r) * math.cos(lat2_r) * math.sin(dlon / 2) ** 2
    )
    c = 2 * math.asin(math.sqrt(a))
    earth_radius_km = 6371
    return c * earth_radius_km
