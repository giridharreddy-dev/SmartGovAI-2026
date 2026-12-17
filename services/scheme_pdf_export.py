"""Printable HTML briefing builder for SmartGovAI scheme downloads."""

import html
from datetime import UTC, datetime
from typing import Any

from utils import safe_url


def find_scheme_for_download(
    raw_name: str,
    schemes: dict[str, Any],
) -> tuple[str, dict[str, Any]] | None:
    """Resolve a scheme by exact name, case-insensitive substring, or Telugu/Hindi title."""
    if not schemes:
        return None

    target = (raw_name or "").strip()
    if target and target in schemes:
        return target, schemes[target]

    target_lower = target.lower()
    if target_lower:
        for key, data in schemes.items():
            te_name = str(data.get("telugu_name") or "").lower()
            hi_name = str(data.get("hindi_name") or "").lower()
            if key.lower() == target_lower or te_name == target_lower or hi_name == target_lower:
                return key, data
        for key, data in schemes.items():
            te_name = str(data.get("telugu_name") or "").lower()
            hi_name = str(data.get("hindi_name") or "").lower()
            if (
                target_lower in key.lower()
                or (te_name and target_lower in te_name)
                or (hi_name and target_lower in hi_name)
            ):
                return key, data
        return None

    first_key = next(iter(schemes))
    return first_key, schemes[first_key]


def _normalize_pdf_lang(lang: str) -> str:
    raw = str(lang or "en").strip().lower()
    if raw.startswith("te"):
        return "te"
    if raw.startswith("hi"):
        return "hi"
    return "en"


def render_printable_scheme_html(
    scheme_name: str,
    scheme: dict[str, Any],
    lang: str = "en",
    csp_nonce: str = "",
) -> str:
    """Render an A4 printable, XSS-escaped official scheme briefing page."""
    norm_lang = _normalize_pdf_lang(lang)
    html_lang = norm_lang

    simplified = scheme.get("simplified") or {}
    telugu = scheme.get("telugu") or {}
    hindi = scheme.get("hindi") or {}

    if norm_lang == "en":
        raw_title = scheme_name
        raw_benefit = scheme.get("benefit_amount") or ""
        raw_elig = simplified.get("eligibility") or scheme.get("english_description") or ""
        raw_benefits = simplified.get("benefits") or scheme.get("english_description") or ""
        raw_steps = (
            simplified.get("steps")
            or "Visit the nearest Grama/Ward Sachivalayam or empanelled hospital with Aadhaar and Ration Card."
        )
        raw_contact = (
            scheme.get("contact_office")
            or scheme.get("eligibility_confirmation")
            or "Grama/Ward Sachivalayam, Network Hospitals, Toll-Free 104 / 1902"
        )
        fallback_cat = "Healthcare Welfare Scheme"
    elif norm_lang == "hi":
        raw_title = scheme.get("hindi_name") or scheme_name
        raw_benefit = scheme.get("benefit_amount_hi") or scheme.get("benefit_amount") or ""
        raw_elig = hindi.get("eligibility") or scheme.get("hindi_description") or ""
        raw_benefits = hindi.get("benefits") or scheme.get("hindi_description") or ""
        raw_steps = (
            hindi.get("steps")
            or "आधार कार्ड और राशन कार्ड के साथ निकटतम जन सेवा केंद्र, ग्राम सचिवालय या सूचीबद्ध अस्पताल में जाएं।"
        )
        raw_contact = (
            hindi.get("contact_office")
            or scheme.get("eligibility_confirmation_hi")
            or "निकटतम सरकारी स्वास्थ्य केंद्र / अस्पताल हेल्पडेस्क / 104"
        )
        fallback_cat = "स्वास्थ्य कल्याण योजना"
    else:
        raw_title = scheme.get("telugu_name") or scheme_name
        raw_benefit = scheme.get("benefit_amount_te") or scheme.get("benefit_amount") or ""
        raw_elig = telugu.get("eligibility") or scheme.get("telugu_description") or ""
        raw_benefits = telugu.get("benefits") or scheme.get("telugu_description") or ""
        raw_steps = (
            telugu.get("steps")
            or "సమీప గ్రామ/వార్డు సచివాలయం లేదా నెట్‌వర్క్ ఆసుపత్రిని ఆధార్ & రేషన్ కార్డుతో సందర్శించండి."
        )
        raw_contact = (
            scheme.get("contact_office_te")
            or telugu.get("contact_office")
            or scheme.get("eligibility_confirmation_te")
            or "గ్రామ/వార్డు సచివాలయం, నెట్‌వర్క్ ఆసుపత్రులు, టోల్ ఫ్రీ 104 / 1902"
        )
        fallback_cat = "ఆరోగ్య సంక్షేమ పథకం"

    title = html.escape(str(raw_title))
    source_url = html.escape(
        safe_url(scheme.get("official_website") or scheme.get("source_url"))
        or "https://drntrvaidyaseva.ap.gov.in/"
    )
    level = html.escape(str(scheme.get("level") or "India"))
    category = html.escape(str(scheme.get("category") or fallback_cat))
    benefit_amount = html.escape(str(raw_benefit))
    elig = html.escape(str(raw_elig))
    benefits = html.escape(str(raw_benefits))
    steps = html.escape(str(raw_steps))
    contact = html.escape(str(raw_contact))

    req_docs = scheme.get("required_documents") or []
    docs_items: list[str] = []
    for item in req_docs:
        if isinstance(item, dict):
            if norm_lang == "en":
                doc_label = item.get("name") or item.get("name_en")
            elif norm_lang == "hi":
                doc_label = item.get("name_hi") or item.get("name") or item.get("name_en")
            else:
                doc_label = item.get("name_te") or item.get("name") or item.get("name_en")
            if doc_label:
                docs_items.append(str(doc_label))
        elif isinstance(item, str) and item.strip():
            docs_items.append(item.strip())

    if not docs_items:
        if norm_lang == "en":
            docs_items = [
                "Aadhaar Card (Beneficiary / Patient)",
                "White Ration Card / Rice Card / ABHA Health ID",
                "Doctor Referral / Clinical Report",
            ]
        elif norm_lang == "hi":
            docs_items = [
                "लाभार्थी / रोगी का आधार कार्ड",
                "राशन कार्ड / आयुष्मान कार्ड / आभा (ABHA) हेल्थ आईडी",
                "डॉक्टर की रेफरल पर्ची / चिकित्सकीय रिपोर्ट",
            ]
        else:
            docs_items = [
                "లబ్ధిదారుని ఆధార్ కార్డు",
                "బియ్యం కార్డు / తెల్ల రేషన్ కార్డు / ABHA ఐడీ",
                "వైద్యుల రిఫరల్ / ఆరోగ్య పరీక్ష నివేదిక",
            ]

    docs_html = "".join(
        f"<li><strong>{html.escape(doc)}</strong></li>" for doc in docs_items
    )

    print_date = html.escape(datetime.now(UTC).strftime("%d %b %Y"))
    nonce_attr = f' nonce="{html.escape(csp_nonce)}"' if csp_nonce else ""
    benefit_badge = f'<span class="badge-benefit">&#128176; {benefit_amount}</span>' if benefit_amount else ""

    labels = {
        "en": {
            "header_sub": "Citizen Health Information Portal &bull; Official Guide",
            "header_main": "SmartGovAI Official Scheme Briefing &amp; Document Checklist",
            "btn_label": "Print / Save as PDF",
            "elig_head": "Eligibility Requirements",
            "ben_head": "Key Benefits &amp; Coverage",
            "doc_head": "Required Document Checklist",
            "step_head": "How to Apply &amp; Contact Desk",
            "src_head": "Official Government Portal Source Link",
            "src_desc": "Direct link to government guidelines and official empanelment details.",
            "footer_left": "SmartGovAI Healthcare Advisor &bull; Python/Flask Citizen Portal",
            "footer_gen": "Generated",
        },
        "te": {
            "header_sub": "పౌర ఆరోగ్య సమాచార పోర్టల్ &bull; అధికారిక మార్గదర్శి",
            "header_main": "SmartGovAI అధికారిక పథకం వివరాలు &amp; పత్రాల చెక్‌లిస్ట్",
            "btn_label": "పిడిఎఫ్ ముద్రణ / ప్రింట్ చేయండి",
            "elig_head": "అర్హత నిబంధనలు",
            "ben_head": "పథకం ప్రయోజనాలు &amp; చికిత్సలు",
            "doc_head": "అవసరమైన పత్రాల చెక్‌లిస్ట్",
            "step_head": "దరఖాస్తు విధానం &amp; సంప్రదించాల్సిన కార్యాలయం",
            "src_head": "అధికారిక ప్రభుత్వ మూల వెబ్‌సైట్ లింక్",
            "src_desc": "అధికారిక మార్గదర్శకాలు మరియు ఆసుపత్రుల జాబితా కొరకు నేరుగా లింక్.",
            "footer_left": "SmartGovAI ఆరోగ్య సలహాదారు &bull; పౌర ఆరోగ్య పోర్టల్",
            "footer_gen": "రూపొందించిన తేదీ",
        },
        "hi": {
            "header_sub": "नागरिक स्वास्थ्य सूचना पोर्टल &bull; आधिकारिक गाइड",
            "header_main": "SmartGovAI आधिकारिक योजना विवरण और दस्तावेज़ सूची",
            "btn_label": "प्रिंट करें / पीडीएफ सहेजें",
            "elig_head": "पात्रता शर्तें",
            "ben_head": "प्रमुख लाभ और कवरेज",
            "doc_head": "आवश्यक दस्तावेज़ सूची",
            "step_head": "आवेदन प्रक्रिया और संपर्क केंद्र",
            "src_head": "आधिकारिक सरकारी पोर्टल स्रोत लिंक",
            "src_desc": "सरकारी दिशानिर्देशों और सूचीबद्ध अस्पतालों की आधिकारिक वेबसाइट का सीधा लिंक।",
            "footer_left": "SmartGovAI स्वास्थ्य सलाहकार &bull; नागरिक पोर्टल",
            "footer_gen": "तैयार दिनांक",
        },
    }[norm_lang]

    btn_label = labels["btn_label"]
    elig_head = labels["elig_head"]
    ben_head = labels["ben_head"]
    doc_head = labels["doc_head"]
    step_head = labels["step_head"]
    src_head = labels["src_head"]
    src_desc = labels["src_desc"]
    header_sub = labels["header_sub"]
    header_main = labels["header_main"]
    footer_left = labels["footer_left"]
    footer_gen = labels["footer_gen"]

    return f"""<!DOCTYPE html>
<html lang="{html_lang}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title} - SmartGovAI</title>
  <style>
    @page {{ size: A4 portrait; margin: 12mm 15mm; }}
    * {{ box-sizing: border-box; }}
    body {{
      font-family: "Noto Sans Devanagari", "Noto Sans Telugu", system-ui, -apple-system, sans-serif;
      color: #0f172a; margin: 0; padding: 20px; background: #f1f5f9; line-height: 1.55;
    }}
    .no-print {{ text-align: center; margin-bottom: 16px; }}
    .print-btn {{
      background: #0f4a7c; color: #ffffff; border: none; padding: 11px 24px;
      font-weight: 800; font-size: 1rem; border-radius: 10px; cursor: pointer;
      box-shadow: 0 4px 12px rgba(15, 74, 124, 0.25);
    }}
    .pdf-card {{
      max-width: 820px; margin: 0 auto; background: #ffffff; border: 1px solid #cbd5e1;
      border-radius: 14px; padding: 28px 30px; box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
    }}
    .header {{
      text-align: center; border-bottom: 2px solid #0f4a7c; padding-bottom: 14px; margin-bottom: 18px;
    }}
    .header-seal {{ font-size: 2rem; }}
    .header-sub {{ font-size: 0.85rem; color: #475569; font-weight: 700; text-transform: uppercase; }}
    .header-main {{ font-size: 1.15rem; font-weight: 800; color: #0f4a7c; margin-top: 4px; }}
    .title-box {{ background: #f8fafc; border-left: 5px solid #0f4a7c; padding: 14px 18px; border-radius: 8px; margin-bottom: 18px; }}
    .title-text {{ font-size: 1.35rem; font-weight: 800; color: #0f172a; }}
    .badge-row {{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }}
    .badge {{ background: #0f4a7c; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; }}
    .badge-outline {{ background: #e0f2fe; color: #0369a1; border: 1px solid #bae6fd; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; }}
    .badge-benefit {{ background: #dcfce7; color: #166534; border: 1px solid #86efac; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; font-weight: 700; }}
    .section-box {{ margin-bottom: 16px; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; }}
    .section-heading {{ font-size: 1rem; font-weight: 800; color: #0f4a7c; margin-bottom: 6px; }}
    .doc-checklist {{ margin: 6px 0 0; padding-left: 20px; }}
    .doc-checklist li {{ margin-bottom: 4px; }}
    .source-link-box {{ background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 14px 18px; margin-top: 20px; }}
    .source-heading {{ font-size: 0.95rem; font-weight: 800; color: #1e40af; margin-bottom: 4px; }}
    .source-url-text {{ color: #0369a1; font-weight: 700; word-break: break-all; }}
    .footer {{
      margin-top: 20px; border-top: 1px solid #cbd5e1; padding-top: 10px;
      display: flex; justify-content: space-between; font-size: 0.82rem; color: #64748b;
    }}
    @media print {{
      body {{ background: #fff; padding: 0; }}
      .pdf-card {{ border: none; box-shadow: none; padding: 0; max-width: 100%; }}
      .no-print {{ display: none !important; }}
    }}
  </style>
</head>
<body>
  <div class="no-print">
    <button type="button" id="printBriefingBtn" class="print-btn">&#128424; {html.escape(btn_label)}</button>
  </div>
  <div class="pdf-card">
    <div class="header">
      <div class="header-seal">&#127963;</div>
      <div class="header-sub">{header_sub}</div>
      <div class="header-main">{header_main}</div>
    </div>
    <div class="title-box">
      <div class="title-text">{title}</div>
      <div class="badge-row">
        <span class="badge">&#128205; {level}</span>
        <span class="badge-outline">&#127973; {category}</span>
        {benefit_badge}
      </div>
    </div>
    <div class="section-box">
      <div class="section-heading">&#127919; {elig_head}</div>
      <div>{elig}</div>
    </div>
    <div class="section-box">
      <div class="section-heading">&#128138; {ben_head}</div>
      <div>{benefits}</div>
    </div>
    <div class="section-box">
      <div class="section-heading">&#128203; {doc_head}</div>
      <ul class="doc-checklist">{docs_html}</ul>
    </div>
    <div class="section-box">
      <div class="section-heading">&#128640; {step_head}</div>
      <div style="white-space: pre-line;">{steps}</div>
      <div style="margin-top: 8px; font-weight: 700; color: #0369a1;">&#128222; {contact}</div>
    </div>
    <div class="source-link-box">
      <div class="source-heading">&#127760; {src_head}:</div>
      <a href="{source_url}" target="_blank" rel="noopener noreferrer" class="source-url-text">{source_url}</a>
      <div style="font-size: 0.82rem; color: #475569; margin-top: 4px;">{html.escape(src_desc)}</div>
    </div>
    <div class="footer">
      <span>{footer_left}</span>
      <span>&#128197; {html.escape(footer_gen)}: {print_date}</span>
    </div>
  </div>
  <script{nonce_attr}>
    document.getElementById('printBriefingBtn')?.addEventListener('click', function () {{
      window.print();
    }});
    if (window.location.search.indexOf('autoprint=true') !== -1) {{
      window.addEventListener('load', function () {{
        setTimeout(function () {{ window.print(); }}, 350);
      }});
    }}
  </script>
</body>
</html>"""
