"""SSRF-hardened proxy helpers for viewing official government health portals."""

import html
import ipaddress
import socket
import urllib.parse

import httpx

from logger_config import logger

MAX_PORTAL_BYTES = 5 * 1024 * 1024
REQUEST_TIMEOUT_SECONDS = 7.0

ALLOWED_PORTAL_SUFFIXES = (
    ".gov.in",
    ".nic.in",
    ".ap.gov.in",
)

ALLOWED_PORTAL_HOSTS = frozenset(
    {
        "ysraarogyasri.ap.gov.in",
        "drntrvaidyaseva.ap.gov.in",
        "pmjay.gov.in",
        "nha.gov.in",
        "esanjeevani.mohfw.gov.in",
        "telemanas.mohfw.gov.in",
        "mohfw.gov.in",
        "abdm.gov.in",
        "janaushadhi.gov.in",
        "nikshay.in",
        "www.nikshay.in",
        "nhm.gov.in",
        "wcd.nic.in",
        "socialjustice.gov.in",
        "health.ap.gov.in",
    }
)


def _is_public_ip(ip_str: str) -> bool:
    """Return True only when the parsed IP address is globally routable."""
    try:
        addr = ipaddress.ip_address(ip_str)
    except ValueError:
        return False
    return bool(
        addr.is_global
        and not addr.is_private
        and not addr.is_loopback
        and not addr.is_link_local
        and not addr.is_multicast
        and not addr.is_reserved
        and not addr.is_unspecified
    )


def _is_allowed_hostname(hostname: str) -> bool:
    host = hostname.lower().rstrip(".")
    if host in ALLOWED_PORTAL_HOSTS:
        return True
    return any(host.endswith(suffix) and len(host) > len(suffix) for suffix in ALLOWED_PORTAL_SUFFIXES)


def validate_external_portal_url(raw_url: str) -> tuple[bool, urllib.parse.ParseResult | None, str]:
    """Validate that *raw_url* points to a public allowlisted official government portal."""
    if not raw_url or not isinstance(raw_url, str):
        return False, None, "Portal URL is required."

    cleaned = raw_url.strip()
    parsed = urllib.parse.urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        return False, None, "Only HTTP and HTTPS official portal URLs are permitted."
    if parsed.username or parsed.password:
        return False, None, "Credentials in URLs are not permitted."

    hostname = (parsed.hostname or "").strip().lower()
    if not hostname:
        return False, None, "Missing hostname in portal URL."
    if not _is_allowed_hostname(hostname):
        return False, None, "Target URL host is outside the official government portal allowlist."

    try:
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        addr_infos = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    except (socket.gaierror, OSError, ValueError):
        return False, None, "Unable to resolve portal hostname."

    if not addr_infos:
        return False, None, "No DNS records resolved for target portal."

    for info in addr_infos:
        ip_raw = info[4][0]
        if not _is_public_ip(ip_raw):
            logger.warning("SSRF blocked private/reserved IP '%s' for host '%s'", ip_raw, hostname)
            return False, None, "Blocked non-public IP address resolution."

    return True, parsed, ""


def build_portal_fallback_html(
    portal_url: str,
    lang: str = "en",
    csp_nonce: str = "",
) -> str:
    """Build a localized, CSP-compliant fallback card when a portal blocks iframes."""
    raw_lang = str(lang or "en").strip().lower()
    if raw_lang.startswith("te"):
        norm_lang = "te"
    elif raw_lang.startswith("hi"):
        norm_lang = "hi"
    else:
        norm_lang = "en"

    parsed = urllib.parse.urlparse(portal_url)
    host_safe = html.escape(parsed.hostname or "gov.in")
    url_safe = html.escape(portal_url)
    html_lang = norm_lang

    copy = {
        "en": {
            "heading": "Official Government Portal",
            "desc": (
                "This official government health portal restricts embedded frames for citizen security. "
                "Open it directly or return to your scheme guide below:"
            ),
            "open_label": "Open Government Portal Now",
            "back_label": "Return to Scheme Guide",
            "note": "Note: You can close that tab anytime to return to SmartGovAI.",
        },
        "te": {
            "heading": "అధికారిక ప్రభుత్వ పోర్టల్",
            "desc": (
                "ఈ అధికారిక ప్రభుత్వ ఆరోగ్య శాఖ వెబ్‌సైట్ భద్రతా కారణాల వల్ల నేరుగా కొత్త విండోలో మాత్రమే తెరవబడుతుంది. "
                "దయచేసి క్రింది బటన్ ఉపయోగించండి:"
            ),
            "open_label": "అధికారిక వెబ్‌సైట్‌లోకి వెళ్లండి",
            "back_label": "తిరిగి పథకం వివరాలకు వెళ్లండి",
            "note": "గమనిక: పోర్టల్ చూసిన తర్వాత తిరిగి SmartGovAI వివరాలకు రావచ్చు.",
        },
        "hi": {
            "heading": "आधिकारिक सरकारी पोर्टल",
            "desc": (
                "यह आधिकारिक सरकारी स्वास्थ्य पोर्टल नागरिक सुरक्षा कारणों से एम्बेडेड फ़्रेम की अनुमति नहीं देता। "
                "नीचे दिए बटन से इसे सीधे नए टैब में खोलें या योजना गाइड पर लौटें:"
            ),
            "open_label": "आधिकारिक पोर्टल अभी खोलें",
            "back_label": "योजना गाइड पर वापस जाएँ",
            "note": "नोट: उस टैब को बंद करके आप कभी भी SmartGovAI पर वापस आ सकते हैं।",
        },
    }[norm_lang]

    heading = copy["heading"]
    desc = copy["desc"]
    open_label = copy["open_label"]
    back_label = copy["back_label"]
    note = copy["note"]

    nonce_attr = f' nonce="{html.escape(csp_nonce)}"' if csp_nonce else ""
    return f"""<!DOCTYPE html>
<html lang="{html_lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(heading)}</title>
  <style>
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      padding: 20px; background: linear-gradient(135deg, #f0fdf4 0%, #eff6ff 100%);
      font-family: "Noto Sans Devanagari", "Noto Sans Telugu", system-ui, -apple-system, sans-serif; color: #0f172a;
    }}
    .portal-box {{
      max-width: 520px; width: 100%; background: #ffffff; border: 1px solid #cbd5e1;
      border-radius: 16px; padding: 30px 26px; text-align: center;
      box-shadow: 0 18px 40px rgba(15, 74, 124, 0.14);
    }}
    .portal-icon {{ font-size: 3rem; margin-bottom: 10px; }}
    h2 {{ margin: 0 0 8px; color: #0f4a7c; font-size: 1.35rem; }}
    .url-chip {{
      display: inline-block; padding: 4px 12px; border-radius: 999px; background: #e0f2fe;
      color: #0369a1; font-weight: 700; font-size: 0.85rem; margin-bottom: 14px;
    }}
    p {{ margin: 0 0 22px; color: #475569; line-height: 1.65; font-size: 0.96rem; }}
    .action-group {{ display: flex; flex-direction: column; gap: 10px; }}
    .btn-portal {{
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      background: #0f4a7c; color: #ffffff; text-decoration: none; font-weight: 700;
      padding: 13px 18px; border-radius: 10px; font-size: 1rem;
    }}
    .btn-back-guide {{
      display: inline-flex; align-items: center; justify-content: center; gap: 8px;
      background: #f8fafc; color: #0f4a7c; border: 1.5px solid #0f4a7c; font-weight: 700;
      padding: 11px 18px; border-radius: 10px; font-size: 0.95rem; cursor: pointer;
    }}
    .info-note {{ margin-top: 16px; font-size: 0.82rem; color: #64748b; }}
  </style>
</head>
<body>
  <div class="portal-box">
    <div class="portal-icon">&#127963;</div>
    <h2>{html.escape(heading)}</h2>
    <span class="url-chip">&#128274; {host_safe}</span>
    <p>{html.escape(desc)}</p>
    <div class="action-group">
      <a href="{url_safe}" target="_blank" rel="noopener noreferrer" class="btn-portal">
        &#127760; {html.escape(open_label)}
      </a>
      <button type="button" id="returnToGuideBtn" class="btn-back-guide">
        &#11013; {html.escape(back_label)}
      </button>
    </div>
    <div class="info-note">{html.escape(note)}</div>
  </div>
  <script{nonce_attr}>
    document.getElementById('returnToGuideBtn')?.addEventListener('click', function () {{
      try {{
        if (window.parent && window.parent !== window) {{
          window.parent.postMessage({{ type: 'SMARTGOV_CLOSE_PORTAL' }}, window.location.origin);
        }} else {{
          window.history.back();
        }}
      }} catch (e) {{
        window.history.back();
      }}
    }});
  </script>
</body>
</html>"""


def fetch_portal_with_ssrf_guard(
    target_url: str,
    lang: str = "te",
    csp_nonce: str = "",
) -> tuple[int, str, dict[str, str]]:
    """Fetch an allowlisted external portal safely with up to 1 validated redirect."""
    ok, parsed, reason = validate_external_portal_url(target_url)
    if not ok or parsed is None:
        return 403, reason, {"Content-Type": "text/plain; charset=utf-8"}

    current_url = parsed.geturl()
    headers = {
        "User-Agent": "Mozilla/5.0 (compatible; SmartGovAI/2.0; +https://smartgov.local)",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-IN,en;q=0.9,te;q=0.8",
    }

    try:
        with httpx.Client(timeout=REQUEST_TIMEOUT_SECONDS, follow_redirects=False) as client:
            resp = client.get(current_url, headers=headers)
            if 300 <= resp.status_code < 400 and resp.headers.get("location"):
                next_url = urllib.parse.urljoin(current_url, resp.headers["location"])
                ok_next, parsed_next, next_reason = validate_external_portal_url(next_url)
                if not ok_next or parsed_next is None:
                    return 403, next_reason, {"Content-Type": "text/plain; charset=utf-8"}
                current_url = parsed_next.geturl()
                resp = client.get(current_url, headers=headers)

        if resp.status_code >= 400:
            raise httpx.HTTPError(f"Upstream HTTP {resp.status_code}")

        content_bytes = resp.content
        if len(content_bytes) > MAX_PORTAL_BYTES:
            raise ValueError("Portal response exceeds byte limit.")

        ctype = (resp.headers.get("content-type") or "text/html").lower()
        if "text/html" in ctype:
            body_html = content_bytes.decode("utf-8", errors="replace")
            base_tag = f'<base href="{html.escape(current_url)}">'
            if "<head>" in body_html:
                body_html = body_html.replace("<head>", f"<head>{base_tag}", 1)
            elif "<HEAD>" in body_html:
                body_html = body_html.replace("<HEAD>", f"<HEAD>{base_tag}", 1)
            else:
                body_html = base_tag + body_html
            return (
                200,
                body_html,
                {
                    "Content-Type": "text/html; charset=utf-8",
                    "Content-Security-Policy": "frame-ancestors 'self'",
                },
            )

        return (
            200,
            build_portal_fallback_html(current_url, lang=lang, csp_nonce=csp_nonce),
            {"Content-Type": "text/html; charset=utf-8"},
        )
    except (httpx.HTTPError, OSError, ValueError) as exc:
        logger.info("Portal iframe proxy fallback used for '%s': %s", current_url, exc)
        return (
            200,
            build_portal_fallback_html(current_url, lang=lang, csp_nonce=csp_nonce),
            {"Content-Type": "text/html; charset=utf-8"},
        )
