"""Bilingual rich scheme metadata enrichment for cards, comparison, and analytics."""

from typing import Any

# Curated rich metadata matching key AP & National health schemes so UI displays
# financial limits, coverage badges, helplines, and exclusions identically to v2.
_CURATED_SCHEME_METADATA: dict[str, dict[str, Any]] = {
    "Dr. NTR Vaidya Seva (AP Cashless Hospital Care)": {
        "benefit_amount": "Up to ₹25,00,000 per family per year",
        "benefit_amount_te": "కుటుంబానికి సంవత్సరానికి ₹25,00,000 వరకు నగదు రహిత చికిత్స",
        "benefit_amount_hi": "प्रति परिवार प्रति वर्ष ₹25,00,000 तक कैशलेस उपचार",
        "coverage_type": "Cashless Tertiary & Secondary Hospitalization",
        "coverage_type_te": "నగదు రహిత శస్త్రచికిత్స & ఇన్‌పేషెంట్ వైద్యం",
        "coverage_type_hi": "कैशलेस तृतीयक एवं द्वितीयक अस्पताल उपचार",
        "target_beneficiary": "Rice Card & BPL Families (< ₹5L annual income)",
        "target_beneficiary_te": "బియ్యం కార్డు / వార్షిక ఆదాయం ₹5 లక్షల లోపు కుటుంబాలు",
        "target_beneficiary_hi": "राइस कार्ड एवं बीपीएल परिवार (< ₹5 लाख वार्षिक आय)",
        "facility_type": "Empanelled Private & Government Network Hospitals",
        "facility_type_te": "నెట్‌వర్క్ ప్రభుత్వ మరియు ప్రైవేట్ ఆసుపత్రులు",
        "facility_type_hi": "सूचीबद्ध सरकारी एवं निजी नेटवर्क अस्पताल",
        "application_mode": "Offline at Aarogya Mithra Desk / Grama Sachivalayam",
        "application_mode_te": "ఆరోగ్య మిత్ర హెల్ప్ డెస్క్ / గ్రామ సచివాలయం",
        "application_mode_hi": "आरोग्य मित्र सहायता केंद्र / ग्राम सचिवालय (ऑफलाइन)",
        "processing_time": "Instant Pre-Authorization for Emergency Cases",
        "processing_time_te": "అత్యవసర కేసులకు తక్షణ ప్రీ-ఆథరైజేషన్",
        "processing_time_hi": "आपातकालीन मामलों के लिए तत्काल पूर्व-स्वीकृति",
        "validity_period": "Annual Auto-Renewal with Rice Card",
        "validity_period_te": "రేషన్/బియ్యం కార్డు ఉన్నంత వరకు వార్షిక పునరుద్ధరణ",
        "validity_period_hi": "राइस कार्ड के साथ वार्षिक स्वतः नवीनीकरण",
        "helpline_numbers": ["104", "1800-599-1111"],
        "key_treatments": [
            "Heart Bypass & Valve Surgery",
            "Kidney Transplant & Cancer Oncology",
            "Orthopedic & Joint Replacements",
            "Neurosurgery & Trauma Care",
        ],
        "key_treatments_te": [
            "గుండె బైపాస్ & వాల్వ్ ఆపరేషన్లు",
            "కిడ్నీ మార్పిడి & క్యాన్సర్ చికిత్స",
            "ఎముకలు & కీళ్ల మార్పిడి శస్త్రచికిత్సలు",
            "న్యూరోసర్జరీ & అత్యవసర ట్రామా కేర్",
        ],
        "key_treatments_hi": [
            "हृदय बाईपास एवं वाल्व सर्जरी",
            "किडनी प्रत्यारोपण एवं कैंसर उपचार",
            "हड्डी एवं जोड़ प्रत्यारोपण सर्जरी",
            "न्यूरोसर्जरी एवं आपातकालीन ट्रॉमा देखभाल",
        ],
        "exclusions": [
            "Cosmetic plastic surgeries not medically indicated",
            "Unlisted routine outpatient consultations outside follow-up package",
        ],
        "exclusions_te": [
            "సౌందర్య శస్త్రచికిత్సలు (వైద్య అవసరం లేనివి)",
            "ప్యాకేజీలో లేని సాధారణ ఓపీ కన్సల్టేషన్లు",
        ],
        "exclusions_hi": [
            "गैर-चिकित्सीय कॉस्मेटिक प्लास्टिक सर्जरी",
            "फॉलो-अप पैकेज से बाहर सामान्य ओपीडी परामर्श",
        ],
    },
    "Ayushman Bharat - PMJAY (National Health Protection Mission)": {
        "benefit_amount": "₹5,00,000 per family per annum (cashless)",
        "benefit_amount_te": "కుటుంబానికి సంవత్సరానికి ₹5,00,000 వరకు నగదు రహిత చికిత్స",
        "benefit_amount_hi": "प्रति परिवार प्रति वर्ष ₹5,00,000 तक कैशलेस उपचार",
        "coverage_type": "Cashless Secondary & Tertiary Care + Senior 70+ Cover",
        "coverage_type_te": "దేశవ్యాప్తంగా పోర్టబుల్ నగదు రహిత చికిత్స",
        "coverage_type_hi": "कैशलेस द्वितीयक व तृतीयक उपचार + 70+ वरिष्ठ नागरिक कवर",
        "target_beneficiary": "SECC families & all Senior Citizens aged 70+",
        "target_beneficiary_te": "అర్హులైన కుటుంబాలు మరియు 70+ వయోవృద్ధులు అందరూ",
        "target_beneficiary_hi": "SECC परिवार एवं 70+ वर्ष के सभी वरिष्ठ नागरिक",
        "facility_type": "PM-JAY Empanelled Public & Private Hospitals Across India",
        "facility_type_te": "భారతదేశం అంతటా PM-JAY నెట్‌వర్క్ ఆసుపత్రులు",
        "facility_type_hi": "पूरे भारत में पीएम-जेएवाई सूचीबद्ध सरकारी व निजी अस्पताल",
        "application_mode": "Beneficiary Portal / ABHA / Aarogya Mithra Desk",
        "application_mode_te": "ఆన్లైన్ పోర్టల్ / ABHA / ఆరోగ్య మిత్ర డెస్క్",
        "application_mode_hi": "लाभार्थी पोर्टल / ABHA / आरोग्य मित्र केंद्र",
        "processing_time": "Instant e-KYC Ayushman Card Verification",
        "processing_time_te": "తక్షణ e-KYC ఆయుష్మాన్ కార్డు ధృవీకరణ",
        "processing_time_hi": "तत्काल ई-केवाईसी आयुष्मान कार्ड सत्यापन",
        "validity_period": "Annual Renewable Health Cover",
        "validity_period_te": "ప్రతి సంవత్సరం పునరుద్ధరించబడే ఆరోగ్య బీమా",
        "validity_period_hi": "वार्षिक नवीकरणीय स्वास्थ्य सुरक्षा कवर",
        "helpline_numbers": ["14555", "1800111565"],
        "key_treatments": [
            "Cardiology & Cardiothoracic Surgery",
            "Medical & Surgical Oncology",
            "Neonatal & Pediatric Intensive Care",
            "3-Day Pre & 15-Day Post Hospitalization Medicines",
        ],
        "key_treatments_te": [
            "గుండె శస్త్రచికిత్సలు",
            "క్యాన్సర్ మందులు & చికిత్స",
            "నవజాత శిశు అత్యవసర వైద్యం",
            "చికిత్సకు ముందు 3 రోజులు, తర్వాత 15 రోజుల ఉచిత మందులు",
        ],
        "key_treatments_hi": [
            "हृदय रोग एवं कार्डियोथोरेसिक सर्जरी",
            "मेडिकल एवं सर्जिकल कैंसर उपचार",
            "नवजात एवं बाल गहन देखभाल (NICU/PICU)",
            "भर्ती से 3 दिन पहले व छुट्टी के 15 दिन बाद तक मुफ्त दवाएं",
        ],
    },
    "Ayushman Bharat PM-JAY (National Health Cover)": {
        "benefit_amount": "₹5,00,000 per family per annum (cashless)",
        "benefit_amount_te": "కుటుంబానికి సంవత్సరానికి ₹5,00,000 వరకు నగదు రహిత చికిత్స",
        "benefit_amount_hi": "प्रति परिवार प्रति वर्ष ₹5,00,000 तक कैशलेस उपचार",
        "helpline_numbers": ["14555", "1800111565"],
    },
    "Dr. YSR Aarogya Asara (Post-Operative Financial Allowance)": {
        "benefit_amount": "₹225/day up to ₹5,000 per month (recovery allowance)",
        "benefit_amount_te": "రోజుకు ₹225 చొప్పున నెలకు ₹5,000 వరకు విశ్రాంతి భృతి",
        "benefit_amount_hi": "₹225 प्रतिदिन, अधिकतम ₹5,000 प्रति माह (स्वास्थ्य लाभ भत्ता)",
        "coverage_type": "Post-Surgery Livelihood Sustenance Allowance (DBT)",
        "coverage_type_te": "ఆపరేషన్ తర్వాత విశ్రాంతి సమయంలో జీవనోపాధి భృతి",
        "coverage_type_hi": "सर्जरी के बाद विश्राम अवधि हेतु आजीविका भत्ता (DBT)",
        "target_beneficiary": "Vaidya Seva beneficiaries post listed surgeries",
        "target_beneficiary_te": "వైద్య సేవ ద్వారా ఆపరేషన్ చేయించుకున్న రోగులు",
        "target_beneficiary_hi": "सूचीबद्ध सर्जरी के बाद वैद्य सेवा लाभार्थी रोगी",
        "helpline_numbers": ["104", "1902"],
    },
    "Pradhan Mantri Matru Vandana Yojana (PMMVY)": {
        "benefit_amount": "₹5,000 to ₹6,000 Direct Bank Transfer (DBT)",
        "benefit_amount_te": "నేరుగా బ్యాంకు ఖాతాలో ₹5,000 నుండి ₹6,000 నగదు సాయం",
        "benefit_amount_hi": "सीधे बैंक खाते में ₹5,000 से ₹6,000 नकद सहायता (DBT)",
        "coverage_type": "Maternal Nutrition & Wage Compensation DBT",
        "coverage_type_te": "గర్భిణీ పోషణ & వేతన నష్ట పరిహారం (DBT)",
        "coverage_type_hi": "मातृ पोषण एवं मजदूरी क्षतिपूर्ति (DBT)",
        "target_beneficiary": "Pregnant & Lactating Mothers",
        "target_beneficiary_te": "గర్భిణీ స్త్రీలు మరియు బాలింతలు",
        "target_beneficiary_hi": "गर्भवती एवं स्तनपान कराने वाली माताएं",
        "helpline_numbers": ["104", "181"],
    },
    "National TB Elimination Programme & Ni-kshay Poshan (NTEP)": {
        "benefit_amount": "Free Complete DOTS Therapy + ₹500–₹1,000/month Nutrition DBT",
        "benefit_amount_te": "ఉచిత పూర్తి టీబీ మందులు + నెలకు ₹500–₹1,000 పోషకాహార భృతి",
        "benefit_amount_hi": "निःशुल्क पूर्ण DOTS चिकित्सा + ₹500–₹1,000/माह पोषण सहायता",
        "coverage_type": "Free Diagnostics, DOTS Medication & Monthly Nutritional DBT",
        "coverage_type_te": "ఉచిత పరీక్షలు, పూర్తి మందులు & నెలవారీ పోషణ నగదు సాయం",
        "coverage_type_hi": "निःशुल्क जांच, DOTS दवाएं एवं मासिक पोषण DBT सहायता",
        "helpline_numbers": ["104", "1800116666"],
    },
    "AP 108 Emergency Ambulance Service": {
        "benefit_amount": "100% Free 24x7 Emergency Life-Support Transport",
        "benefit_amount_te": "100% ఉచిత 24/7 అత్యవసర అంబులెన్స్ సేవ",
        "benefit_amount_hi": "100% निःशुल्क 24x7 आपातकालीन जीवन रक्षक एम्बुलेंस सेवा",
        "helpline_numbers": ["108"],
    },
    "AP 104 Mobile Medical Units": {
        "benefit_amount": "100% Free Village-Level Doctor Checkup, BP/Sugar Drugs & Advisory",
        "benefit_amount_te": "గ్రామాల్లో ఉచిత వైద్య పరీక్షలు, బిపి/షుగర్ మందులు & సలహాలు",
        "benefit_amount_hi": "गांव में निःशुल्क डॉक्टर जांच, बीपी/शुगर दवाएं एवं परामर्श",
        "helpline_numbers": ["104"],
    },
    "eSanjeevani National Telemedicine Service": {
        "benefit_amount": "100% Free Online Specialist Doctor Video Consultation",
        "benefit_amount_te": "100% ఉచిత ఆన్‌లైన్ వైద్య వీడియో కన్సల్టేషన్ & ఇ-ప్రిస్క్రిప్షన్",
        "benefit_amount_hi": "100% निःशुल्क ऑनलाइन विशेषज्ञ डॉक्टर वीडियो परामर्श",
        "helpline_numbers": ["104", "1800111565"],
    },
}


def _split_bullet_points(text: str) -> list[str]:
    """Split English/Telugu/Hindi sentence text into concise list items for Compare modal."""
    if not text or not isinstance(text, str):
        return []
    normalized = text.replace("\n", ". ").replace("। ", ". ").replace("।", ". ")
    raw_parts = [part.strip(" •-*\t\r\n") for part in normalized.split(". ")]
    items = [part for part in raw_parts if len(part) > 4]
    return items[:4]


def enrich_scheme_entry(name: str, data: dict[str, Any]) -> dict[str, Any]:
    """Augment a validated scheme dictionary in-place with v2 rich UI metadata."""
    meta = _CURATED_SCHEME_METADATA.get(name)
    if meta:
        for key, value in meta.items():
            data.setdefault(key, value)

    if not data.get("helpline_numbers"):
        cat_lower = (data.get("category") or "").lower()
        name_lower = name.lower()
        if "108" in name_lower or "ambulance" in cat_lower:
            data["helpline_numbers"] = ["108", "104"]
        elif "mental" in cat_lower or "manas" in name_lower:
            data["helpline_numbers"] = ["14416", "104"]
        elif "matern" in cat_lower or "pregnan" in cat_lower or "child" in cat_lower:
            data["helpline_numbers"] = ["104", "102", "181"]
        elif "ayushman" in name_lower or "pmjay" in name_lower:
            data["helpline_numbers"] = ["14555", "104"]
        else:
            data["helpline_numbers"] = ["104"]

    simplified = data.get("simplified") or {}
    telugu = data.get("telugu") or {}
    hindi = data.get("hindi") or {}

    if not data.get("benefit_amount") and simplified.get("benefits"):
        first_benefit = simplified["benefits"].split(".")[0].strip()
        if first_benefit:
            data["benefit_amount"] = first_benefit[:140]
    if not data.get("benefit_amount_te") and telugu.get("benefits"):
        first_benefit_te = telugu["benefits"].split(".")[0].strip()
        if first_benefit_te:
            data["benefit_amount_te"] = first_benefit_te[:160]
    if not data.get("benefit_amount_hi") and hindi.get("benefits"):
        first_benefit_hi = hindi["benefits"].split("।")[0].split(".")[0].strip()
        if first_benefit_hi:
            data["benefit_amount_hi"] = first_benefit_hi[:160]

    if not data.get("target_beneficiary") and simplified.get("eligibility"):
        data["target_beneficiary"] = simplified["eligibility"].split(".")[0].strip()[:140]
    if not data.get("target_beneficiary_te") and telugu.get("eligibility"):
        data["target_beneficiary_te"] = telugu["eligibility"].split(".")[0].strip()[:160]
    if not data.get("target_beneficiary_hi") and hindi.get("eligibility"):
        data["target_beneficiary_hi"] = hindi["eligibility"].split("।")[0].split(".")[0].strip()[:160]

    if not data.get("benefits"):
        data["benefits"] = _split_bullet_points(simplified.get("benefits", ""))
    if not data.get("benefits_te"):
        data["benefits_te"] = _split_bullet_points(telugu.get("benefits", ""))
    if not data.get("benefits_hi"):
        data["benefits_hi"] = _split_bullet_points(hindi.get("benefits", ""))
    if not data.get("eligibility_criteria"):
        data["eligibility_criteria"] = _split_bullet_points(simplified.get("eligibility", ""))
    if not data.get("eligibility_criteria_te"):
        data["eligibility_criteria_te"] = _split_bullet_points(telugu.get("eligibility", ""))
    if not data.get("eligibility_criteria_hi"):
        data["eligibility_criteria_hi"] = _split_bullet_points(hindi.get("eligibility", ""))

    return data
