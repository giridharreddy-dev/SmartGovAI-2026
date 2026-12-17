"""Database helpers for storing requests, feedback, and service usage events."""

import sqlite3
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime
from typing import Any

from config import DB_PATH
from logger_config import logger


def current_timestamp() -> str:
    """Return the current UTC timestamp as an ISO 8601 string."""
    return datetime.now(UTC).isoformat()


@contextmanager
def get_connection() -> Iterator[sqlite3.Connection]:
    """Context manager to get a SQLite connection with foreign keys enabled."""
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA busy_timeout=5000")
    try:
        yield conn
    finally:
        conn.close()


def execute_insert(query: str, params: tuple[Any, ...]) -> int:
    """Execute an insert query and return the last inserted row ID."""
    try:
        with get_connection() as conn:
            cur = conn.cursor()
            cur.execute(query, params)
            conn.commit()
            return cur.lastrowid
    except sqlite3.Error:
        logger.exception("Database insert failed.")
        raise


def init_db() -> None:
    """Create tables if they don't exist."""
    try:
        with get_connection() as conn:
            conn.execute('''CREATE TABLE IF NOT EXISTS requests
                            (id INTEGER PRIMARY KEY AUTOINCREMENT,
                             scheme_name TEXT,
                             source TEXT,
                             timestamp TEXT)''')
            conn.execute('''CREATE TABLE IF NOT EXISTS feedback
                            (id INTEGER PRIMARY KEY AUTOINCREMENT,
                             request_id INTEGER,
                             rating INTEGER,
                             comment TEXT,
                             timestamp TEXT,
                             FOREIGN KEY (request_id) REFERENCES requests(id))''')

            # DEPRECATED: These tables are no longer actively used.
            # They are retained to avoid destructive schema migration on existing databases.
            # Do not add new code that writes to these tables.
            conn.execute('''CREATE TABLE IF NOT EXISTS eligibility_checks
                            (id INTEGER PRIMARY KEY AUTOINCREMENT,
                             user_session TEXT,
                             scheme_name TEXT,
                             answers TEXT,
                             timestamp TEXT)''')
            conn.execute('''CREATE TABLE IF NOT EXISTS document_checklist
                            (id INTEGER PRIMARY KEY AUTOINCREMENT,
                             user_session TEXT,
                             scheme_name TEXT,
                             documents_checked TEXT,
                             timestamp TEXT)''')

            conn.execute('''CREATE TABLE IF NOT EXISTS whatsapp_shares
                            (id INTEGER PRIMARY KEY AUTOINCREMENT,
                             scheme_name TEXT,
                             timestamp TEXT)''')
            conn.execute('''CREATE TABLE IF NOT EXISTS staff_feedback
                            (id INTEGER PRIMARY KEY AUTOINCREMENT,
                             scheme_name TEXT,
                             village TEXT,
                             feedback_text TEXT,
                             issue_type TEXT,
                             timestamp TEXT)''')
            conn.commit()
        logger.info("Database initialized successfully.")
    except sqlite3.Error:
        logger.exception("Failed to initialize database.")
        raise


def log_request(scheme_name: str, source: str) -> int:
    """Insert a new request and return its ID."""
    request_id = execute_insert(
        """
        INSERT INTO requests (
            scheme_name,
            source,
            timestamp
        )
        VALUES (?, ?, ?)
        """,
        (scheme_name, source, current_timestamp()),
    )
    logger.info(
        "Logged request: scheme='%s' source='%s' request_id=%s",
        scheme_name,
        source,
        request_id,
    )
    return request_id


def save_feedback(request_id: int, rating: int, comment: str) -> None:
    """Store user feedback."""
    execute_insert(
        """
        INSERT INTO feedback (
            request_id,
            rating,
            comment,
            timestamp
        )
        VALUES (?, ?, ?, ?)
        """,
        (request_id, rating, comment, current_timestamp()),
    )
    logger.info(
        "Saved feedback: request_id=%s rating=%s",
        request_id,
        rating,
    )


def log_whatsapp_share(scheme_name: str) -> None:
    """Log WhatsApp shares."""
    execute_insert(
        """
        INSERT INTO whatsapp_shares (
            scheme_name,
            timestamp
        )
        VALUES (?, ?)
        """,
        (scheme_name, current_timestamp()),
    )
    logger.info("Logged WhatsApp share: scheme='%s'", scheme_name)


def save_staff_feedback(scheme_name: str, village: str, feedback_text: str, issue_type: str) -> None:
    """Save staff/community worker feedback."""
    execute_insert(
        """
        INSERT INTO staff_feedback (
            scheme_name,
            village,
            feedback_text,
            issue_type,
            timestamp
        )
        VALUES (?, ?, ?, ?, ?)
        """,
        (scheme_name, village, feedback_text, issue_type, current_timestamp()),
    )
    logger.info(
        "Saved staff feedback: scheme='%s' village='%s' issue_type='%s'",
        scheme_name,
        village,
        issue_type,
    )


def get_dashboard_metrics() -> dict:
    """Fetch high-level metrics for the Impact Dashboard."""
    try:
        with get_connection() as conn:
            cur = conn.cursor()
            cur.execute("SELECT COUNT(id) FROM requests")
            total_requests = cur.fetchone()[0] or 0

            cur.execute("SELECT COUNT(id) FROM feedback")
            total_feedback = cur.fetchone()[0] or 0

            cur.execute("SELECT ROUND(AVG(rating), 2) FROM feedback")
            avg_rating = cur.fetchone()[0] or 0.0

            cur.execute("SELECT COUNT(id) FROM whatsapp_shares")
            total_shares = cur.fetchone()[0] or 0

            return {
                "total_requests": total_requests,
                "total_feedback": total_feedback,
                "avg_rating": avg_rating,
                "total_shares": total_shares
            }
    except sqlite3.Error as e:
        logger.exception("Failed to fetch dashboard metrics: %s", e)
        return {
            "total_requests": 0,
            "total_feedback": 0,
            "avg_rating": 0.0,
            "total_shares": 0
        }


_EXPLORER_TABLES = {
    "requests": ("id", "scheme_name", "source", "timestamp"),
    "feedback": ("id", "request_id", "rating", "comment", "timestamp"),
    "staff_feedback": ("id", "scheme_name", "village", "feedback_text", "issue_type", "timestamp"),
    "whatsapp_shares": ("id", "scheme_name", "timestamp"),
}


def get_analytics_summary() -> dict[str, Any]:
    """Return extended SQLite analytics counts and recent rows for the Admin Dashboard."""
    summary: dict[str, Any] = {
        "metrics": get_dashboard_metrics(),
        "counts": {
            "requests": 0,
            "feedback": 0,
            "staff_feedback": 0,
            "whatsapp_shares": 0,
        },
        "recent_feedback": [],
        "recent_staff_reports": [],
    }
    try:
        with get_connection() as conn:
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()
            for table in _EXPLORER_TABLES:
                cur.execute(f"SELECT COUNT(id) AS cnt FROM {table}")  # noqa: S608 - allowlisted
                summary["counts"][table] = cur.fetchone()["cnt"] or 0

            cur.execute(
                """
                SELECT f.id, f.request_id, r.scheme_name, f.rating, f.comment, f.timestamp
                FROM feedback f
                LEFT JOIN requests r ON r.id = f.request_id
                ORDER BY f.id DESC
                LIMIT 20
                """
            )
            summary["recent_feedback"] = [dict(row) for row in cur.fetchall()]

            cur.execute(
                """
                SELECT id, scheme_name, village, feedback_text, issue_type, timestamp
                FROM staff_feedback
                ORDER BY id DESC
                LIMIT 20
                """
            )
            summary["recent_staff_reports"] = [dict(row) for row in cur.fetchall()]
    except sqlite3.Error as exc:
        logger.exception("Failed to load extended analytics summary: %s", exc)
    return summary


def list_table_rows(table_name: str, limit: int = 100) -> list[dict[str, Any]] | None:
    """List rows from an allowlisted SQLite table for Admin Explorer."""
    if table_name not in _EXPLORER_TABLES:
        return None
    safe_limit = max(1, min(int(limit), 250))
    cols = ", ".join(_EXPLORER_TABLES[table_name])
    try:
        with get_connection() as conn:
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()
            cur.execute(
                f"SELECT {cols} FROM {table_name} ORDER BY id DESC LIMIT ?",  # noqa: S608 - allowlisted
                (safe_limit,),
            )
            return [dict(row) for row in cur.fetchall()]
    except sqlite3.Error as exc:
        logger.exception("Failed to query table '%s': %s", table_name, exc)
        return []


def delete_table_row(table_name: str, row_id: int) -> bool:
    """Delete a row by ID from an allowlisted feedback/report SQLite table."""
    if table_name not in {"feedback", "staff_feedback", "whatsapp_shares"}:
        return False
    try:
        with get_connection() as conn:
            cur = conn.cursor()
            cur.execute(
                f"DELETE FROM {table_name} WHERE id = ?",  # noqa: S608 - allowlisted
                (int(row_id),),
            )
            conn.commit()
            return cur.rowcount > 0
    except sqlite3.Error as exc:
        logger.exception("Failed to delete row %s from '%s': %s", row_id, table_name, exc)
        return False
