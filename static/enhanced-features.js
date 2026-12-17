
// Toast Notification System
window.showToast = function(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        document.body.appendChild(container);
    }
    
    // Deduplicate: avoid showing identical message if already visible
    const existing = Array.from(container.children).find(t => t.textContent === message && !t.classList.contains('hiding'));
    if (existing) {
        return;
    }

    // Limit maximum visible toasts to 2 so they do not cover screen content
    while (container.children.length >= 2) {
        container.removeChild(container.firstChild);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('hiding');
        toast.addEventListener('animationend', () => {
            toast.remove();
            if (container.children.length === 0) {
                container.remove();
            }
        });
    }, 4000);
};


window.escapeHtml = function(value) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    };
    return String(value || '').replace(/[&<>"']/g, char => map[char]);
};

// CSRF Header Helper
function getCsrfHeader() {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? { 'X-CSRFToken': meta.getAttribute('content') } : {};
}

// ==================== Unified Audio Orchestrator ====================
// Uses window.AudioController as the single source of truth for all audio

function speakText(text, lang, btn) {
    if (!text || !text.trim()) return;
    if (window.AudioController && typeof window.AudioController.play === 'function') {
        return window.AudioController.play(text, { lang: lang, triggerBtn: btn });
    }
}

function speakPageAloud(btn) {
    if (window.AudioController && typeof window.AudioController.speakPageAloud === 'function') {
        if (window.AudioController.isPlaying()) {
            window.AudioController.pause();
            return;
        }
        if (window.AudioController.isPaused()) {
            window.AudioController.resume();
            return;
        }
        return window.AudioController.speakPageAloud(btn);
    }
}

function stopSpeech() {
    if (window.AudioController && typeof window.AudioController.stop === 'function') {
        return window.AudioController.stop();
    }
}

window.speakText = speakText;
window.speakPageAloud = speakPageAloud;
window.stopSpeech = stopSpeech;

window.SmartGovSearch = window.SmartGovSearch || {
    renderSchemeCardHTML(name, data, langOrIsEn, isFavorite) {
        const lang = typeof langOrIsEn === 'string'
            ? langOrIsEn
            : (langOrIsEn === true ? 'en' : (langOrIsEn === false ? 'te' : (window.getLang ? window.getLang() : 'en')));
        const levelClass = data.level === 'Andhra Pradesh' ? 'ap' : '';
        const levelLabel = window.SmartGovI18n ? window.SmartGovI18n.translateLevel(data.level, lang) : (data.level || '');
        const categoryLabel = window.SmartGovI18n ? window.SmartGovI18n.translateCategory(data.category, lang) : (data.category || '');
        const primaryTitle = window.SmartGovI18n
            ? window.SmartGovI18n.getLocalizedSchemeName(Object.assign({ name }, data), lang)
            : (lang === 'en' ? name : (lang === 'hi' ? (data.hindi_name || name) : (data.telugu_name || name)));
        const secondaryTitle = categoryLabel;
        const desc = window.SmartGovI18n
            ? window.SmartGovI18n.getLocalizedSchemeDescription(Object.assign({ name }, data), lang)
            : (lang === 'en' ? (data.english_description || data.simplified?.benefits || '') : (lang === 'hi' ? (data.hindi_description || data.hindi?.benefits || '') : (data.telugu_description || data.telugu?.benefits || '')));
        return `
            <div class="scheme-card" data-scheme="${window.escapeHtml(name)}">
                <div class="card-top">
                    <span class="level-badge ${levelClass}">${window.escapeHtml(levelLabel)}</span>
                    <button type="button" class="favorite-btn ${isFavorite ? 'active' : ''}" data-scheme="${window.escapeHtml(name)}" aria-label="Favorite">${isFavorite ? '★' : '☆'}</button>
                </div>
                <h2>${window.escapeHtml(primaryTitle)}</h2>
                <p>${window.escapeHtml(secondaryTitle)}</p>
                <span class="category">${window.escapeHtml(categoryLabel)}</span>
                <p class="card-summary">${window.escapeHtml(desc)}</p>
            </div>
        `;
    }
};

async function requestTtsAudioUrl(text) {
    const rawLang = window.getLang ? window.getLang() : 'en';
    const lang = rawLang === 'te' ? 'te' : (rawLang === 'hi' ? 'hi' : 'en');
    const response = await fetch('/api/tts', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(typeof getCsrfHeader === 'function' ? getCsrfHeader() : {})
        },
        body: JSON.stringify({ text, lang })
    });
    if (!response.ok) return null;
    return response.json();
}

// ==================== Eligibility Checker ====================

function buildEligibilityChecker(scheme) {
    const questions = scheme.eligibility_questions || [];
    if (!questions.length) return '';

    const lang = window.getLang ? window.getLang() : 'en';
    const quizTitle = window.t ? window.t('quizTitle') : '🎯 Eligibility Check';
    const btnYesLabel = window.t ? window.t('btnYes') : 'Yes';
    const btnNoLabel = window.t ? window.t('btnNo') : 'No';

    let html = `<div class="eligibility-checker"><strong>${quizTitle}</strong>`;
    questions.forEach((q, idx) => {
        const saved = localStorage.getItem(`eligibility_${window.currentSchemeName}_q${idx}`) ||
                      localStorage.getItem(`eligibility_q${idx}`) || '';
        const yesClass = saved === 'yes' ? 'yes' : '';
        const noClass = saved === 'no' ? 'no' : '';
        let qText = '';
        if (lang === 'en') qText = q.question_en || q.question || q.question_te || '';
        else if (lang === 'hi') qText = q.question_hi || q.question_en || q.question || '';
        else qText = q.question_te || q.question_en || q.question || '';

        html += `
            <div class="question-item">
                <p>${window.escapeHtml(qText)}</p>
                <div class="yes-no-buttons">
                    <button class="yes-no-btn ${yesClass}" type="button" data-idx="${idx}" data-answer="yes">✓ ${btnYesLabel}</button>
                    <button class="yes-no-btn ${noClass}" type="button" data-idx="${idx}" data-answer="no">✗ ${btnNoLabel}</button>
                </div>
            </div>
        `;
    });
    html += '</div>';
    return html;
}

function recordEligibilityAnswer(questionIdx, answer, event) {
    const target = event ? event.target : null;
    if (!target) return;
    const parentDiv = target.closest('.question-item');
    if (!parentDiv) return;

    const buttons = parentDiv.querySelectorAll('.yes-no-btn');
    buttons.forEach(btn => btn.classList.remove('yes', 'no'));
    target.classList.add(answer);

    // Save to namespaced key
    if (window.currentSchemeName) {
        localStorage.setItem(`eligibility_${window.currentSchemeName}_q${questionIdx}`, answer);
    } else {
        localStorage.setItem(`eligibility_q${questionIdx}`, answer);
    }

    // Provide haptic feedback if available
    if (navigator.vibrate) {
        navigator.vibrate(50);
    }
}

// ==================== Document Checklist ====================

function buildDocumentChecklist(scheme) {
    const docs = scheme.required_documents || [];
    if (!docs.length) return '';

    const lang = window.getLang ? window.getLang() : 'en';
    const checklistTitle = window.t ? window.t('docChecklistTitle') : '📋 Document Checklist';
    const optLabel = window.t ? ` ${window.t('docOptional')}` : ' (Optional)';
    const mandLabel = window.t ? ` ${window.t('docMandatory')}` : ' (Mandatory)';

    let html = `<div class="document-checklist"><strong>${checklistTitle}</strong>`;
    docs.forEach((doc, idx) => {
        const optional = doc.optional ? optLabel : mandLabel;
        let docName = '';
        if (lang === 'en') docName = doc.name || doc.name_en || doc.name_te || '';
        else if (lang === 'hi') docName = doc.name_hi || doc.name || '';
        else docName = doc.name_te || doc.name || '';
        const schemeName = window.currentSchemeName || '';
        const saved = localStorage.getItem(`doc_check_${schemeName}_${idx}`) === 'true';
        const checkedAttr = saved ? 'checked' : '';

        html += `
            <div class="checklist-item">
                <input type="checkbox" id="doc_${idx}" ${checkedAttr} class="doc-check-box" data-idx="${idx}" data-scheme="${window.escapeHtml(schemeName)}">
                <label for="doc_${idx}">${window.escapeHtml(docName)}${optional}</label>
            </div>
        `;
    });
    html += '</div>';
    return html;
}

function saveDocumentCheck(schemeName, docIdx) {
    const checkbox = document.querySelector(`.checklist-item input[type="checkbox"][data-idx="${docIdx}"]`);
    if (!checkbox) return;

    const key = `doc_check_${schemeName}_${docIdx}`;
    localStorage.setItem(key, checkbox.checked);

    // Provide haptic feedback
    if (navigator.vibrate) {
        navigator.vibrate([50, 30]);
    }
}

function printFullScheme(schemeName) {
    const lang = window.getLang ? window.getLang() : 'en';
    const isEn = lang === 'en';
    const isHi = lang === 'hi';
    const sName = schemeName || window.currentSchemeName || (window.schemesCatalog ? Object.keys(window.schemesCatalog)[0] : '');
    const scheme = window.schemesCatalog?.[sName] || {};
    
    const printWindow = window.open('', '', 'width=850,height=1050');
    if (!printWindow) {
        const blockedMsg = isEn ? 'Popup blocked. Please allow popups to print.' : (isHi ? 'पॉपअप अवरुद्ध है। प्रिंट करने के लिए पॉपअप की अनुमति दें।' : 'పాప్‌అప్ బ్లాక్ చేయబడింది. దయచేసి పాప్‌అప్‌లను అనుమతించండి.');
        window.showToast(blockedMsg, 'error');
        return;
    }

    const displayName = isEn ? sName : (isHi ? (scheme.hindi_name || sName) : (scheme.telugu_name || sName));
    const category = window.translateCategory ? window.translateCategory(scheme.category, lang) : (scheme.category || (isEn ? 'Public Health & Citizen Welfare' : (isHi ? 'जन स्वास्थ्य एवं नागरिक कल्याण' : 'ప్రజా ఆరోగ్యం మరియు సంక్షేమం')));

    const desc = isEn
        ? (scheme.english_description || scheme.simplified?.benefits || scheme.simplified?.description || '')
        : (isHi ? (scheme.hindi_description || scheme.hindi?.benefits || '') : (scheme.telugu_description || scheme.telugu?.benefits || scheme.telugu?.description || ''));
    const elig = isEn
        ? (scheme.simplified?.eligibility || 'All resident families with valid ration card or prescribed income limits.')
        : (isHi ? (scheme.hindi?.eligibility || 'निर्धारित आय सीमा या राशन कार्ड वाले पात्र परिवार।') : (scheme.telugu?.eligibility || 'ఆంధ్రప్రదేశ్ నివాసితులు, చెల్లుబాటు అయ్యే రేషన్ కార్డు గల కుటుంబాలు.'));
    const benefits = isEn
        ? (scheme.simplified?.benefits || scheme.english_description || '')
        : (isHi ? (scheme.hindi?.benefits || scheme.hindi_description || '') : (scheme.telugu?.benefits || scheme.telugu_description || ''));

    let docs = [];
    if (scheme.required_documents && scheme.required_documents.length > 0) {
        docs = scheme.required_documents.map(d => ({
            name: isEn ? (d.name || d.name_en) : (isHi ? (d.name_hi || d.name) : (d.name_te || d.name)),
            mandatory: d.mandatory !== false
        }));
    } else if (isHi && scheme.hindi?.documents) {
        docs = scheme.hindi.documents.split(',').map(d => ({ name: d.trim(), mandatory: true }));
    } else if (!isEn && !isHi && scheme.telugu?.documents) {
        docs = scheme.telugu.documents.split(',').map(d => ({ name: d.trim(), mandatory: true }));
    } else {
        docs = [
            { name: isEn ? 'Aadhaar Card of Patient / Beneficiary' : (isHi ? 'रोगी / लाभार्थी का आधार कार्ड' : 'రోగి / లబ్ధిదారుని ఆధార్ కార్డు'), mandatory: true },
            { name: isEn ? 'White Rice Card / Health Card' : (isHi ? 'राशन कार्ड / स्वास्थ्य कार्ड' : 'తెల్ల రేషన్ కార్డు / బియ్యం కార్డు'), mandatory: true },
            { name: isEn ? 'Doctor Prescription & Medical Referral Slip' : (isHi ? 'डॉक्टर की पर्ची एवं रेफरल स्लिप' : 'డాక్టర్ ప్రిస్క్రిప్షన్ & రిఫరల్ పత్రం'), mandatory: true }
        ];
    }

    const steps = isEn
        ? (scheme.simplified?.steps || '1. Visit nearest Village/Ward Secretariat or Network Hospital. 2. Present documents at Help Desk. 3. Complete verification for cashless/free services.')
        : (isHi
            ? (scheme.hindi?.steps || '1. नजदीकी ग्राम/वार्ड सचिवालय या नेटवर्क अस्पताल जाएं। 2. सहायता केंद्र पर आधार व राशन कार्ड दिखाएं। 3. सत्यापन के बाद निःशुल्क/कैशलेस सेवा प्राप्त करें।')
            : (scheme.telugu?.steps || '1. సమీప గ్రామ/వార్డు సచివాలయం లేదా నెట్‌వర్క్ ఆసుపత్రిని సందర్శించండి. 2. ఆరోగ్య మిత్ర హెల్ప్ డెస్క్ వద్ద ఆధార్ మరియు రేషన్ కార్డు సమర్పించండి.'));

    const contact = isEn
        ? (scheme.contact_office || 'Grama/Ward Secretariat, Network Hospitals, Toll-free 104 / 1902')
        : (isHi ? (scheme.hindi?.contact_office || 'ग्राम/वार्ड सचिवालय, नेटवर्क अस्पताल, टोल-फ्री 104 / 1902') : (scheme.telugu?.contact_office || scheme.contact_office_te || 'గ్రామ/వార్డు సచివాలయం, నెట్‌వర్క్ ఆసుపత్రులు, టోల్ ఫ్రీ 104 / 1902'));
    const website = scheme.official_website || 'https://drntrvaidyaseva.ap.gov.in';
    const localeCode = isEn ? 'en-IN' : (isHi ? 'hi-IN' : 'te-IN');
    const printDate = new Date().toLocaleDateString(localeCode, { year: 'numeric', month: 'long', day: 'numeric' });
    const fontStack = isEn
        ? 'Arial, Helvetica, sans-serif'
        : (isHi ? '"Noto Sans Devanagari", Arial, sans-serif' : '"Noto Sans Telugu", Arial, sans-serif');
    const pageTitle = isEn
        ? `${displayName} - Official Scheme Details & Checklist`
        : (isHi ? `${displayName} - आधिकारिक योजना विवरण एवं सूची` : `${displayName} - పథకం పూర్తి వివరాలు మరియు చెక్‌లిస్ట్`);
    const govSubtitle = isEn
        ? 'Citizen Healthcare & Welfare Information Portal'
        : (isHi ? 'नागरिक स्वास्थ्य एवं कल्याण सूचना पोर्टल' : 'ఆంధ్రప్రదేశ్ పౌర ఆరోగ్య సమాచార వేదిక');
    const deptTitle = isEn
        ? 'Department of Health, Medical & Family Welfare'
        : (isHi ? 'स्वास्थ्य, चिकित्सा एवं परिवार कल्याण विभाग' : 'వైద్య, ఆరోగ్య మరియు కుటుంబ సంక్షేమ శాఖ');
    const lblOverview = isEn ? 'Scheme Overview' : (isHi ? 'योजना का संक्षिप्त विवरण' : 'పథకం వివరణ & లక్ష్యం');
    const lblElig = isEn ? 'Eligibility Criteria' : (isHi ? 'पात्रता मानदंड' : 'అర్హత ప్రమాణాలు');
    const lblBen = isEn ? 'Key Entitlements & Benefits' : (isHi ? 'मुख्य लाभ एवं सुविधाएं' : 'లబ్ధి మరియు ఉచిత చికిత్సలు');
    const lblDoc = isEn ? 'Required Documents Checklist' : (isHi ? 'आवश्यक दस्तावेज सूची' : 'అవసరమైన పత్రాల చెక్‌లిస్ట్');
    const lblStep = isEn ? 'How to Apply' : (isHi ? 'आवेदन प्रक्रिया' : 'దరఖాస్తు విధానం');
    const lblHelp = isEn ? 'Help Desks & Official Offices' : (isHi ? 'सहायता केंद्र एवं आधिकारिक कार्यालय' : 'సహాయ కేంద్రాలు & కార్యాలయాలు');
    const lblContact = isEn ? 'Contact Office:' : (isHi ? 'संपर्क कार्यालय:' : 'కార్యాలయం:');
    const lblHelplines = isEn ? 'Helplines:' : (isHi ? 'हेल्पलाइन:' : 'టోల్ ఫ్రీ హెల్ప్‌లైన్:');
    const helplinesVal = isEn ? '104 (Health Advice), 108 (Ambulance), 1902 (Citizen Helpline)' : (isHi ? '104 (स्वास्थ्य सलाह), 108 (आपात एम्बुलेंस), 1902 (नागरिक सहायता)' : '104 (వైద్య సలహా), 108 (అంబులెన్స్), 1902 (సహాయ కేంద్రం)');
    const lblPortal = isEn ? 'Official Portal:' : (isHi ? 'आधिकारिक वेबसाइट:' : 'అధికారిక వెబ్‌సైట్:');
    const lblMand = isEn ? '(Mandatory)' : (isHi ? '(अनिवार्य)' : '(తప్పనిసరి)');

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="${lang}">
        <head>
            <meta charset="UTF-8">
            <title>${window.escapeHtml(pageTitle)}</title>
            <style>
                @page { size: A4 portrait; margin: 12mm 15mm; }
                body {
                    font-family: ${fontStack};
                    color: #111827;
                    background: #ffffff;
                    margin: 0;
                    padding: 16px;
                    line-height: 1.5;
                    font-size: 11pt;
                }
                .sheet-container {
                    max-width: 800px;
                    margin: 0 auto;
                    border: 2px solid #0d5c4d;
                    border-radius: 8px;
                    padding: 24px;
                }
                .gov-header {
                    text-align: center;
                    border-bottom: 2px solid #0d5c4d;
                    padding-bottom: 12px;
                    margin-bottom: 16px;
                }
                .gov-subtitle {
                    font-size: 9.5pt;
                    font-weight: bold;
                    letter-spacing: 0.05em;
                    color: #0d5c4d;
                    text-transform: uppercase;
                    margin-bottom: 3px;
                }
                .gov-title {
                    font-size: 15pt;
                    font-weight: 800;
                    color: #064e3b;
                    margin: 0;
                }
                .scheme-hero {
                    background: #f0fdf4;
                    border: 1px solid #86efac;
                    border-radius: 6px;
                    padding: 12px 16px;
                    margin-bottom: 16px;
                }
                .scheme-name {
                    font-size: 14pt;
                    font-weight: 800;
                    color: #14532d;
                    margin: 0 0 2px 0;
                }
                .badge {
                    display: inline-block;
                    background: #0d5c4d;
                    color: #ffffff;
                    font-size: 8.5pt;
                    font-weight: 700;
                    padding: 2px 8px;
                    border-radius: 4px;
                    margin-top: 6px;
                }
                .sec-card { margin-bottom: 14px; page-break-inside: avoid; }
                .sec-card h3 {
                    font-size: 11.5pt;
                    font-weight: 750;
                    color: #0d5c4d;
                    margin: 0 0 4px 0;
                    border-bottom: 1px solid #e5e7eb;
                    padding-bottom: 3px;
                }
                .sec-card p { margin: 0; font-size: 10.5pt; color: #374151; }
                .checklist-grid { display: grid; grid-template-columns: 1fr; gap: 6px; margin-top: 6px; }
                .check-box-item {
                    display: flex; align-items: flex-start; gap: 10px; font-size: 10.5pt; color: #1f2937;
                    background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 4px; padding: 6px 10px;
                }
                .check-square {
                    width: 15px; height: 15px; border: 2px solid #0d5c4d; border-radius: 3px; flex-shrink: 0; margin-top: 2px;
                }
                .footer-meta {
                    text-align: center; border-top: 1px dashed #9ca3af; margin-top: 18px; padding-top: 10px;
                    font-size: 8.5pt; color: #6b7280;
                }
                @media print {
                    body { padding: 0; }
                    .sheet-container { border: 1.5px solid #0d5c4d; padding: 16px 20px; }
                }
            </style>
        </head>
        <body>
            <div class="sheet-container">
                <div class="gov-header">
                    <div class="gov-subtitle">${window.escapeHtml(govSubtitle)}</div>
                    <div class="gov-title">${window.escapeHtml(deptTitle)}</div>
                </div>

                <div class="scheme-hero">
                    <div class="scheme-name">${window.escapeHtml(displayName)}</div>
                    <span class="badge">📂 ${window.escapeHtml(category)}</span>
                </div>

                <div class="sec-card">
                    <h3>🏛️ ${window.escapeHtml(lblOverview)}</h3>
                    <p>${window.escapeHtml(desc)}</p>
                </div>

                <div class="sec-card">
                    <h3>👤 ${window.escapeHtml(lblElig)}</h3>
                    <p>${window.escapeHtml(elig)}</p>
                </div>

                <div class="sec-card">
                    <h3>🎁 ${window.escapeHtml(lblBen)}</h3>
                    <p>${window.escapeHtml(benefits)}</p>
                </div>

                <div class="sec-card">
                    <h3>📋 ${window.escapeHtml(lblDoc)}</h3>
                    <div class="checklist-grid">
                        ${docs.map(d => `
                            <div class="check-box-item">
                                <div class="check-square"></div>
                                <div><strong>${window.escapeHtml(d.name)}</strong> ${d.mandatory ? lblMand : ''}</div>
                            </div>
                        `).join('')}
                    </div>
                </div>

                <div class="sec-card">
                    <h3>📝 ${window.escapeHtml(lblStep)}</h3>
                    <p>${window.escapeHtml(steps)}</p>
                </div>

                <div class="sec-card">
                    <h3>📞 ${window.escapeHtml(lblHelp)}</h3>
                    <p><strong>${window.escapeHtml(lblContact)}</strong> ${window.escapeHtml(contact)}</p>
                    <p style="margin-top:4px;"><strong>${window.escapeHtml(lblHelplines)}</strong> ${window.escapeHtml(helplinesVal)}</p>
                    <p style="margin-top:4px;"><strong>${window.escapeHtml(lblPortal)}</strong> ${window.escapeHtml(website)}</p>
                </div>

                <div class="footer-meta">
                    SmartGovAI Health Portal • ${printDate}
                </div>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();
    setTimeout(() => {
        printWindow.print();
    }, 350);
}

function printDocumentChecklist(schemeName) {
    printFullScheme(schemeName);
}

function printSchemeQRCard(schemeName, slug, schemeData) {
    const lang = window.getLang ? window.getLang() : 'en';
    const isEn = lang === 'en';
    const isHi = lang === 'hi';
    if (!slug) {
        window.showToast(isEn ? 'QR code not available.' : (isHi ? 'QR कोड उपलब्ध नहीं है।' : 'QR కోడ్ అందుబాటులో లేదు.'), 'error');
        return;
    }

    const printWindow = window.open('', '', 'width=700,height=900');
    if (!printWindow) {
        window.showToast(isEn ? 'Popup blocked. Please allow popups to print.' : (isHi ? 'पॉपअप अवरुद्ध है। प्रिंट करने के लिए अनुमति दें।' : 'పాప్‌అప్ బ్లాక్ చేయబడింది. దయచేసి పాప్‌అప్‌లను అనుమతించండి.'), 'error');
        return;
    }

    const qrUrl = `/qr/${slug}.png`;
    const primaryHeading = isEn ? schemeName : (isHi ? (schemeData?.hindi_name || schemeName) : (schemeData?.telugu_name || schemeName));
    const secondaryHeading = window.translateCategory ? window.translateCategory(schemeData?.category || '', lang) : (schemeData?.category || '');
    const pageTitle = isEn ? `${window.escapeHtml(primaryHeading)} - Scheme Flyer` : (isHi ? `${window.escapeHtml(primaryHeading)} - QR कार्ड` : `${window.escapeHtml(primaryHeading)} - QR కార్డు`);
    const headerTitle = isEn ? 'SMARTGOVAI HEALTH / GOVERNMENT SCHEME' : (isHi ? 'SMARTGOVAI स्वास्थ्य / सरकारी योजना' : 'SMARTGOVAI ఆరోగ్య / ప్రభుత్వ పథకం');

    const eligTitle = isEn ? '👤 Who is Eligible?' : (isHi ? '👤 कौन पात्र है?' : '👤 ఎవరికి?');
    const eligText = isEn ? (schemeData?.simplified?.eligibility || '') : (isHi ? (schemeData?.hindi?.eligibility || '') : (schemeData?.telugu?.eligibility || ''));

    const benTitle = isEn ? '🎁 Key Benefits' : (isHi ? '🎁 मुख्य लाभ' : '🎁 ఏం లభిస్తుంది?');
    const benText = isEn ? (schemeData?.simplified?.benefits || '') : (isHi ? (schemeData?.hindi?.benefits || '') : (schemeData?.telugu?.benefits || ''));

    const docTitle = isEn ? '📋 Required Documents' : (isHi ? '📋 आवश्यक दस्तावेज' : '📋 ఏ పత్రాలు?');
    const docText = isEn ? (schemeData?.simplified?.documents || '') : (isHi ? (schemeData?.hindi?.documents || '') : (schemeData?.telugu?.documents || ''));

    const stepTitle = isEn ? '📝 How to Apply' : (isHi ? '📝 आवेदन कैसे करें?' : '📝 ఎలా దరఖాస్తు చేసుకోవాలి?');
    const stepText = isEn ? (schemeData?.simplified?.steps || '') : (isHi ? (schemeData?.hindi?.steps || '') : (schemeData?.telugu?.steps || ''));

    const qrInstruction = isEn
        ? 'Scan this QR code to view<br>complete scheme details'
        : (isHi ? 'इस QR कोड को स्कैन करके<br>योजना की पूरी जानकारी देखें' : 'ఈ QR కోడ్ను స్కాన్ చేసి<br>పథకం పూర్తి వివరాలను చూడండి');
    const footerDate = new Date().toLocaleDateString(isEn ? 'en-IN' : (isHi ? 'hi-IN' : 'te-IN'));
    const fontFamilyCss = isEn ? 'Arial, sans-serif' : (isHi ? '"Noto Sans Devanagari", Arial, sans-serif' : '"Noto Sans Telugu", Arial, sans-serif');

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="${lang}">
        <head>
            <meta charset="UTF-8">
            <title>${pageTitle}</title>
            <style>
                @media print {
                    body { font-family: ${fontFamilyCss}; margin: 0; padding: 20px; }
                    .card-container {
                        border: 2px solid #176b5b;
                        border-radius: 12px;
                        padding: 30px;
                        max-width: 600px;
                        margin: 0 auto;
                        page-break-inside: avoid;
                    }
                    .header { text-align: center; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px; }
                    .header h1 { color: #176b5b; margin: 0; font-size: 24px; }
                    .header h2 { color: #555; margin: 10px 0 0 0; font-size: 16px; font-weight: normal; }
                    .section { margin-bottom: 15px; }
                    .section h3 { color: #0d4b40; margin: 0 0 5px 0; font-size: 18px; display: flex; align-items: center; gap: 8px; }
                    .section p { margin: 0; color: #333; line-height: 1.5; font-size: 14px; }
                    .qr-section { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 2px dashed #eee; }
                    .qr-section img { width: 180px; height: 180px; border: 4px solid #fff; outline: 1px solid #ccc; }
                    .qr-section p { margin-top: 10px; font-weight: bold; color: #176b5b; font-size: 16px; }
                    .footer { text-align: center; margin-top: 20px; color: #777; font-size: 12px; }
                    button, .no-print { display: none !important; }
                }
                body { font-family: ${fontFamilyCss}; background: #f9f9f9; padding: 20px; }
                .card-container { background: #fff; border: 2px solid #176b5b; border-radius: 12px; padding: 30px; max-width: 600px; margin: 0 auto; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
                .header { text-align: center; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 20px; }
                .header h1 { color: #176b5b; margin: 0; font-size: 24px; }
                .header h2 { color: #555; margin: 10px 0 0 0; font-size: 16px; font-weight: normal; }
                .section { margin-bottom: 15px; }
                .section h3 { color: #0d4b40; margin: 0 0 5px 0; font-size: 18px; }
                .section p { margin: 0; color: #333; line-height: 1.5; font-size: 14px; }
                .qr-section { text-align: center; margin-top: 30px; padding-top: 20px; border-top: 2px dashed #eee; }
                .qr-section img { width: 180px; height: 180px; border: 4px solid #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
                .qr-section p { margin-top: 10px; font-weight: bold; color: #176b5b; font-size: 16px; }
                .footer { text-align: center; margin-top: 20px; color: #777; font-size: 12px; }
            </style>
        </head>
        <body>
            <div class="card-container">
                <div class="header">
                    <h2>${headerTitle}</h2>
                    <h1>${window.escapeHtml(primaryHeading)}</h1>
                    ${secondaryHeading ? `<h2>${window.escapeHtml(secondaryHeading)}</h2>` : ''}
                </div>

                <div class="section">
                    <h3>${eligTitle}</h3>
                    <p>${window.escapeHtml(eligText)}</p>
                </div>

                <div class="section">
                    <h3>${benTitle}</h3>
                    <p>${window.escapeHtml(benText)}</p>
                </div>

                <div class="section">
                    <h3>${docTitle}</h3>
                    <p>${window.escapeHtml(docText)}</p>
                </div>

                <div class="section">
                    <h3>${stepTitle}</h3>
                    <p>${window.escapeHtml(stepText)}</p>
                </div>

                <div class="qr-section">
                    <img src="${qrUrl}" alt="Scheme QR Code">
                    <p>${qrInstruction}</p>
                </div>

                <div class="footer">
                    SmartGovAI - ${footerDate}
                </div>
            </div>
        </body>
        </html>
    `);
    printWindow.document.close();

    // Delay print to ensure content loads
    setTimeout(() => {
        printWindow.print();
    }, 500);
}

// ==================== Rich Scheme Information ====================

function buildRichSchemeDetails(scheme) {
    if (!scheme) return '';
    const lang = window.getLang ? window.getLang() : 'en';
    const isEn = lang === 'en';
    const isHi = lang === 'hi';

    const pickField = (enKey, teKey, hiKey) => {
        if (isEn) return scheme[enKey] || '';
        if (isHi) return scheme[hiKey] || scheme[enKey] || '';
        return scheme[teKey] || scheme[enKey] || '';
    };

    const coverageType = pickField('coverage_type', 'coverage_type_te', 'coverage_type_hi');
    const benefitAmount = pickField('benefit_amount', 'benefit_amount_te', 'benefit_amount_hi');
    const targetBeneficiary = pickField('target_beneficiary', 'target_beneficiary_te', 'target_beneficiary_hi');
    const facilityType = pickField('facility_type', 'facility_type_te', 'facility_type_hi');
    const applicationMode = pickField('application_mode', 'application_mode_te', 'application_mode_hi');
    const processingTime = pickField('processing_time', 'processing_time_te', 'processing_time_hi');
    const validityPeriod = pickField('validity_period', 'validity_period_te', 'validity_period_hi');

    const keyTreatments = isEn
        ? scheme.key_treatments
        : (isHi ? (scheme.key_treatments_hi || scheme.key_treatments) : (scheme.key_treatments_te || scheme.key_treatments));
    const helplineNumbers = scheme.helpline_numbers || [];
    const exclusions = isEn
        ? scheme.exclusions
        : (isHi ? (scheme.exclusions_hi || scheme.exclusions) : (scheme.exclusions_te || scheme.exclusions));

    const hasParams = coverageType || benefitAmount || targetBeneficiary || facilityType || applicationMode || processingTime || validityPeriod;
    const hasTreatments = Array.isArray(keyTreatments) && keyTreatments.length > 0;
    const hasHelplines = Array.isArray(helplineNumbers) && helplineNumbers.length > 0;
    const hasExclusions = Array.isArray(exclusions) && exclusions.length > 0;

    if (!hasParams && !hasTreatments && !hasHelplines && !hasExclusions) {
        return '';
    }

    const t = window.t || (k => k);
    let html = '<div class="rich-scheme-details-container">';

    // 1. Key Scheme Parameters Grid
    if (hasParams) {
        html += `
            <div class="rich-params-section">
                <h3 class="rich-section-title">⚡ ${window.escapeHtml(t('keyParametersTitle'))}</h3>
                <div class="rich-params-grid">
                    ${benefitAmount ? `
                        <div class="rich-param-card highlight-card">
                            <div class="rich-param-icon">💰</div>
                            <div class="rich-param-content">
                                <span class="rich-param-label">${window.escapeHtml(t('benefitAmountLabel'))}</span>
                                <strong class="rich-param-value highlight-val">${window.escapeHtml(benefitAmount)}</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${coverageType ? `
                        <div class="rich-param-card">
                            <div class="rich-param-icon">🛡️</div>
                            <div class="rich-param-content">
                                <span class="rich-param-label">${window.escapeHtml(t('coverageTypeLabel'))}</span>
                                <strong class="rich-param-value">${window.escapeHtml(coverageType)}</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${targetBeneficiary ? `
                        <div class="rich-param-card">
                            <div class="rich-param-icon">👥</div>
                            <div class="rich-param-content">
                                <span class="rich-param-label">${window.escapeHtml(t('targetBeneficiaryLabel'))}</span>
                                <strong class="rich-param-value">${window.escapeHtml(targetBeneficiary)}</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${facilityType ? `
                        <div class="rich-param-card">
                            <div class="rich-param-icon">🏥</div>
                            <div class="rich-param-content">
                                <span class="rich-param-label">${window.escapeHtml(t('facilityTypeLabel'))}</span>
                                <strong class="rich-param-value">${window.escapeHtml(facilityType)}</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${applicationMode ? `
                        <div class="rich-param-card">
                            <div class="rich-param-icon">📝</div>
                            <div class="rich-param-content">
                                <span class="rich-param-label">${window.escapeHtml(t('applicationModeLabel'))}</span>
                                <strong class="rich-param-value">${window.escapeHtml(applicationMode)}</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${processingTime ? `
                        <div class="rich-param-card">
                            <div class="rich-param-icon">⏱️</div>
                            <div class="rich-param-content">
                                <span class="rich-param-label">${window.escapeHtml(t('processingTimeLabel'))}</span>
                                <strong class="rich-param-value">${window.escapeHtml(processingTime)}</strong>
                            </div>
                        </div>
                    ` : ''}
                    ${validityPeriod ? `
                        <div class="rich-param-card">
                            <div class="rich-param-icon">⏳</div>
                            <div class="rich-param-content">
                                <span class="rich-param-label">${window.escapeHtml(t('validityPeriodLabel'))}</span>
                                <strong class="rich-param-value">${window.escapeHtml(validityPeriod)}</strong>
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }

    // 2. Key Covered Treatments & Procedures
    if (hasTreatments) {
        html += `
            <div class="rich-treatments-section">
                <h3 class="rich-section-title">🩺 ${window.escapeHtml(t('keyTreatmentsTitle'))}</h3>
                <div class="rich-treatments-grid">
                    ${keyTreatments.map(treatment => `
                        <div class="treatment-pill">
                            <span class="treatment-check">✓</span>
                            <span class="treatment-text">${window.escapeHtml(treatment)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // 3. Official Helpline Contacts
    if (hasHelplines) {
        html += `
            <div class="rich-helplines-section">
                <h3 class="rich-section-title">📞 ${window.escapeHtml(t('helplineNumbersTitle'))}</h3>
                <div class="rich-helplines-grid">
                    ${helplineNumbers.map(num => `
                        <a href="tel:${window.escapeHtml(num.replace(/[^0-9+]/g, ''))}" class="helpline-badge-btn" title="${window.escapeHtml(t('directDial'))}: ${window.escapeHtml(num)}">
                            <span class="helpline-icon">📞</span>
                            <span class="helpline-number">${window.escapeHtml(num)}</span>
                            <span class="helpline-action">${window.escapeHtml(t('directDial'))}</span>
                        </a>
                    `).join('')}
                </div>
            </div>
        `;
    }

    // 4. Exclusions / Coverage Boundaries
    if (hasExclusions) {
        html += `
            <div class="rich-exclusions-section">
                <h3 class="rich-section-title-excl">🚫 ${window.escapeHtml(t('exclusionsTitle'))}</h3>
                <ul class="rich-exclusions-list">
                    ${exclusions.map(item => `
                        <li>
                            <span class="excl-cross">✕</span>
                            <span>${window.escapeHtml(item)}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }

    html += '</div>';
    return html;
}

// ==================== Trust & Transparency ====================

function buildTrustInfo(scheme) {
    const lang = window.getLang ? window.getLang() : 'en';
    const isEn = lang === 'en';
    const isHi = lang === 'hi';
    const lastUpdated = scheme.last_updated || (isEn ? 'Not specified' : (isHi ? 'उल्लिखित नहीं' : 'తెలియదు'));
    const confirmationSource = isEn
        ? (scheme.eligibility_confirmation || 'Government office / Empanelled hospital')
        : (isHi
            ? (scheme.eligibility_confirmation_hi || scheme.eligibility_confirmation || 'सरकारी कार्यालय / सूचीबद्ध अस्पताल')
            : (scheme.eligibility_confirmation_te || scheme.eligibility_confirmation || 'ప్రభుత్వ కార్యాలయం / ఆసుపత్రి'));
    const officialWebsite = scheme.official_website || scheme.source_url || '';

    const title = isEn ? '🔒 Trust & Transparency' : (isHi ? '🔒 विश्वसनीय जानकारी एवं स्रोत' : '🔒 విశ్వాస సమాచారం');
    const updatedLabel = isEn ? '📅 Last Updated:' : (isHi ? '📅 अंतिम अद्यतन:' : '📅 చివరిగా నవీకరించిన:');
    const verifyLabel = isEn ? '✔️ Verifying Authority:' : (isHi ? '✔️ सत्यापन अधिकारी:' : '✔️ సరిచేస్తారు:');
    const siteLabel = isEn ? '🌐 Official Portal:' : (isHi ? '🌐 आधिकारिक पोर्टल:' : '🌐 అధికారిక వెబ్‌సైట్:');

    let displayLinkText = '';
    let isValidWebsite = false;

    if (officialWebsite && officialWebsite !== '#' && officialWebsite !== 'undefined' && officialWebsite.startsWith('http')) {
        try {
            const urlObj = new URL(officialWebsite);
            displayLinkText = urlObj.hostname.replace(/^www\./, '');
            isValidWebsite = true;
        } catch (e) {
            if (officialWebsite.length > 8) {
                displayLinkText = isEn ? 'Official Website' : (isHi ? 'आधिकारिक वेबसाइट' : 'అధికారిక వెబ్‌సైట్');
                isValidWebsite = true;
            }
        }
    }

    const portalTitle = window.getLocalizedSchemeName ? window.getLocalizedSchemeName(scheme, lang) : (scheme.scheme_name || 'Official Portal');

    return `
        <div class="trust-info">
            <strong>${title}</strong><br>
            ${updatedLabel} ${window.escapeHtml(lastUpdated)}<br>
            ${verifyLabel} ${window.escapeHtml(confirmationSource)}
            ${isValidWebsite ? `<br>${siteLabel} <a class="source-link" href="${window.escapeHtml(officialWebsite)}" data-portal-url="${window.escapeHtml(officialWebsite)}" data-portal-title="${window.escapeHtml(portalTitle)}" style="color: var(--primary); font-weight: 700;">${window.escapeHtml(displayLinkText)} 🌐</a>` : ''}
        </div>
    `;
}

function buildPrivacyWarning() {
    const lang = window.getLang ? window.getLang() : 'en';
    if (lang === 'en') {
        return `
            <div class="privacy-warning">
                ⚠️ <strong>Privacy Notice:</strong><br>
                Do not upload Aadhaar numbers, private prescriptions, or personal medical records to this application.
            </div>
        `;
    }
    if (lang === 'hi') {
        return `
            <div class="privacy-warning">
                ⚠️ <strong>गोपनीयता सूचना:</strong><br>
                कृपया इस ऐप पर आधार नंबर, निजी मेडिकल पर्चे या व्यक्तिगत स्वास्थ्य दस्तावेज अपलोड न करें।
            </div>
        `;
    }
    return `
        <div class="privacy-warning">
            ⚠️ <strong>గోప్యతా హెచ్చరిక:</strong><br>
            ఆధార్, ప్రెస్క్రిప్షన్లు లేదా వ్యక్తిగత ఆరోగ్య ఫైలులను ఈ యాప్‌కు అప్‌లోడ్ చేయవద్దు.
        </div>
    `;
}

// ==================== Sharing Features ====================

/**
 * Generate a canonical single-language plain-text share message for a scheme
 */
function generateShareText(schemeName) {
    const lang = window.getLang ? window.getLang() : 'en';
    const scheme = window.schemesCatalog?.[schemeName] || {};
    const website = scheme.official_website || 'https://drntrvaidyaseva.ap.gov.in/';
    const helplines = (scheme.helpline_numbers || []).join(', ');

    if (lang === 'en') {
        const benAmount = scheme.benefit_amount || '';
        const coverage = scheme.coverage_type || '';
        const enBenefits = scheme.simplified?.benefits || scheme.english_description || '';
        const enElig = scheme.simplified?.eligibility || 'Check eligibility at your nearest PHC or Grama/Ward Secretariat.';
        let docs = [];
        if (scheme.required_documents && scheme.required_documents.length > 0) {
            docs = scheme.required_documents.map(d => d.name || d.name_en).filter(Boolean);
        } else if (scheme.simplified?.documents) {
            docs = [scheme.simplified.documents];
        } else {
            docs = ['Aadhaar Card', 'Ration / Rice Card', 'Medical Reports'];
        }
        const contact = scheme.contact_office || 'Grama/Ward Secretariat, Govt Hospital, or Toll-Free 104';

        let text = `🏥 *${schemeName}*\n\n`;
        if (benAmount) text += `💰 *Benefit Limit:*\n• ${benAmount}\n\n`;
        if (coverage) text += `🛡️ *Coverage Type:*\n• ${coverage}\n\n`;
        if (enBenefits) text += `📋 *Key Benefits:*\n• ${enBenefits}\n\n`;
        text += `👤 *Eligibility:*\n• ${enElig}\n\n`;
        text += `📄 *Required Documents:*\n• ${docs.join(', ')}\n\n`;
        if (helplines) text += `📞 *Helplines:* ${helplines}\n\n`;
        text += `📍 *Contact Office:*\n• ${contact}\n\n`;
        text += `🌐 *Official Portal:*\n${website}`;
        return text;
    }

    if (lang === 'hi') {
        const hiName = scheme.hindi_name || schemeName;
        const hiBenefits = scheme.hindi?.benefits || scheme.hindi_description || '';
        const hiElig = scheme.hindi?.eligibility || 'नजदीकी पीएचसी या ग्राम/वार्ड सचिवालय में पात्रता की जांच करें।';
        const benAmountHi = scheme.benefit_amount_hi || '';
        const coverageHi = scheme.coverage_type_hi || '';
        let docsHi = [];
        if (scheme.required_documents && scheme.required_documents.length > 0) {
            docsHi = scheme.required_documents.map(d => d.name_hi || d.name).filter(Boolean);
        } else if (scheme.hindi?.documents) {
            docsHi = [scheme.hindi.documents];
        } else {
            docsHi = ['आधार कार्ड', 'राशन कार्ड', 'चिकित्सा रिपोर्ट'];
        }
        const contactHi = scheme.hindi?.contact_office || 'ग्राम/वार्ड सचिवालय, सरकारी अस्पताल, या 104 हेल्पलाइन';

        let hiText = `🏥 *${hiName}*\n\n`;
        if (benAmountHi) hiText += `💰 *वित्तीय लाभ सीमा:*\n• ${benAmountHi}\n\n`;
        if (coverageHi) hiText += `🛡️ *कवरेज प्रकार:*\n• ${coverageHi}\n\n`;
        if (hiBenefits) hiText += `📋 *मुख्य लाभ:*\n• ${hiBenefits}\n\n`;
        hiText += `👤 *पात्रता:*\n• ${hiElig}\n\n`;
        hiText += `📄 *आवश्यक दस्तावेज:*\n• ${docsHi.join(', ')}\n\n`;
        if (helplines) hiText += `📞 *हेल्पलाइन:* ${helplines}\n\n`;
        hiText += `📍 *संपर्क कार्यालय:*\n• ${contactHi}\n\n`;
        hiText += `🌐 *आधिकारिक वेबसाइट:*\n${website}`;
        return hiText;
    }

    const teName = scheme.telugu_name || schemeName;
    const teBenefits = scheme.telugu?.benefits || scheme.telugu_description || '';
    const teElig = scheme.telugu?.eligibility || 'సమీప PHC లేదా గ్రామ సచివాలయంలో సంప్రదించండి.';
    const benAmountTe = scheme.benefit_amount_te || '';
    const coverageTe = scheme.coverage_type_te || '';
    let docsTe = [];
    if (scheme.required_documents && scheme.required_documents.length > 0) {
        docsTe = scheme.required_documents.map(d => d.name_te || d.name).filter(Boolean);
    } else if (scheme.telugu?.documents) {
        docsTe = [scheme.telugu.documents];
    } else {
        docsTe = ['ఆధార్ కార్డు', 'బియ్యం కార్డు / తెల్ల రేషన్ కార్డు', 'వైద్య నివేదికలు'];
    }
    const contactTe = scheme.telugu?.contact_office || scheme.contact_office_te || 'గ్రామ/వార్డు సచివాలయం, ప్రభుత్వ ఆసుపత్రి, లేదా 104 కాల్ సెంటర్';

    let teText = `🏥 *${teName}*\n\n`;
    if (benAmountTe) teText += `💰 *ఆర్థిక పరిమితి:*\n• ${benAmountTe}\n\n`;
    if (coverageTe) teText += `🛡️ *కవరేజ్ రకం:*\n• ${coverageTe}\n\n`;
    if (teBenefits) teText += `📋 *పథకం ప్రయోజనాలు:*\n• ${teBenefits}\n\n`;
    teText += `👤 *అర్హత:*\n• ${teElig}\n\n`;
    teText += `📄 *అవసరమైన పత్రాలు:*\n• ${docsTe.join(', ')}\n\n`;
    if (helplines) teText += `📞 *హెల్ప్‌లైన్:* ${helplines}\n\n`;
    teText += `📍 *సంప్రదించాల్సిన కార్యాలయం:*\n• ${contactTe}\n\n`;
    teText += `🌐 *అధికారిక వెబ్‌సైట్:*\n${website}`;
    return teText;
}

/**
 * Share on WhatsApp with CSRF header protection
 */
async function shareOnWhatsApp(schemeName) {
    const lang = window.getLang ? window.getLang() : 'en';
    if (!navigator.onLine && !window.offlineMode) {
        const offErr = lang === 'te'
            ? 'నెట్‌వర్క్ కనెక్షన్ లేదు. WhatsApp షేర్ కొరకు ఇంటర్నెట్ అవసరం.'
            : (lang === 'hi' ? 'इंटरनेट कनेक्शन उपलब्ध नहीं है। WhatsApp शेयर के लिए इंटरनेट आवश्यक है।' : 'No network connection. Internet is required for WhatsApp sharing.');
        window.showToast(offErr, 'error');
        return;
    }

    try {
        const text = generateShareText(schemeName);
        const encodedMessage = encodeURIComponent(text);

        // Log asynchronously without blocking
        fetch('/whatsapp-share', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...getCsrfHeader()
            },
            body: JSON.stringify({ scheme_name: schemeName, lang: lang })
        }).catch(() => {});

        window.open(`https://wa.me/?text=${encodedMessage}`, '_blank');
    } catch (error) {
        console.error('WhatsApp share error:', error);
        window.showToast(lang === 'te' ? `లోపం: ${error.message}` : (lang === 'hi' ? `त्रुटि: ${error.message}` : `Error: ${error.message}`), 'error');
    }
}

/**
 * Share on SMS using sms: protocol
 */
async function shareOnSMS(schemeName) {
    const lang = window.getLang ? window.getLang() : 'en';
    try {
        const text = generateShareText(schemeName);
        const encodedMessage = encodeURIComponent(text);
        window.location.href = `sms:?body=${encodedMessage}`;
    } catch (error) {
        console.error('SMS share error:', error);
        window.showToast(lang === 'te' ? `లోపం: ${error.message}` : (lang === 'hi' ? `त्रुटि: ${error.message}` : `Error: ${error.message}`), 'error');
    }
}

/**
 * Report an issue with the scheme information
 */
async function reportIssue(schemeName) {
    if (!schemeName && typeof window.currentSchemeName === 'undefined') {
        window.showToast(window.t ? window.t('selectSchemeError') : 'దయచేసి పథకం ఎంచుకోండి.', 'error');
        return;
    }
    openFeedbackModal(document.activeElement);
}

/**
 * Open detailed report form
 */
function openReportForm() {
    openFeedbackModal(document.activeElement);
}

let previousFocusChat = null;
/**
 * Send report to server with CSRF header protection
 */
// ==================== Enhanced Feedback (Tier 2C) ====================


function openChat(trigger) {
    const dialog = document.getElementById('chatModal');
    if (dialog && typeof dialog.showModal === 'function') {
        if (!dialog.open) dialog.showModal();
    }
    const overlay = document.getElementById('chatOverlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        overlay.setAttribute('aria-hidden', 'false');
    }
    if (window.updateChatUi) window.updateChatUi();
};

function closeChat() {
    const dialog = document.getElementById('chatModal');
    if (dialog && typeof dialog.close === 'function') {
        dialog.close();
    }
    const overlay = document.getElementById('chatOverlay');
    if (overlay) {
        overlay.classList.add('hidden');
        overlay.setAttribute('aria-hidden', 'true');
    }
};

let currentRating = 0;
let previousFocusFeedback = null;

function updateFeedbackModalTranslations() {
    if (window.SmartGovI18n && typeof window.SmartGovI18n.applyStaticTranslations === 'function') {
        window.SmartGovI18n.applyStaticTranslations();
    }
}

function openFeedbackModal(triggerBtn, schemeName = null) {
    if (schemeName) {
        window.currentSchemeName = schemeName;
    }
    previousFocusFeedback = triggerBtn || document.activeElement;
    const modal = document.getElementById('feedbackModal');
    if (!modal) return;
    
    // Reset form & update translations for active language
    const form = document.getElementById('feedbackForm');
    if (form) form.reset();
    updateFeedbackModalTranslations();
    
    // Setup submit listener if not already there
    if (form && !form.dataset.listenerAttached) {
        form.dataset.listenerAttached = 'true';
        form.addEventListener('submit', submitFeedback);
    }

    if (typeof modal.showModal === 'function') {
        if (!modal.open) modal.showModal();
    } else {
        modal.classList.remove('hidden');
    }
}

function closeFeedbackModal() {
    const modal = document.getElementById('feedbackModal');
    if (modal) {
        if (typeof modal.close === 'function') {
            modal.close();
        } else {
            modal.classList.add('hidden');
        }
    }
    if (previousFocusFeedback) {
        previousFocusFeedback.focus();
    }
}

async function submitFeedback(e) {
    if (e) e.preventDefault();
    const tFn = window.t || (k => k);

    const messageInput = document.getElementById('feedbackMessage');
    const typeInput = document.getElementById('feedbackType');
    const errorDiv = document.getElementById('feedbackFormError');
    const submitBtn = document.querySelector('#feedbackForm button[type="submit"]');

    const message = messageInput ? messageInput.value.trim() : '';
    const type = typeInput ? typeInput.value : 'general';

    const showError = (msg) => {
        if (errorDiv) {
            errorDiv.style.display = 'block';
            errorDiv.textContent = msg;
        } else {
            window.showToast(msg, 'error');
        }
    };

    if (errorDiv) errorDiv.style.display = 'none';

    if (!message) {
        showError(tFn('pleaseEnterFeedback'));
        if (messageInput) messageInput.focus();
        return;
    }

    if (message.length < 5) {
        showError(tFn('feedbackTooShort'));
        if (messageInput) messageInput.focus();
        return;
    }

    const payload = {
        scheme_name: window.currentSchemeName || 'General Feedback',
        issue_type: type,
        village: 'Self-reported',
        feedback_text: message
    };

    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = tFn('feedbackSubmitting');
    }

    try {
        const response = await fetch('/staff-report', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(typeof getCsrfHeader === 'function' ? getCsrfHeader() : {})
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        if (response.ok) {
            window.showToast(tFn('feedbackSuccess'), 'success');
            closeFeedbackModal();
        } else {
            throw new Error(data.error || 'Server error');
        }
    } catch (error) {
        window.showToast(tFn('feedbackError'), 'error');
        console.error('Feedback submission error:', error);
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = tFn('feedbackSubmitBtn');
        }
    }
}

// ==================== Offline Support ====================

/**
 * Cache all essential data for offline access
 */
async function cacheForOffline() {
    try {
        const response = await fetch('/offline-cache');
        const data = await response.json();
        localStorage.setItem('smartgov_offline_data', JSON.stringify(data));
        localStorage.setItem('smartgov_offline_timestamp', new Date().toISOString());
        const count = data.schemes_count || (data.schemes_list ? Object.keys(data.schemes_list).length : 0);
        console.log('✅ Offline cache updated: ' + count + ' schemes cached.');
    } catch (error) {
        console.warn('Offline caching failed:', error);
    }
}

/**
 * Load offline data when no internet connection
 */
function loadOfflineData() {
    const offlineData = localStorage.getItem('smartgov_offline_data');
    if (offlineData) {
        console.log('📱 Using offline cache data');
        window.offlineMode = true;
        return JSON.parse(offlineData);
    }
    return null;
}

// ==================== Initialization ====================

document.addEventListener('DOMContentLoaded', () => {
    // Auto-open scheme if provided by backend routing
    const autoOpenScheme = document.body.dataset.autoOpen;
    if (autoOpenScheme && window.fetchScheme) {
        setTimeout(() => window.fetchScheme(autoOpenScheme), 50);
    }

    // Cache data for offline access
    cacheForOffline();

    // Check if offline
    if (!navigator.onLine) {
        loadOfflineData();
        console.log('📡 Offline mode activated');
    }

    // Listen for connection changes
    window.addEventListener('offline', () => {
        console.log('📡 Internet connection lost');
        const indicator = document.getElementById('offlineIndicator');
        if (indicator) {
            indicator.style.display = 'block';
        }
    });

    window.addEventListener('online', () => {
        console.log('📡 Internet connection restored');
        const indicator = document.getElementById('offlineIndicator');
        if (indicator) {
            indicator.style.display = 'none';
        }
        // Re-cache when online
        cacheForOffline();
    });

    // Event delegation on resultArea to handle click events of dynamic elements securely
    const resultArea = document.getElementById('resultArea');
    if (resultArea) {
        resultArea.addEventListener('click', event => {
            const target = event.target;

            // Speak custom text (slowly)
            const speakTextBtn = target.closest('.speak-text-btn');
            if (speakTextBtn) {
                const text = speakTextBtn.dataset.text;
                speakText(text, undefined, speakTextBtn);
                return;
            }

            // Speak page aloud
            const speakPageBtn = target.closest('.speak-page-btn');
            if (speakPageBtn) {
                speakPageAloud(speakPageBtn);
                return;
            }

            // Share on WhatsApp
            const shareWhatsappBtn = target.closest('.share-whatsapp-btn');
            if (shareWhatsappBtn) {
                const schemeName = shareWhatsappBtn.dataset.scheme;
                shareOnWhatsApp(schemeName);
                return;
            }

            // Share on SMS
            const shareSmsBtn = target.closest('.share-sms-btn');
            if (shareSmsBtn) {
                const schemeName = shareSmsBtn.dataset.scheme;
                shareOnSMS(schemeName);
                return;
            }

            // Print Document Checklist
            const printChecklistBtn = target.closest('.print-checklist-btn');
            if (printChecklistBtn) {
                const schemeName = printChecklistBtn.dataset.scheme;
                printDocumentChecklist(schemeName);
                return;
            }

            // Print QR Card
            const printQrBtn = target.closest('[data-action="print-qr-card"]');
            if (printQrBtn) {
                const schemeName = printQrBtn.dataset.scheme;
                const slug = printQrBtn.dataset.slug;
                const schemeData = window.schemesCatalog ? window.schemesCatalog[schemeName] : null;
                printSchemeQRCard(schemeName, slug, schemeData || {});
                return;
            }

            // Report Issue (scheme details)
            const reportIssueBtn = target.closest('.report-issue-btn');
            if (reportIssueBtn) {
                const schemeName = reportIssueBtn.dataset.scheme;
                event.stopPropagation();
                openFeedbackModal(reportIssueBtn, schemeName);
                return;
            }

            // Open Detailed Feedback Form
            const openFeedbackBtn = target.closest('.open-feedback-btn');
            if (openFeedbackBtn) {
                openFeedbackModal(openFeedbackBtn);
                return;
            }

            // Yes/No Eligibility Buttons
            const yesNoBtn = target.closest('.yes-no-btn');
            if (yesNoBtn) {
                const idx = parseInt(yesNoBtn.dataset.idx, 10);
                const answer = yesNoBtn.dataset.answer;
                recordEligibilityAnswer(idx, answer, event);
                return;
            }
        });

        // Event delegation on resultArea for input change events (checkboxes)
        resultArea.addEventListener('change', event => {
            const target = event.target;
            // Document Checklist Checkboxes
            if (target.matches('.checklist-item input[type="checkbox"]')) {
                const idx = parseInt(target.dataset.idx, 10);
                const schemeName = target.dataset.scheme;
                saveDocumentCheck(schemeName, idx);
            }
        });
    }
});

// ==================== Export for global use ====================
window.SmartGovEnhanced = {
    buildRichSchemeDetails,
    buildRichDetails: buildRichSchemeDetails,
    buildEligibilityChecker,
    buildDocumentChecklist,
    buildTrustInfo,
    buildPrivacyWarning,
    recordEligibilityAnswer,
    saveDocumentCheck,
    printDocumentChecklist,
    printSchemeQRCard,
    shareOnWhatsApp,
    shareOnSMS,
    speakText,
    speakPageAloud,
    reportIssue,
    openReportForm,
    openFeedbackModal,
    closeFeedbackModal,
    cacheForOffline,
    loadOfflineData,
    saveOfflineData: function(data) { try { localStorage.setItem('smartgov_offline_data', JSON.stringify(data)); } catch (e) {} },
    requestTtsAudioUrl,
    initMap: function() {
        if (typeof window.expandMap === 'function') {
            window.expandMap();
        } else if (typeof window.initInlineMap === 'function') {
            window.initInlineMap();
        }
    },
    startGuidedMode: function(schemeData) {
        if (window.SmartGovUX && typeof window.SmartGovUX.startGuidedMode === 'function') {
            window.SmartGovUX.startGuidedMode(schemeData);
        }
    }
};

// ==================== UX Enhancements (Tier 1) ====================

const SmartGovUX = (function() {
    // Keys
    const KEYS = {
        FONT_SIZE: 'app_font_size',
        THEME: 'app_theme',
        FAVORITES: 'app_favorites',
        RECENT: 'app_recently_viewed',
        RECENT_SEARCHES: 'app_recent_searches'
    };

    // Safe Storage Wrapper
    const Storage = {
        get: (key, def) => {
            try {
                const val = localStorage.getItem(key);
                return val ? JSON.parse(val) : def;
            } catch(e) {
                return def;
            }
        },
        set: (key, val) => {
            try {
                localStorage.setItem(key, JSON.stringify(val));
            } catch(e) {}
        }
    };

    // --- Font Size ---
    const fontSizes = ['font-small', 'font-default', 'font-large', 'font-extra-large'];
    let currentFontIndex = 1;

    function applyFontSize(index) {
        document.body.classList.remove(...fontSizes);
        if (index >= 0 && index < fontSizes.length) {
            document.body.classList.add(fontSizes[index]);
            currentFontIndex = index;
            Storage.set(KEYS.FONT_SIZE, index);
        }
    }

    const setFontSize = applyFontSize;
    window.setFontSize = applyFontSize;
    window.applyFontSize = applyFontSize;

    function initFontSize() {
        let savedIndex = Storage.get(KEYS.FONT_SIZE, 1);
        if (savedIndex < 0 || savedIndex >= fontSizes.length) savedIndex = 1;
        applyFontSize(savedIndex);

        document.getElementById('fontDecBtn')?.addEventListener('click', () => {
            if (currentFontIndex > 0) applyFontSize(currentFontIndex - 1);
        });
        document.getElementById('fontIncBtn')?.addEventListener('click', () => {
            if (currentFontIndex < fontSizes.length - 1) applyFontSize(currentFontIndex + 1);
        });
        document.getElementById('fontResetBtn')?.addEventListener('click', () => {
            applyFontSize(1); // default
        });
    }

    // --- Theme & Contrast Controller (Light, Dark, High-Contrast) ---
    const themes = ['light', 'dark-mode', 'high-contrast'];
    let currentThemeIndex = 0;

    function applyTheme(index) {
        document.body.classList.remove('dark-mode', 'high-contrast');
        if (index === 1) document.body.classList.add('dark-mode');
        else if (index === 2) document.body.classList.add('high-contrast');
        currentThemeIndex = index;
        Storage.set(KEYS.THEME, index);

        // Update contrast and theme buttons in the UI cleanly via i18n
        const lang = window.getLang ? window.getLang() : 'en';
        const tFn = window.t || (k => k);
        const modeConfigs = [
            {
                icon: '☀️',
                text: tFn('themeLight'),
                label: lang === 'te' ? 'థీమ్: లైట్ (డార్క్ మోడ్ కోసం నొక్కండి)' : (lang === 'hi' ? 'थीम: लाइट (डार्क मोड के लिए दबाएं)' : 'Theme: Light (Click for Dark Mode)')
            },
            {
                icon: '🌙',
                text: tFn('themeDark'),
                label: lang === 'te' ? 'థీమ్: డార్క్ (హై కాంట్రాస్ట్ కోసం నొక్కండి)' : (lang === 'hi' ? 'थीम: डार्क (हाई कंट्रास्ट के लिए दबाएं)' : 'Theme: Dark (Click for High Contrast)')
            },
            {
                icon: '🌓',
                text: tFn('themeContrast'),
                label: lang === 'te' ? 'థీమ్: హై కాంట్రాస్ట్ (లైట్ మోడ్ కోసం నొక్కండి)' : (lang === 'hi' ? 'थीम: हाई कंट्रास्ट (लाइट मोड के लिए दबाएं)' : 'Theme: High Contrast (Click for Light Mode)')
            }
        ];
        const curr = modeConfigs[currentThemeIndex] || modeConfigs[0];

        document.querySelectorAll('#contrastBtn, .contrast-btn, #themeToggleBtn').forEach(btn => {
            const iconEl = btn.querySelector('.contrast-icon, .theme-icon');
            const textEl = btn.querySelector('.contrast-text, .theme-text, [data-i18n="contrastBtn"]');
            if (iconEl) iconEl.textContent = curr.icon;
            if (textEl) textEl.textContent = curr.text;
            btn.setAttribute('title', curr.label);
            btn.setAttribute('aria-label', curr.label);
        });
    }

    function toggleContrast() {
        applyTheme((currentThemeIndex + 1) % themes.length);
    }

    function initTheme() {
        let savedIndex = Storage.get(KEYS.THEME, 0);
        if (savedIndex < 0 || savedIndex >= themes.length) savedIndex = 0;
        applyTheme(savedIndex);

        document.querySelectorAll('#contrastBtn, .contrast-btn, #themeToggleBtn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                toggleContrast();
            });
        });
    }

    // --- Favorites ---
    function getFavorites() {
        return Storage.get(KEYS.FAVORITES, []);
    }

    function isFavorite(schemeName) {
        return getFavorites().includes(schemeName);
    }

    function toggleFavorite(schemeName, buttonEl) {
        let favs = getFavorites();
        if (favs.includes(schemeName)) {
            favs = favs.filter(s => s !== schemeName);
            if (buttonEl) {
                buttonEl.classList.remove('active');
                buttonEl.textContent = '☆';
            }
        } else {
            favs.push(schemeName);
            if (buttonEl) {
                buttonEl.classList.add('active');
                buttonEl.textContent = '★';
            }
            if (navigator.vibrate) navigator.vibrate(50);
        }
        Storage.set(KEYS.FAVORITES, favs);
        renderFavoritesAndRecent();
    }

    // --- Recently Viewed ---
    function getRecent() {
        return Storage.get(KEYS.RECENT, []);
    }

    function addRecent(schemeName) {
        if (!schemeName) return;
        let recent = getRecent();
        recent = recent.filter(s => s !== schemeName);
        recent.unshift(schemeName);
        if (recent.length > 10) recent = recent.slice(0, 10);
        Storage.set(KEYS.RECENT, recent);
        renderFavoritesAndRecent();
    }

    // --- Render Favorites and Recent ---
    function renderFavoritesAndRecent() {
        const favs = getFavorites();
        const recents = getRecent();
        const favSec = document.getElementById('favoritesSection');
        const favList = document.getElementById('favoritesList');
        const recSec = document.getElementById('recentlyViewedSection');
        const recList = document.getElementById('recentlyViewedList');
        const currentLang = window.getLang ? window.getLang() : 'en';

        if (favSec && favList) {
            if (favs.length > 0) {
                favSec.style.display = 'block';
                favList.innerHTML = favs.map(name => {
                    const displayName = window.getLocalizedSchemeName ? window.getLocalizedSchemeName(name, currentLang) : name;
                    return `<a href="javascript:void(0)" class="recent-chip" data-scheme="${window.escapeHtml(name)}">${window.escapeHtml(displayName)}</a>`;
                }).join('');
            } else {
                favSec.style.display = 'none';
            }
        }

        if (recSec && recList) {
            if (recents.length > 0) {
                recSec.style.display = 'block';
                recList.innerHTML = recents.map(name => {
                    const displayName = window.getLocalizedSchemeName ? window.getLocalizedSchemeName(name, currentLang) : name;
                    return `<a href="javascript:void(0)" class="recent-chip" data-scheme="${window.escapeHtml(name)}">${window.escapeHtml(displayName)}</a>`;
                }).join('');
            } else {
                recSec.style.display = 'none';
            }
        }
    }

    // --- Recent Health Scheme Searches (Local State Tracker) ---
    function getRecentSearches() {
        return Storage.get(KEYS.RECENT_SEARCHES, []);
    }

    function addRecentSearch(query) {
        if (!query || typeof query !== 'string') return;
        const cleanQuery = query.trim();
        if (cleanQuery.length < 2) return;

        let searches = getRecentSearches();
        // Remove existing case-insensitive duplicate
        searches = searches.filter(q => q && typeof q === 'string' && q.trim().toLowerCase() !== cleanQuery.toLowerCase());
        // Insert at the beginning
        searches.unshift(cleanQuery);
        // Limit to 5 recent searches
        if (searches.length > 5) {
            searches = searches.slice(0, 5);
        }
        Storage.set(KEYS.RECENT_SEARCHES, searches);
        renderRecentSearches();
    }

    function removeRecentSearch(query) {
        if (!query) return;
        const cleanQuery = String(query).trim().toLowerCase();
        let searches = getRecentSearches();
        searches = searches.filter(q => q && typeof q === 'string' && q.trim().toLowerCase() !== cleanQuery);
        Storage.set(KEYS.RECENT_SEARCHES, searches);
        renderRecentSearches();
    }

    function clearRecentSearches() {
        Storage.set(KEYS.RECENT_SEARCHES, []);
        renderRecentSearches();
    }

    function renderRecentSearches() {
        const section = document.getElementById('recentSearchesSection');
        const list = document.getElementById('recentSearchesList');
        if (!section || !list) return;

        const searches = getRecentSearches();

        if (!searches || searches.length === 0) {
            section.style.display = 'none';
            list.innerHTML = '';
            return;
        }

        section.style.display = 'block';
        const removeTitle = window.t ? window.t('removeSearchItem') : 'Remove search';
        const searchTip = window.t ? window.t('quickSearchTip') : 'Click to search';

        list.innerHTML = searches.map(q => {
            const escapedQ = window.escapeHtml(q);
            return `
                <div class="recent-search-chip" role="listitem">
                    <button type="button" class="recent-search-term-btn" data-action="apply-recent-search" data-query="${escapedQ}" title="${searchTip}: ${escapedQ}">
                        <span class="search-chip-icon" aria-hidden="true">🔍</span>
                        <span class="search-chip-text">${escapedQ}</span>
                    </button>
                    <button type="button" class="recent-search-remove-btn" data-action="remove-recent-search" data-query="${escapedQ}" title="${removeTitle}" aria-label="${removeTitle}: ${escapedQ}">
                        <span aria-hidden="true">✕</span>
                    </button>
                </div>
            `;
        }).join('');
    }

    // --- Share Result ---
    async function shareResult(schemeName) {
        if (!schemeName) return;

        const text = window.generateShareText ? window.generateShareText(schemeName) : generateShareText(schemeName);

        if (navigator.share) {
            try {
                await navigator.share({
                    title: 'SmartGov Health Eligibility',
                    text: text,
                    url: window.location.origin
                });
                return;
            } catch (err) {
                if (err.name !== 'AbortError') console.error('Share error:', err);
            }
        }

        // Fallback: Clipboard
        try {
            await navigator.clipboard.writeText(text);
            window.showToast(window.t ? window.t('shareSuccess') : '✅ ఫలితం కాపీ చేయబడింది!', 'success');
        } catch (err) {
            // Fallback 2: Manual copy prompt
            const l = window.getLang ? window.getLang() : 'en';
            const promptText = l === 'te' ? 'కాపీ చేయడానికి కింద ఉన్న వచనాన్ని ఉపయోగించండి:' : (l === 'hi' ? 'कॉपी करने के लिए नीचे दिया गया टेक्स्ट उपयोग करें:' : 'Copy the text below:');
            window.prompt(promptText, text);
        }
    }

    // --- Symptom Finder Logic (Tier 2A) ---
    const symptomMappings = {
        hospital: {
            title_te: 'ఆసుపత్రి / అత్యవసర చికిత్స',
            title_en: 'Hospital / Emergency Treatment',
            title_hi: 'अस्पताल / आपातकालीन उपचार',
            categories: ['Hospital treatment', 'Emergency ambulance'],
            keywords: []
        },
        pregnancy: {
            title_te: 'గర్భం / ప్రసవం',
            title_en: 'Pregnancy / Maternity Care',
            title_hi: 'गर्भावस्था / प्रसव देखभाल',
            categories: ['Pregnancy and newborn', 'Pregnancy cash support'],
            keywords: ['గర్భిణి', 'pregnancy', 'maternal']
        },
        child: {
            title_te: 'పిల్లల ఆరోగ్యం',
            title_en: 'Child Health / Immunization',
            title_hi: 'बाल स्वास्थ्य / टीकाकरण',
            categories: ['Child health', 'Vaccination'],
            keywords: ['పిల్లలు', 'child', 'pediatric', 'neonatal']
        },
        medicines: {
            title_te: 'మందులు / పరీక్షలు',
            title_en: 'Medicines / Diagnostics',
            title_hi: 'दवाइयाँ / जांच',
            categories: ['PHC and village care', 'Affordable Medicines', 'Primary Care Clinics'],
            keywords: []
        },
        eye_hearing: {
            title_te: 'కన్ను మరియు వినికిడి',
            title_en: 'Eye & Hearing Care',
            title_hi: 'नेत्र एवं श्रवण देखभाल',
            categories: ['Eye Care Services', 'Hearing Care Services'],
            keywords: []
        },
        nutrition_blood: {
            title_te: 'పోషణ / రక్తం',
            title_en: 'Nutrition & Blood Bank',
            title_hi: 'पोषण एवं ब्लड बैंक',
            categories: ['Nutritional Services', 'Blood Bank Services'],
            keywords: []
        },
        chronic: {
            title_te: 'దీర్ఘకాలిక వ్యాధులు',
            title_en: 'Chronic Disease Care',
            title_hi: 'दीर्घकालिक रोग देखभाल',
            categories: ['TB support', 'TB Elimination Services', 'HIV & AIDS Services', 'Kidney dialysis', 'Leprosy Services', 'Malaria & Dengue Services', 'Rabies Prevention'],
            keywords: []
        },
        phone_digital: {
            title_te: 'ఫోన్ ద్వారా వైద్య సేవలు',
            title_en: 'Telehealth & Digital Services',
            title_hi: 'फोन पर डॉक्टर एवं डिजिटल स्वास्थ्य',
            categories: ['Doctor by phone', 'Digital Health Services'],
            keywords: []
        }
    };

    function openSymptomFinder() {
        document.getElementById('homeViewContainer').style.display = 'none';
        document.getElementById('symptomResultsView').style.display = 'none';
        document.getElementById('symptomCategoryView').style.display = 'block';
        const tb = document.querySelector('.toolbar'); if (tb) tb.style.display = 'none';
        const banner = document.getElementById('symptomEntryBanner');
        if (banner) banner.style.display = 'none';
    }

    function closeSymptomFinder() {
        document.getElementById('symptomCategoryView').style.display = 'none';
        document.getElementById('symptomResultsView').style.display = 'none';
        document.getElementById('homeViewContainer').style.display = 'block';
        const tb = document.querySelector('.toolbar'); if (tb) tb.style.display = '';
        const banner = document.getElementById('symptomEntryBanner');
        if (banner) banner.style.display = '';
    }

    function showSymptomCategories() {
        document.getElementById('symptomResultsView').style.display = 'none';
        document.getElementById('symptomCategoryView').style.display = 'block';
    }

    let activeSymptomCategory = null;

    function renderSymptomResults(categoryId) {
        if (categoryId) activeSymptomCategory = categoryId;
        const targetCategory = categoryId || activeSymptomCategory;
        if (!targetCategory) return;

        const mapping = symptomMappings[targetCategory];
        if (!mapping) return;

        const lang = window.getLang ? window.getLang() : 'en';
        document.getElementById('symptomCategoryView').style.display = 'none';
        document.getElementById('symptomResultsView').style.display = 'block';
        document.getElementById('symptomResultTitle').textContent = lang === 'te' ? mapping.title_te : (lang === 'hi' ? mapping.title_hi : mapping.title_en);

        const catalog = window.schemesCatalog || {};
        const matchedSchemes = [];

        for (const [schemeId, data] of Object.entries(catalog)) {
            let matched = false;

            // Priority 1: Exact scheme category match
            if (mapping.categories.includes(data.category)) {
                matched = true;
            }

            // Priority 2: Keyword match
            if (!matched && mapping.keywords.length > 0) {
                const schemeKeywords = (data.keywords || []).map(k => k.toLowerCase());
                for (const kw of mapping.keywords) {
                    if (schemeKeywords.includes(kw.toLowerCase())) {
                        matched = true;
                        break;
                    }
                }
            }

            if (matched) {
                matchedSchemes.push({ id: schemeId, data });
            }
        }

        const grid = document.getElementById('symptomSchemeGrid');
        const emptyState = document.getElementById('symptomNoResults');
        const countHeader = document.getElementById('symptomResultCount');

        if (matchedSchemes.length === 0) {
            grid.innerHTML = '';
            grid.style.display = 'none';
            emptyState.style.display = 'block';
            countHeader.textContent = '';
        } else {
            emptyState.style.display = 'none';
            grid.style.display = 'grid';
            countHeader.textContent = lang === 'te' ? `${matchedSchemes.length} పథకాలు` : (lang === 'hi' ? `${matchedSchemes.length} योजनाएं` : `${matchedSchemes.length} Schemes Found`);

            grid.innerHTML = matchedSchemes.map(item => {
                const s = item.data;
                const name = window.escapeHtml(item.id);
                const localizedName = window.getLocalizedSchemeName ? window.getLocalizedSchemeName(item.id, lang) : item.id;
                const primaryTitle = window.escapeHtml(localizedName);
                const subTitle = window.escapeHtml(window.translateCategory ? window.translateCategory(s.category, lang) : (s.category || ''));

                const iconMap = {
                    hospital: '🏥', ambulance: '🚑', 'mobile-clinic': '🩺', shield: '🛡',
                    clinic: '➕', 'phone-doctor': '📱', 'mother-child': '🤱', pregnancy: '🤰',
                    vaccine: '💉', child: '🧒', kidney: '🧬', nutrition: '🥣'
                };
                const icon = iconMap[s.icon] || '🏥';
                const favTitle = window.t ? window.t('favoriteBtnTitle') : 'Favorite';

                return `
                    <button type="button" class="scheme-card" data-action="open-scheme" data-scheme="${name}">
                        <div class="favorite-btn ${isFavorite(item.id) ? 'active' : ''}" data-scheme="${name}" title="${favTitle}" aria-label="Favorite">⭐</div>
                        <div class="card-icon">${icon}</div>
                        <h2>${primaryTitle}</h2>
                        <p>${subTitle}</p>
                    </button>
                `;
            }).join('');
        }
    }

    // --- Guided Mode (Tier 2B) ---
    let currentGuidedSchemeName = null;
    let currentGuidedStep = 1;
    let previousFocusElement = null;

    function startGuidedMode(schemeInput) {
        const catalog = window.schemesCatalog || {};
        let sName = typeof schemeInput === 'string' ? schemeInput : (schemeInput?.scheme_name || window.currentSchemeName);
        if (!sName || !catalog[sName]) {
            sName = Object.keys(catalog)[0];
        }
        if (!sName) return;

        currentGuidedSchemeName = sName;
        window.currentSchemeName = sName;
        currentGuidedStep = 1;
        previousFocusElement = document.activeElement;

        const overlay = document.getElementById('guidedModeOverlay');
        if (overlay) {
            overlay.style.display = 'flex';
            document.body.style.overflow = 'hidden';
            renderGuidedStep(currentGuidedStep);
            setTimeout(() => {
                document.getElementById('guidedTitle')?.focus();
            }, 50);
        }
    }

    function exitGuidedMode() {
        const overlay = document.getElementById('guidedModeOverlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
        document.body.style.overflow = '';
        currentGuidedSchemeName = null;
        if (previousFocusElement && typeof previousFocusElement.focus === 'function') {
            previousFocusElement.focus();
        }
    }

    function nextGuidedStep() {
        if (currentGuidedStep < 6) {
            currentGuidedStep++;
            renderGuidedStep(currentGuidedStep);
            setTimeout(() => {
                const bodyEl = document.getElementById('guidedBody');
                if (bodyEl) bodyEl.scrollTop = 0;
            }, 30);
        } else {
            exitGuidedMode();
        }
    }

    function prevGuidedStep() {
        if (currentGuidedStep > 1) {
            currentGuidedStep--;
            renderGuidedStep(currentGuidedStep);
            setTimeout(() => {
                const bodyEl = document.getElementById('guidedBody');
                if (bodyEl) bodyEl.scrollTop = 0;
            }, 30);
        }
    }

    function goToGuidedStep(step) {
        const stepNum = parseInt(step, 10);
        if (stepNum >= 1 && stepNum <= 6) {
            currentGuidedStep = stepNum;
            renderGuidedStep(currentGuidedStep);
            setTimeout(() => {
                const bodyEl = document.getElementById('guidedBody');
                if (bodyEl) bodyEl.scrollTop = 0;
            }, 30);
        }
    }

    function renderStepPills(activeStep) {
        const pillsContainer = document.getElementById('guidedStepsPills');
        if (!pillsContainer) return;

        const lang = window.getLang ? window.getLang() : 'en';
        const stepsMeta = [
            { num: 1, label: lang === 'te' ? '1. వివరణ' : (lang === 'hi' ? '1. विवरण' : '1. Overview'), icon: 'ℹ️' },
            { num: 2, label: lang === 'te' ? '2. అర్హత' : (lang === 'hi' ? '2. पात्रता' : '2. Eligibility'), icon: '👤' },
            { num: 3, label: lang === 'te' ? '3. ప్రయోజనాలు' : (lang === 'hi' ? '3. लाभ' : '3. Benefits'), icon: '🎁' },
            { num: 4, label: lang === 'te' ? '4. పత్రాలు' : (lang === 'hi' ? '4. दस्तावेज' : '4. Documents'), icon: '📋' },
            { num: 5, label: lang === 'te' ? '5. దరఖాస్తు' : (lang === 'hi' ? '5. आवेदन' : '5. How to Apply'), icon: '📝' },
            { num: 6, label: lang === 'te' ? '6. సహాయ కేంద్రాలు' : (lang === 'hi' ? '6. सहायता केंद्र' : '6. Centers & Help'), icon: '📞' }
        ];

        pillsContainer.innerHTML = stepsMeta.map(s => {
            const isActive = s.num === activeStep;
            return `<button type="button" class="guided-step-pill ${isActive ? 'active' : ''}" data-action="guided-step-tab" data-step="${s.num}" aria-current="${isActive ? 'step' : 'false'}">
                <span>${s.icon}</span> <span>${window.escapeHtml(s.label)}</span>
            </button>`;
        }).join('');

        setTimeout(() => {
            const activePill = pillsContainer.querySelector('.guided-step-pill.active');
            if (activePill && typeof activePill.scrollIntoView === 'function') {
                activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
        }, 30);
    }

    function renderGuidedStep(step) {
        if (!currentGuidedSchemeName) return;
        const scheme = window.schemesCatalog?.[currentGuidedSchemeName] || {};
        const currentLang = window.getLang ? window.getLang() : 'en';
        const isEn = currentLang === 'en';
        const isHi = currentLang === 'hi';

        const titleEl = document.getElementById('guidedTitle');
        const progressEl = document.getElementById('guidedProgressText');
        const bodyEl = document.getElementById('guidedBody');
        const prevBtn = document.getElementById('guidedPrevBtn');
        const nextBtn = document.getElementById('guidedNextBtn');
        const favContainer = document.getElementById('guidedFavoriteContainer');

        renderStepPills(step);

        // Render Favorite Button
        const schemeNameSafe = window.escapeHtml(currentGuidedSchemeName);
        const favTitle = window.t ? window.t('favoriteBtnTitle') : 'Favorite';
        if (favContainer) {
            favContainer.innerHTML = `<button type="button" class="favorite-btn ${isFavorite(currentGuidedSchemeName) ? 'active' : ''}" data-scheme="${schemeNameSafe}" title="${favTitle}" aria-label="Favorite">⭐</button>`;
        }

        const primaryTitle = window.getLocalizedSchemeName
            ? window.getLocalizedSchemeName(currentGuidedSchemeName, currentLang)
            : (isEn ? currentGuidedSchemeName : (isHi ? (scheme.hindi_name || currentGuidedSchemeName) : (scheme.telugu_name || currentGuidedSchemeName)));
        const secondaryTitle = window.translateCategory ? window.translateCategory(scheme.category, currentLang) : '';
        if (titleEl) {
            titleEl.innerHTML = `<span>${window.escapeHtml(primaryTitle)}</span>` +
                (secondaryTitle && secondaryTitle !== primaryTitle ? `<span style="display:block; font-size:0.82rem; font-weight:600; opacity:0.85; margin-top:2px;">${window.escapeHtml(secondaryTitle)}</span>` : '');
        }
        if (progressEl) {
            progressEl.textContent = window.t ? window.t('guidedStep', { step: step }) : `Step ${step} of 6`;
        }

        let stepHtml = '';

        if (step === 1) {
            const desc = isEn
                ? (scheme.english_description || scheme.simplified?.benefits || scheme.simplified?.description || 'Detailed information is available.')
                : (isHi
                    ? (scheme.hindi_description || scheme.hindi?.benefits || 'इस योजना की विस्तृत जानकारी उपलब्ध है।')
                    : (scheme.telugu_description || scheme.telugu?.benefits || scheme.telugu?.description || 'ఈ పథకం గురించిన సమాచారం అందుబాటులో ఉంది.'));
            const cat = window.translateCategory ? window.translateCategory(scheme.category, currentLang) : (scheme.category || 'Health & Welfare');
            const level = window.translateLevel ? window.translateLevel(scheme.level, currentLang) : (scheme.level || 'Government Scheme');

            const aboutHeading = isEn ? 'About This Scheme & Mission' : (isHi ? 'योजना का उद्देश्य एवं विवरण' : 'ఈ పథకం ఉద్దేశం మరియు పూర్తి వివరాలు');
            const objHeading = isEn ? 'Key Objective' : (isHi ? 'मुख्य लक्ष्य' : 'ముఖ్య లక్ష్యం');
            const objDesc = isEn
                ? 'Ensuring quality healthcare, cashless medical procedures, and economic security for all eligible citizen families.'
                : (isHi
                    ? 'सभी पात्र परिवारों को गुणवत्तापूर्ण स्वास्थ्य सेवाएं, मुफ्त उपचार और आर्थिक सुरक्षा सुनिश्चित करना।'
                    : 'అర్హులైన ప్రతి కుటుంబానికి నాణ్యమైన, ఉచిత వైద్య సేవలు మరియు ఆర్థిక భరోసా అందించడం.');

            stepHtml = `
                <div class="guided-step-header" style="margin-bottom:14px;">
                    <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
                        <span class="badge" style="background:#0d5c4d; color:#fff; padding:3px 10px; border-radius:4px; font-size:0.82rem; font-weight:700;">📂 ${window.escapeHtml(cat)}</span>
                        <span class="badge" style="background:#c2410c; color:#fff; padding:3px 10px; border-radius:4px; font-size:0.82rem; font-weight:700;">🏛️ ${window.escapeHtml(level)}</span>
                    </div>
                    <h3 class="guided-step-title" style="margin:6px 0; color:var(--primary-dark); font-size:1.25rem;">ℹ️ ${aboutHeading}</h3>
                </div>
                <div class="guided-step-content">
                    <div style="background:var(--surface-soft); border-left:4px solid var(--primary); padding:14px 18px; border-radius:6px; margin-bottom:14px;">
                        <p style="font-size:1.05rem; line-height:1.7; margin:0; color:var(--ink);">${window.escapeHtml(desc)}</p>
                    </div>
                    <div style="background:rgba(13,92,77,0.06); border:1px solid rgba(13,92,77,0.2); border-radius:8px; padding:12px 16px;">
                        <h4 style="margin:0 0 6px 0; font-size:0.95rem; color:var(--primary-dark);">🎯 ${objHeading}</h4>
                        <p style="margin:0; font-size:0.92rem; color:var(--ink-light);">${objDesc}</p>
                    </div>
                </div>
            `;
        } else if (step === 2) {
            const elig = isEn
                ? (scheme.simplified?.eligibility || 'All eligible families under prescribed government guidelines.')
                : (isHi
                    ? (scheme.hindi?.eligibility || 'निर्धारित सरकारी दिशानिर्देशों के अंतर्गत पात्र परिवार।')
                    : (scheme.telugu?.eligibility || 'నిర్దేశిత ప్రభుత్వ నిబంధనల ప్రకారం అర్హులైన కుటుంబాలు.'));

            const hElig = isEn ? 'Who is Eligible? (Eligibility Criteria)' : (isHi ? 'कौन पात्र है? (पात्रता शर्तें)' : 'ఎవరు అర్హులు? (అర్హత ప్రమాణాలు)');
            const subElig = isEn ? 'Verify your criteria before applying:' : (isHi ? 'आवेदन करने से पहले पात्रता जांच लें:' : 'దరఖాస్తు చేసుకోవడానికి క్రింది అర్హతలు చూడండి:');
            const verifyTitle = isEn ? 'Official Identification & Ration/Health Card' : (isHi ? 'आधिकारिक पहचान एवं राशन/स्वास्थ्य कार्ड' : 'అధికారిక గుర్తింపు & రేషన్/ఆరోగ్య కార్డు');
            const verifySub = isEn ? 'Keep Aadhaar, ration/health card, or prescribed beneficiary certificate ready.' : (isHi ? 'आधार कार्ड, राशन/स्वास्थ्य कार्ड या आवश्यक प्रमाण पत्र तैयार रखें।' : 'ఆధార్ కార్డు, రేషన్/ఆరోగ్య కార్డు లేదా అర్హత పత్రాలు సిద్ధంగా ఉంచండి.');

            stepHtml = `
                <div class="guided-step-header" style="margin-bottom:14px;">
                    <h3 class="guided-step-title" style="margin:0 0 6px 0; color:var(--primary-dark); font-size:1.25rem;">👤 ${hElig}</h3>
                    <p style="margin:0; font-size:0.9rem; color:var(--ink-light);">${subElig}</p>
                </div>
                <div class="guided-step-content">
                    <div style="background:var(--surface-soft); border-radius:8px; border:1px solid var(--border); padding:14px 18px; margin-bottom:14px;">
                        <p style="font-size:1.05rem; line-height:1.7; margin:0; color:var(--ink); font-weight:600;">${window.escapeHtml(elig)}</p>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr; gap:8px;">
                        <div style="display:flex; align-items:flex-start; gap:10px; background:rgba(34,197,94,0.08); border:1px solid rgba(34,197,94,0.3); border-radius:6px; padding:10px 14px;">
                            <span style="font-size:1.2rem;">✅</span>
                            <div>
                                <strong style="font-size:0.92rem; color:#15803d;">${verifyTitle}</strong>
                                <div style="font-size:0.85rem; color:var(--ink-light);">${verifySub}</div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        } else if (step === 3) {
            const ben = isEn
                ? (scheme.simplified?.benefits || scheme.english_description || '')
                : (isHi ? (scheme.hindi?.benefits || scheme.hindi_description || '') : (scheme.telugu?.benefits || scheme.telugu_description || ''));

            const hBen = isEn ? 'Key Benefits & Healthcare Support' : (isHi ? 'मुख्य लाभ एवं स्वास्थ्य सहायता' : 'పథకం ప్రయోజనాలు మరియు ఉచిత చికిత్స');
            const subBen = isEn ? 'Comprehensive entitlements provided under this scheme:' : (isHi ? 'इस योजना के अंतर्गत मिलने वाले प्रमुख लाभ:' : 'ఈ పథకం ద్వారా లభించే పూర్తి ప్రయోజనాలు:');
            const card1T = isEn ? 'Medical & Treatment Care' : (isHi ? 'निःशुल्क चिकित्सा देखभाल' : 'ఉచిత వైద్య సేవలు');
            const card1S = isEn ? 'Cashless or free care as per covered scheme norms.' : (isHi ? 'योजना नियमों के अनुसार कैशलेस या मुफ्त इलाज।' : 'పథకం నిబంధనల ప్రకారం ఉచిత/నగదు రహిత చికిత్స.');
            const card2T = isEn ? 'Medicines & Follow-up' : (isHi ? 'दवाइयाँ एवं फॉलो-अप' : 'మందులు & ఫాలో-అప్');
            const card2S = isEn ? 'Free medicines and follow-up guidance where covered.' : (isHi ? 'नियमानुसार मुफ्त दवाइयाँ और परामर्श।' : 'వైద్యుల సిఫార్సు మేరకు ఉచిత మందులు & సహాయం.');

            stepHtml = `
                <div class="guided-step-header" style="margin-bottom:14px;">
                    <h3 class="guided-step-title" style="margin:0 0 6px 0; color:var(--primary-dark); font-size:1.25rem;">🎁 ${hBen}</h3>
                    <p style="margin:0; font-size:0.9rem; color:var(--ink-light);">${subBen}</p>
                </div>
                <div class="guided-step-content">
                    <div style="background:linear-gradient(135deg, rgba(13,92,77,0.08) 0%, rgba(13,92,77,0.02) 100%); border:1.5px solid var(--primary); border-radius:8px; padding:16px; margin-bottom:14px;">
                        <div style="font-size:1.1rem; line-height:1.7; color:var(--ink); font-weight:600;">${window.escapeHtml(ben)}</div>
                    </div>
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
                        <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:6px; padding:10px 12px;">
                            <div style="font-size:1.2rem;">🏥</div>
                            <strong style="font-size:0.9rem; color:var(--primary-dark);">${card1T}</strong>
                            <div style="font-size:0.82rem; color:var(--ink-light);">${card1S}</div>
                        </div>
                        <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:6px; padding:10px 12px;">
                            <div style="font-size:1.2rem;">💊</div>
                            <strong style="font-size:0.9rem; color:var(--primary-dark);">${card2T}</strong>
                            <div style="font-size:0.82rem; color:var(--ink-light);">${card2S}</div>
                        </div>
                    </div>
                </div>
            `;
        } else if (step === 4) {
            let docs = [];
            if (scheme.required_documents && scheme.required_documents.length > 0) {
                docs = scheme.required_documents.map(d => ({
                    name: isEn ? (d.name || d.name_en) : (isHi ? (d.name_hi || d.name) : (d.name_te || d.name)),
                    mandatory: d.mandatory !== false
                }));
            } else if (isHi && scheme.hindi?.documents) {
                docs = scheme.hindi.documents.split(',').map(d => ({ name: d.trim(), mandatory: true }));
            } else if (!isEn && !isHi && scheme.telugu?.documents) {
                docs = scheme.telugu.documents.split(',').map(d => ({ name: d.trim(), mandatory: true }));
            } else {
                docs = [
                    { name: isEn ? 'Aadhaar Card (Patient / Family)' : (isHi ? 'आधार कार्ड (रोगी / परिवार)' : 'ఆధార్ కార్డు'), mandatory: true },
                    { name: isEn ? 'Ration Card / Health Card' : (isHi ? 'राशन कार्ड / स्वास्थ्य कार्ड' : 'రేషన్ కార్డు / ఆరోగ్యశ్రీ కార్డు'), mandatory: true }
                ];
            }

            const hDoc = isEn ? 'Required Documents Checklist' : (isHi ? 'आवश्यक दस्तावेजों की सूची' : 'అవసరమైన పత్రాల చెక్‌లిస్ట్');
            const subDoc = isEn ? 'Carry these documents when visiting the hospital or Secretariat:' : (isHi ? 'अस्पताल या सचिवालय जाते समय ये दस्तावेज साथ रखें:' : 'ఆసుపత్రి లేదా సచివాలయానికి వెళ్లేటప్పుడు ఈ పత్రాలు తీసుకెళ్లండి:');
            const lblMand = isEn ? 'Mandatory' : (isHi ? 'अनिवार्य' : 'తప్పనిసరి');
            const lblOpt = isEn ? 'Optional' : (isHi ? 'वैकल्पिक' : 'ఐచ్ఛికం');
            const tipTitle = isEn ? 'Tip:' : (isHi ? 'सुझाव:' : 'సూచన:');
            const tipText = isEn
                ? 'Carry both original documents and photocopies when visiting a health centre or Secretariat.'
                : (isHi ? 'स्वास्थ्य केंद्र या सचिवालय जाते समय मूल दस्तावेज और फोटोकॉपी साथ रखें।' : 'ఆరోగ్య కేంద్రం లేదా సచివాలయానికి అసలు పత్రాలతో పాటు జిరాక్స్ కాపీలు తీసుకెళ్లండి.');

            stepHtml = `
                <div class="guided-step-header" style="margin-bottom:14px;">
                    <h3 class="guided-step-title" style="margin:0 0 6px 0; color:var(--primary-dark); font-size:1.25rem;">📋 ${hDoc}</h3>
                    <p style="margin:0; font-size:0.9rem; color:var(--ink-light);">${subDoc}</p>
                </div>
                <div class="guided-step-content">
                    <div style="display:flex; flex-direction:column; gap:8px; margin-bottom:14px;">
                        ${docs.map(d => `
                            <div style="display:flex; align-items:center; gap:10px; background:var(--surface-soft); border:1px solid var(--border); border-radius:6px; padding:10px 14px;">
                                <span style="font-size:1.1rem; color:var(--primary);">📄</span>
                                <div style="flex:1;">
                                    <strong style="font-size:0.95rem; color:var(--ink);">${window.escapeHtml(d.name)}</strong>
                                </div>
                                <span style="font-size:0.75rem; font-weight:700; padding:2px 8px; border-radius:4px; background:${d.mandatory ? 'rgba(220,38,38,0.1)' : 'rgba(107,114,128,0.1)'}; color:${d.mandatory ? '#b91c1c' : '#4b5563'};">
                                    ${d.mandatory ? lblMand : lblOpt}
                                </span>
                            </div>
                        `).join('')}
                    </div>
                    <div style="background:rgba(234,179,8,0.1); border:1px solid rgba(234,179,8,0.4); border-radius:6px; padding:10px 14px; font-size:0.88rem; color:#854d0e;">
                        💡 <strong>${tipTitle}</strong> ${tipText}
                    </div>
                </div>
            `;
        } else if (step === 5) {
            const rawSteps = isEn
                ? (scheme.simplified?.steps || '')
                : (isHi ? (scheme.hindi?.steps || '') : (scheme.telugu?.steps || ''));
            const hSteps = isEn ? 'Step-by-Step Application Procedure' : (isHi ? 'चरण-दर-चरण आवेदन प्रक्रिया' : 'దరఖాస్తు మరియు లబ్ధి పొందే విధానం');
            const subSteps = isEn ? 'Follow the official steps below:' : (isHi ? 'नीचे दिए गए चरणों का पालन करें:' : 'క్రింది దశలను అనుసరించి సులభంగా పొందండి:');

            const splitSteps = rawSteps
                ? rawSteps.split(/\n|। |\. (?=[A-Z\u0900-\u097F\u0C00-\u0C7F])/).map(x => x.trim()).filter(Boolean)
                : [];
            const cardsHtml = splitSteps.length > 0
                ? splitSteps.map((st, idx) => `
                    <div style="display:flex; gap:12px; align-items:flex-start; background:var(--surface-soft); border-radius:8px; border:1px solid var(--border); padding:12px 14px;">
                        <div style="width:28px; height:28px; border-radius:50%; background:var(--primary); color:#fff; font-weight:800; font-size:0.9rem; display:flex; align-items:center; justify-content:center; flex-shrink:0;">${idx + 1}</div>
                        <div style="font-size:0.95rem; color:var(--ink); line-height:1.55;">${window.escapeHtml(st)}</div>
                    </div>
                `).join('')
                : '';

            stepHtml = `
                <div class="guided-step-header" style="margin-bottom:14px;">
                    <h3 class="guided-step-title" style="margin:0 0 6px 0; color:var(--primary-dark); font-size:1.25rem;">📝 ${hSteps}</h3>
                    <p style="margin:0; font-size:0.9rem; color:var(--ink-light);">${subSteps}</p>
                </div>
                <div class="guided-step-content">
                    <div style="display:flex; flex-direction:column; gap:10px;">
                        ${cardsHtml}
                    </div>
                </div>
            `;
        } else if (step === 6) {
            const contactInfo = isEn
                ? (scheme.contact_office || 'Grama/Ward Secretariat, Network Hospital Help Desk')
                : (isHi ? (scheme.hindi?.contact_office || 'ग्राम/वार्ड सचिवालय, नेटवर्क अस्पताल सहायता केंद्र') : (scheme.telugu?.contact_office || scheme.contact_office_te || 'గ్రామ/వార్డు సచివాలయం, ఆరోగ్య మిత్ర హెల్ప్ డెస్క్'));
            const websiteUrl = scheme.official_website || 'https://drntrvaidyaseva.ap.gov.in';

            const hHelp = isEn ? 'Where to Get Help & Healthcare Map' : (isHi ? 'सहायता केंद्र एवं स्वास्थ्य मानचित्र' : 'ఎవరిని సంప్రదించాలి & ఆరోగ్య కేంద్రాల మ్యాప్');
            const subHelp = isEn ? 'Nearby facilities and 24x7 official helplines:' : (isHi ? 'नज़दीकी स्वास्थ्य केंद्र और 24x7 हेल्पलाइन:' : 'దగ్గరలోని కేంద్రాలు మరియు టోల్ ఫ్రీ హెల్ప్‌లైన్లు:');
            const info104 = isEn ? 'Medical Advice & Scheme Info' : (isHi ? 'चिकित्सा सलाह एवं योजना जानकारी' : 'వైద్య సలహా & పథకం సమాచారం');
            const info108 = isEn ? 'Emergency Ambulance Service' : (isHi ? 'आपातकालीन एम्बुलेंस सेवा' : 'అత్యవసర అంబులెన్స్ సేవ');
            const lblDesk = isEn ? 'Official Desk:' : (isHi ? 'आधिकारिक केंद्र:' : 'అధికారిక కేంద్రం:');
            const lblPortal = isEn ? 'Official Portal:' : (isHi ? 'आधिकारिक पोर्टल:' : 'పోర్టల్:');
            const lblNearby = isEn ? 'Nearby Healthcare Facilities' : (isHi ? 'नज़दीकी स्वास्थ्य केंद्र' : 'దగ్గరలోని ఆరోగ్య కేంద్రాలు');
            const lblExpand = isEn ? 'Expand Map' : (isHi ? 'बड़ा मानचित्र' : 'విస్తరించు');
            const lblWaShare = window.t ? window.t('shareWhatsAppBtn') : '📱 Share on WhatsApp';

            stepHtml = `
                <div class="guided-step-header" style="margin-bottom:12px;">
                    <h3 class="guided-step-title" style="margin:0 0 4px 0; color:var(--primary-dark); font-size:1.25rem;">📞 ${hHelp}</h3>
                    <p style="margin:0; font-size:0.88rem; color:var(--ink-light);">${subHelp}</p>
                </div>
                <div class="guided-step-content">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:12px;">
                        <div style="background:rgba(13,92,77,0.06); border:1px solid rgba(13,92,77,0.2); border-radius:6px; padding:10px 12px;">
                            <strong style="font-size:0.85rem; color:var(--primary-dark);">📞 104 (24x7)</strong>
                            <div style="font-size:0.8rem; color:var(--ink-light);">${info104}</div>
                        </div>
                        <div style="background:rgba(220,38,38,0.06); border:1px solid rgba(220,38,38,0.2); border-radius:6px; padding:10px 12px;">
                            <strong style="font-size:0.85rem; color:#b91c1c;">🚑 108</strong>
                            <div style="font-size:0.8rem; color:var(--ink-light);">${info108}</div>
                        </div>
                    </div>

                    <div style="background:var(--surface-soft); border:1px solid var(--border); border-radius:6px; padding:10px 14px; margin-bottom:12px; font-size:0.9rem;">
                        <strong>🏛️ ${lblDesk}</strong> ${window.escapeHtml(contactInfo)}<br>
                        <strong style="margin-top:4px; display:inline-block;">🌐 ${lblPortal}</strong> <a href="${window.escapeHtml(websiteUrl)}" class="source-link" data-portal-url="${window.escapeHtml(websiteUrl)}" data-portal-title="${window.escapeHtml(primaryTitle)}" style="color:var(--primary); font-weight:700;">${window.escapeHtml(websiteUrl)}</a>
                    </div>

                    <div class="inline-map-container" id="inlineMapContainer" style="margin-top: 8px;">
                        <div class="map-toolbar" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <h4 style="margin:0; font-size:0.92rem;">📍 ${lblNearby}</h4>
                            <button class="action-btn" type="button" data-action="expand-map" style="padding: 4px 10px; min-height:32px; font-size:0.82rem;">${lblExpand}</button>
                        </div>
                        <div id="inlineMap" class="map-container" style="height: 220px; border-radius: 8px; z-index:1; background: #e0e0e0; border: 1px solid #ccc;"></div>
                    </div>

                    <div style="margin-top:14px;">
                        <button class="action-btn whatsapp-share-btn share-whatsapp-btn" type="button" data-scheme="${schemeNameSafe}" style="width:100%; font-size:0.95rem; min-height:44px; justify-content:center;">
                            ${window.escapeHtml(lblWaShare)}
                        </button>
                    </div>
                </div>
            `;
        }

        if (bodyEl) {
            bodyEl.innerHTML = stepHtml;
        }

        if (prevBtn) {
            prevBtn.style.visibility = step === 1 ? 'hidden' : 'visible';
            prevBtn.innerHTML = `← ${window.t ? window.t('guidedPrev') : 'Previous'}`;
        }

        if (nextBtn) {
            if (step === 6) {
                nextBtn.innerHTML = `✓ ${window.t ? window.t('guidedFinish') : 'Done'}`;
                nextBtn.dataset.action = 'guided-close';
                setTimeout(() => {
                    if (window.initInlineMap) window.initInlineMap();
                }, 60);
            } else {
                nextBtn.innerHTML = `${window.t ? window.t('guidedNext') : 'Next'} →`;
                nextBtn.dataset.action = 'guided-next';
            }
        }
    }

    // --- Initialize ---
    document.addEventListener('DOMContentLoaded', () => {
        initFontSize();
        initTheme();
        renderFavoritesAndRecent();
        renderRecentSearches();

        window.addEventListener('languagechange', () => {
            applyTheme(currentThemeIndex);
            renderFavoritesAndRecent();
            renderRecentSearches();
        });

        // Single Central Event Delegation
        document.body.addEventListener('click', e => {
            const applySearchBtn = e.target.closest('[data-action="apply-recent-search"]');
            if (applySearchBtn) {
                e.stopPropagation();
                const query = applySearchBtn.dataset.query;
                const searchInput = document.getElementById('searchInput');
                if (searchInput && query) {
                    searchInput.value = query;
                    addRecentSearch(query);
                    if (window.renderSchemeCards) {
                        window.renderSchemeCards(true);
                    }
                    const matchedCards = document.querySelectorAll('.scheme-card').length;
                    const topCard = document.querySelector('.scheme-card[data-scheme]');
                    const topSchemeName = topCard ? topCard.getAttribute('data-scheme') : '';
                    if (typeof window.announceSearchResults === 'function') {
                        window.announceSearchResults(query, matchedCards, topSchemeName);
                    }
                    searchInput.focus();
                }
                return;
            }

            const removeSearchBtn = e.target.closest('[data-action="remove-recent-search"]');
            if (removeSearchBtn) {
                e.stopPropagation();
                const query = removeSearchBtn.dataset.query;
                if (query) {
                    removeRecentSearch(query);
                }
                return;
            }

            const clearSearchesBtn = e.target.closest('[data-action="clear-recent-searches"]');
            if (clearSearchesBtn) {
                e.stopPropagation();
                clearRecentSearches();
                return;
            }

            const favBtn = e.target.closest('.favorite-btn');
            if (favBtn) {
                e.stopPropagation();
                toggleFavorite(favBtn.dataset.scheme, favBtn);
                return;
            }

            const chip = e.target.closest('.recent-chip');
            if (chip && window.fetchScheme) {
                e.stopPropagation();
                window.fetchScheme(chip.dataset.scheme);
                return;
            }

            const shareBtn = e.target.closest('.share-result-btn');
            if (shareBtn) {
                e.stopPropagation();
                shareResult(shareBtn.dataset.scheme);
                return;
            }

            const waBtn = e.target.closest('.share-whatsapp-btn');
            if (waBtn) {
                e.stopPropagation();
                shareOnWhatsApp(waBtn.dataset.scheme || window.currentSchemeName);
                return;
            }

            const smsBtn = e.target.closest('.share-sms-btn');
            if (smsBtn) {
                e.stopPropagation();
                shareOnSMS(smsBtn.dataset.scheme || window.currentSchemeName);
                return;
            }

            const printSchemeBtn = e.target.closest('.print-scheme-btn');
            if (printSchemeBtn) {
                e.stopPropagation();
                printFullScheme(printSchemeBtn.dataset.scheme || window.currentSchemeName);
                return;
            }

            const qrCardBtn = e.target.closest('.qr-card-btn');
            if (qrCardBtn) {
                e.stopPropagation();
                const sName = qrCardBtn.dataset.scheme || window.currentSchemeName;
                const slug = qrCardBtn.dataset.slug || window.schemesCatalog?.[sName]?.slug;
                printSchemeQRCard(sName, slug, window.schemesCatalog?.[sName]);
                return;
            }

            const reportBtn = e.target.closest('.report-issue-btn');
            if (reportBtn) {
                e.stopPropagation();
                openFeedbackModal(reportBtn, reportBtn.dataset.scheme || window.currentSchemeName);
                return;
            }

            const guidedBtn = e.target.closest('.guided-mode-btn');
            if (guidedBtn) {
                e.stopPropagation();
                startGuidedMode(guidedBtn.dataset.scheme || window.currentSchemeName);
                return;
            }

            // Symptom Finder entry points
            const symptomBanner = e.target.closest('.symptom-entry-banner');
            if (symptomBanner) {
                openSymptomFinder();
                return;
            }

            const chatBanner = e.target.closest('.chat-entry-banner');
            if (chatBanner) {
                openChat(chatBanner);
                return;
            }

            const symptomCategoryBtn = e.target.closest('.category-card');
            if (symptomCategoryBtn) {
                renderSymptomResults(symptomCategoryBtn.dataset.category);
                return;
            }

            // Centralized CSP-safe event delegation via data-action
            const actionTarget = e.target.closest('[data-action]');
            if (actionTarget) {
                const action = actionTarget.dataset.action;
                if (action === 'start-guided-mode') {
                    e.stopPropagation();
                    startGuidedMode(actionTarget.dataset.scheme || window.currentSchemeName);
                    return;
                }
                if (action === 'guided-next') {
                    e.stopPropagation();
                    nextGuidedStep();
                    return;
                }
                if (action === 'guided-prev') {
                    e.stopPropagation();
                    prevGuidedStep();
                    return;
                }
                if (action === 'guided-step-tab') {
                    e.stopPropagation();
                    goToGuidedStep(actionTarget.dataset.step);
                    return;
                }
                if (action === 'guided-close') {
                    e.stopPropagation();
                    exitGuidedMode();
                    return;
                }
                if (action === 'print-scheme') {
                    e.stopPropagation();
                    printFullScheme(actionTarget.dataset.scheme || window.currentSchemeName);
                    return;
                }
                if (action === 'report-issue') {
                    e.stopPropagation();
                    openFeedbackModal(actionTarget, actionTarget.dataset.scheme || window.currentSchemeName);
                    return;
                }
                
            if (action === 'open-compare') {
                e.stopPropagation();
                window.openCompareModal();
                return;
            }
            if (action === 'close-compare') {
                e.stopPropagation();
                window.closeCompareModal();
                return;
            }
            if (action === 'show-symptom-categories') {
                    showSymptomCategories();
                    return;
                }
                if (action === 'close-symptom-finder') {
                    closeSymptomFinder();
                    return;
                }
                if (action === 'open-scheme') {
                    if (window.fetchScheme) {
                        window.fetchScheme(actionTarget.dataset.scheme);
                    }
                    return;
                }
                if (action === 'close-feedback') {
                    closeFeedbackModal();
                    return;
                }
                if (action === 'submit-feedback') {
                    submitFeedback();
                    return;
                }
                if (action === 'set-rating') {
                    setRating(actionTarget.dataset.value);
                    return;
                }
                if (action === 'set-feedback-chip') {
                    setFeedbackChip(actionTarget);
                    return;
                }
                if (action === 'expand-map') {
                    e.preventDefault();
                    window.expandMap();
                    return;
                }
                if (action === 'close-map') {
                    window.closeMapOverlay();
                    return;
                }
                if (action === 'open-chat') {
                    openChat(actionTarget);
                    return;
                }
                if (action === 'close-chat') {
                    closeChat();
                    return;
                }
                if (action === 'chat-suggestion') {
                    const input = document.getElementById('chatInput');
                    if (input) input.value = actionTarget.dataset.question;
                    document.getElementById('chatForm')?.dispatchEvent(new Event('submit', { cancelable: true }));
                    return;
                }
                if (action === 'send-chat') {
                    // Let the form's native submit handle it.
                    return;
                }
                if (action === 'toggle-dashboard' || action === 'open-dashboard') {
                    e.preventDefault();
                    if (typeof window.openSchemesDashboardModal === 'function') {
                        window.openSchemesDashboardModal();
                    } else {
                        const modal = document.getElementById('schemesDashboardModal');
                        if (modal) {
                            if (typeof modal.showModal === 'function') modal.showModal();
                            else modal.style.display = 'block';
                        }
                    }
                    return;
                }
                if (action === 'close-dashboard') {
                    e.preventDefault();
                    if (typeof window.closeSchemesDashboardModal === 'function') {
                        window.closeSchemesDashboardModal();
                    } else {
                        const modal = document.getElementById('schemesDashboardModal');
                        if (modal) {
                            if (typeof modal.close === 'function') modal.close();
                            else modal.style.display = 'none';
                        }
                    }
                    return;
                }
            }
        });

        window.openSchemesDashboardModal = function() {
            const modal = document.getElementById('schemesDashboardModal');
            if (modal) {
                if (typeof modal.showModal === 'function') {
                    modal.showModal();
                } else {
                    modal.style.display = 'block';
                }
                // Trigger chart re-render so responsive container measures modal size accurately
                if (typeof window.mountSchemesDashboard === 'function') {
                    const activeLang = window.getLang ? window.getLang() : 'en';
                    window.mountSchemesDashboard('schemesDashboardRoot', window.schemesCatalog || {}, activeLang);
                }
            }
        };

        window.closeSchemesDashboardModal = function() {
            const modal = document.getElementById('schemesDashboardModal');
            if (modal) {
                if (typeof modal.close === 'function') {
                    modal.close();
                } else {
                    modal.style.display = 'none';
                }
            }
        };

        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') {
                const guidedOverlay = document.getElementById('guidedModeOverlay');
                if (guidedOverlay && guidedOverlay.style.display === 'flex') {
                    exitGuidedMode();
                }
                const feedbackOverlay = document.getElementById('feedbackOverlay');
                if (feedbackOverlay && !feedbackOverlay.classList.contains('hidden')) {
                    closeFeedbackModal();
                }
                const mapOverlay = document.getElementById('mapOverlay');
                if (mapOverlay && !mapOverlay.classList.contains('hidden')) {
                    window.closeMapOverlay();
                }
                const chatModal = document.getElementById('chatModal');
                if (chatModal && chatModal.open) {
                    closeChat();
                }
                const chatOverlay = document.getElementById('chatOverlay');
                if (chatOverlay && !chatOverlay.classList.contains('hidden')) {
                    closeChat();
                }
                const emergencyModal = document.getElementById('emergencyModal');
                if (emergencyModal && emergencyModal.open) {
                    emergencyModal.close();
                }
                const schemesDashboardModal = document.getElementById('schemesDashboardModal');
                if (schemesDashboardModal && schemesDashboardModal.open) {
                    window.closeSchemesDashboardModal();
                }
            }
        });

        document.getElementById('chatInput')?.addEventListener('keydown', event => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault();
                document.getElementById('chatForm')?.dispatchEvent(new Event('submit', { cancelable: true }));
            }
        });
    });

        // Map Module State
        let mapFacilities = [];
        let inlineMapObj = null;
        let fullMapObj = null;
        let inlineUserMarker = null;
        let fullUserMarker = null;
        let userLat = null;
        let userLng = null;
        let inlineFacilityMarkers = [];
        let fullFacilityMarkers = [];
        const mapState = {
            mode: 'AP',
            district: '',
            mandal: '',
            village: '',
            type: 'all',
            search: ''
        };

        function hasValidCoordinates(fac) {
            if (!fac) return false;
            const lat = Number(fac.lat !== undefined ? fac.lat : fac.latitude);
            const lng = Number(fac.lng !== undefined ? fac.lng : fac.longitude);
            return !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0;
        }

        async function loadFacilities(forceReload = false) {
            if (mapFacilities.length > 0 && !forceReload) return mapFacilities;
            try {
                let url = '/api/facilities?limit=2000&locale=en';
                if (userLat !== null && userLng !== null) {
                    url += `&lat=${userLat}&lng=${userLng}`;
                }
                const resp = await fetch(url);
                if (resp.ok) {
                    const rawPayload = await resp.json();
                    const data = Array.isArray(rawPayload) ? rawPayload : (rawPayload.data || rawPayload.facilities || []);
                    if (Array.isArray(data) && data.length > 0) {
                        mapFacilities = data;
                        populateDropdowns();
                        return mapFacilities;
                    }
                }
            } catch (err) {
                console.warn('Failed to load facilities via API:', err);
            }
            return mapFacilities;
        }

        function populateDropdowns() {
            if (!mapFacilities || !mapFacilities.length) return;
            
            let availableFacilities = mapFacilities;
            if (mapState.mode === 'ANANTHAPURAMU') {
                availableFacilities = availableFacilities.filter(f => f.district === 'Ananthapuramu');
            }

            const distPlaceholder = window.t ? window.t('mapSelectDistrict') : '-- Select District --';
            const mandalPlaceholder = window.t ? window.t('mapSelectMandal') : '-- Select Mandal --';
            const villagePlaceholder = window.t ? window.t('mapSelectVillage') : '-- Select Village --';

            const districts = [...new Set(availableFacilities.map(f => f.district).filter(Boolean))].sort();
            let distHtml = `<option value="">${window.escapeHtml(distPlaceholder)}</option>`;
            districts.forEach(d => distHtml += `<option value="${d}">${d}</option>`);
            ['districtSelect', 'districtSelectFull'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.innerHTML = distHtml;
            });

            const mandals = mapState.district 
                ? [...new Set(availableFacilities.filter(f => f.district === mapState.district).map(f => f.mandal).filter(Boolean))].sort()
                : [];
            let mandalHtml = `<option value="">${window.escapeHtml(mandalPlaceholder)}</option>`;
            mandals.forEach(m => mandalHtml += `<option value="${m}">${m}</option>`);
            ['mandalSelect', 'mandalSelectFull'].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.innerHTML = mandalHtml;
                    el.disabled = !mapState.district;
                }
            });

            const villages = (mapState.district && mapState.mandal)
                ? [...new Set(availableFacilities.filter(f => f.district === mapState.district && f.mandal === mapState.mandal).map(f => f.village).filter(Boolean))].sort()
                : [];
            let villHtml = `<option value="">${window.escapeHtml(villagePlaceholder)}</option>`;
            villages.forEach(v => villHtml += `<option value="${v}">${v}</option>`);
            ['villageSelect', 'villageSelectFull'].forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.innerHTML = villHtml;
                    el.disabled = !mapState.mandal;
                }
            });

            if (mapState.district && !districts.includes(mapState.district)) {
                if (mapState.mode === 'ANANTHAPURAMU') {
                    mapState.district = 'Ananthapuramu';
                } else {
                    mapState.district = '';
                }
            }
            if (mapState.mandal && !mandals.includes(mapState.mandal)) {
                mapState.mandal = '';
            }
            if (mapState.village && !villages.includes(mapState.village)) {
                mapState.village = '';
            }
        }

    function syncUiFromState() {
        ['typeSelect', 'typeSelectFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = mapState.type;
        });

        ['districtSelect', 'districtSelectFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = mapState.district;
        });

        ['mandalSelect', 'mandalSelectFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = mapState.mandal;
        });

        ['villageSelect', 'villageSelectFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = mapState.village;
        });

        ['facilitySearchInput', 'facilitySearchInputFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = mapState.search;
        });

        const lang = window.getLang ? window.getLang() : 'en';
        const nextModeLabel =
            mapState.mode === 'AP'
                ? (lang === 'te' ? '📍 అనంతపురం' : (lang === 'hi' ? '📍 अनंतपुरम देखें' : '📍 View Ananthapuramu'))
                : (window.t ? window.t('mapViewAllBtn') : '🗺️ View All AP');

        ['btnMode', 'btnModeFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerHTML = nextModeLabel;
        });

        const locationBtnText = window.t ? window.t('mapLocationBtn') : '📍 My Location';
        ['btnLocation', 'btnLocationFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const spanEl = el.querySelector('span[data-i18n="mapLocationBtn"]');
                if (spanEl) {
                    spanEl.textContent = locationBtnText;
                } else {
                    el.innerHTML = locationBtnText;
                }
            }
        });
    }

    let listenersAttached = false;
    function setupEventListenersOnce() {
        if (listenersAttached) return;
        listenersAttached = true;

        const handleTypeChange = (e) => { 
            mapState.type = e.target.value; 
            syncUiFromState(); 
            applyFiltersAndRender(); 
        };
        const handleDistChange = (e) => { 
            mapState.district = e.target.value; 
            mapState.mandal = ''; 
            mapState.village = ''; 
            populateDropdowns(); 
            syncUiFromState(); 
            applyFiltersAndRender(); 
        };
        const handleMandalChange = (e) => {
            mapState.mandal = e.target.value; 
            mapState.village = ''; 
            populateDropdowns(); 
            syncUiFromState(); 
            applyFiltersAndRender(); 
        };
        const handleVillageChange = (e) => { 
            mapState.village = e.target.value; 
            syncUiFromState(); 
            applyFiltersAndRender(); 
        };
        
        const handleSearch = (e) => {
            mapState.search = e.target.value.toLowerCase().trim();
            syncUiFromState(); 
            applyFiltersAndRender(); 
        };
        
        const handleModeToggle = () => {
            if (mapState.mode === 'ANANTHAPURAMU') {
                mapState.mode = 'AP';
                mapState.district = '';
                mapState.mandal = '';
                mapState.village = '';
                mapState.type = 'all';
                mapState.search = '';
            } else {
                mapState.mode = 'ANANTHAPURAMU';
                mapState.district = 'Ananthapuramu';
                mapState.mandal = '';
                mapState.village = '';
                mapState.type = 'all';
                mapState.search = '';
            }
            populateDropdowns();
            syncUiFromState();
            applyFiltersAndRender();
        };

        const AP_DISTRICT_CENTROIDS = [
            { id: 'alluri', name_en: 'Alluri Sitharama Raju', name_te: 'అల్లూరి సీతారామరాజు', lat: 18.06, lng: 82.52 },
            { id: 'anakapalli', name_en: 'Anakapalli', name_te: 'అనకాపల్లి', lat: 17.68, lng: 83.00 },
            { id: 'ananthapuramu', name_en: 'Ananthapuramu', name_te: 'అనంతపురము', lat: 14.68, lng: 77.60 },
            { id: 'annamayya', name_en: 'Annamayya', name_te: 'అన్నమయ్య', lat: 14.02, lng: 78.96 },
            { id: 'bapatla', name_en: 'Bapatla', name_te: 'బాపట్ల', lat: 15.90, lng: 80.46 },
            { id: 'chittoor', name_en: 'Chittoor', name_te: 'చిత్తూరు', lat: 13.21, lng: 79.10 },
            { id: 'konaseema', name_en: 'Dr. B.R. Ambedkar Konaseema', name_te: 'డా. బి.ఆర్. అంబేద్కర్ కోనసీమ', lat: 16.58, lng: 82.00 },
            { id: 'east_godavari', name_en: 'East Godavari', name_te: 'తూర్పు గోదావరి', lat: 17.00, lng: 81.80 },
            { id: 'eluru', name_en: 'Eluru', name_te: 'ఏలూరు', lat: 16.71, lng: 81.10 },
            { id: 'guntur', name_en: 'Guntur', name_te: 'గుంటూరు', lat: 16.30, lng: 80.43 },
            { id: 'kakinada', name_en: 'Kakinada', name_te: 'కాకినాడ', lat: 16.98, lng: 82.24 },
            { id: 'krishna', name_en: 'Krishna', name_te: 'కృష్ణా', lat: 16.18, lng: 81.13 },
            { id: 'kurnool', name_en: 'Kurnool', name_te: 'కర్నూలు', lat: 15.82, lng: 78.03 },
            { id: 'nandyal', name_en: 'Nandyal', name_te: 'నంద్యాల', lat: 15.48, lng: 78.48 },
            { id: 'ntr', name_en: 'NTR', name_te: 'ఎన్టీఆర్', lat: 16.50, lng: 80.64 },
            { id: 'palnadu', name_en: 'Palnadu', name_te: 'పల్నాడు', lat: 16.23, lng: 79.98 },
            { id: 'parvathipuram', name_en: 'Parvathipuram Manyam', name_te: 'పార్వతీపురం మన్యం', lat: 18.77, lng: 83.42 },
            { id: 'prakasam', name_en: 'Prakasam', name_te: 'ప్రకాశం', lat: 15.50, lng: 80.05 },
            { id: 'nellore', name_en: 'Sri Potti Sriramulu Nellore', name_te: 'శ్రీ పొట్టి శ్రీరాములు నెల్లూరు', lat: 14.44, lng: 79.98 },
            { id: 'sri_sathya_sai', name_en: 'Sri Sathya Sai', name_te: 'శ్రీ సత్యసాయి', lat: 14.16, lng: 77.81 },
            { id: 'srikakulam', name_en: 'Srikakulam', name_te: 'శ్రీకాకుళం', lat: 18.30, lng: 83.90 },
            { id: 'tirupati', name_en: 'Tirupati', name_te: 'తిరుపతి', lat: 13.62, lng: 79.41 },
            { id: 'visakhapatnam', name_en: 'Visakhapatnam', name_te: 'విశాఖపట్నం', lat: 17.68, lng: 83.21 },
            { id: 'vizianagaram', name_en: 'Vizianagaram', name_te: 'విజయనగరం', lat: 18.11, lng: 83.40 },
            { id: 'west_godavari', name_en: 'West Godavari', name_te: 'పశ్చిమ గోదావరి', lat: 16.54, lng: 81.52 },
            { id: 'ysr_kadapa', name_en: 'YSR Kadapa', name_te: 'వైఎస్సార్ కడప', lat: 14.47, lng: 78.82 }
        ];

        function findClosestDistrict(lat, lng) {
            let closest = AP_DISTRICT_CENTROIDS[0];
            let minDist = Infinity;
            AP_DISTRICT_CENTROIDS.forEach(d => {
                const dist = calculateDistance(lat, lng, d.lat, d.lng);
                if (dist < minDist) {
                    minDist = dist;
                    closest = d;
                }
            });
            return closest;
        }

        const handleLocation = () => {
            if (navigator.geolocation) {
                const lang = window.getLang ? window.getLang() : 'en';
                const isEn = lang === 'en';
                const btns = [document.getElementById('btnLocation'), document.getElementById('btnLocationFull')];
                const findingText = window.t ? window.t('mapLocationFinding') : '⏳ Locating...';
                const locationBtnText = window.t ? window.t('mapLocationBtn') : '📍 My Location';
                const yourLocText = window.t ? window.t('mapYourLocationPopup') : 'Your Location';

                btns.forEach(b => { if(b) b.innerHTML = findingText; });
                
                navigator.geolocation.getCurrentPosition(
                    async (pos) => {
                        userLat = pos.coords.latitude;
                        userLng = pos.coords.longitude;
                        
                        // Auto-detect closest AP District
                        const detectedDist = findClosestDistrict(userLat, userLng);
                        if (detectedDist) {
                            mapState.mode = 'AP';
                            mapState.district = detectedDist.name_en;
                            mapState.mandal = '';
                            mapState.village = '';
                            populateDropdowns();
                            syncUiFromState();

                            // Update notice banner
                            const noticeEl = document.getElementById('districtSchemesNotice') || document.getElementById('searchResultsFull');
                            if (noticeEl) {
                                const distName = lang === 'te' ? detectedDist.name_te : detectedDist.name_en;
                                const detLabel = lang === 'te' ? 'గుర్తించబడిన జిల్లా:' : (lang === 'hi' ? 'पहचाना गया जिला:' : 'Detected District:');
                                const nearLabel = lang === 'te' ? 'సమీప ఆసుపత్రులు & వర్తించే పథకాలు హైలైట్ చేయబడ్డాయి' : (lang === 'hi' ? 'नज़दीकी अस्पताल और सक्रिय योजनाएं दिखाई गई हैं' : 'Showing nearby hospitals & active schemes');
                                noticeEl.innerHTML = `📍 <strong>${detLabel}</strong> ${distName} — <span style="font-size:0.85rem; color:#059669;">${nearLabel}</span>`;
                            }
                        }

                        await loadFacilities(true);
                        btns.forEach(b => { if(b) b.innerHTML = locationBtnText; });
                        
                        if (inlineMapObj) {
                            if (inlineUserMarker) inlineMapObj.removeLayer(inlineUserMarker);
                            inlineUserMarker = L.circleMarker([userLat, userLng], {radius: 8, fillColor: '#228be6', color: '#fff', weight: 2, opacity: 1, fillOpacity: 0.8})
                                                .addTo(inlineMapObj)
                                                .bindPopup(`<b>Your Location</b><br><small>${detectedDist ? detectedDist.name_en : 'Andhra Pradesh'}</small>`)
                                                .bindTooltip('Your Location', { direction: 'top', offset: [0, -6] });
                        }
                        
                        if (fullMapObj) {
                            if (fullUserMarker) fullMapObj.removeLayer(fullUserMarker);
                            fullUserMarker = L.circleMarker([userLat, userLng], {radius: 8, fillColor: '#228be6', color: '#fff', weight: 2, opacity: 1, fillOpacity: 0.8})
                                              .addTo(fullMapObj)
                                              .bindPopup(`<b>Your Location</b><br><small>${detectedDist ? detectedDist.name_en : 'Andhra Pradesh'}</small>`)
                                              .bindTooltip('Your Location', { direction: 'top', offset: [0, -6] });
                        }
                        
                        applyFiltersAndRender();
                        
                        if (inlineMapObj) {
                            inlineMapObj.setView([userLat, userLng], 13);
                        }
                        if (fullMapObj) {
                            fullMapObj.setView([userLat, userLng], 13);
                        }
                    },
                    (err) => {
                        console.warn(`Geolocation Error [Code: ${err.code}]: ${err.message}`);
                        let errorMsg = window.t ? window.t('mapErrNotFound') : (isEn ? '❌ Location not found' : '❌ స్థానం దొరకలేదు');
                        if (err.code === 1) errorMsg = window.t ? window.t('mapErrDenied') : (isEn ? '❌ Location permission denied' : '❌ అనుమతి నిరాకరించబడింది');
                        else if (err.code === 2) errorMsg = window.t ? window.t('mapErrUnavailable') : (isEn ? '❌ Location unavailable' : '❌ స్థానం అందుబాటులో లేదు');
                        else if (err.code === 3) errorMsg = window.t ? window.t('mapErrTimeout') : (isEn ? '❌ Location request timed out' : '❌ సమయం ముగిసింది');
                        
                        btns.forEach(b => { if(b) b.innerHTML = errorMsg; });
                        setTimeout(() => { btns.forEach(b => { if(b) b.innerHTML = locationBtnText; }); }, 3000);
                    },
                    { enableHighAccuracy: true, timeout: 15000 }
                );
            }
        };

        ['typeSelect', 'typeSelectFull'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', handleTypeChange); });
        ['districtSelect', 'districtSelectFull'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', handleDistChange); });
        ['mandalSelect', 'mandalSelectFull'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', handleMandalChange); });
        ['villageSelect', 'villageSelectFull'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('change', handleVillageChange); });
        ['facilitySearchInput', 'facilitySearchInputFull'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('input', handleSearch); });
        ['btnMode', 'btnModeFull'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('click', handleModeToggle); });
        ['btnLocation', 'btnLocationFull'].forEach(id => { const el = document.getElementById(id); if (el) el.addEventListener('click', handleLocation); });
    }

    function fitFacilitiesBounds(map, facilities) {
        if (!map) return;

        let minLat = 90;
        let maxLat = -90;
        let minLng = 180;
        let maxLng = -180;
        let hasPoints = false;

        const validFacilities = (facilities || []).filter(hasValidCoordinates);

        if (validFacilities.length > 0) {
            validFacilities.forEach(f => {
                const lat = Number(f.lat);
                const lng = Number(f.lng);
                if (lat < minLat) minLat = lat;
                if (lat > maxLat) maxLat = lat;
                if (lng < minLng) minLng = lng;
                if (lng > maxLng) maxLng = lng;
                hasPoints = true;
            });
        }

        if (userLat !== null && userLng !== null) {
            if (userLat < minLat) minLat = userLat;
            if (userLat > maxLat) maxLat = userLat;
            if (userLng < minLng) minLng = userLng;
            if (userLng > maxLng) maxLng = userLng;
            hasPoints = true;
        }

        if (!hasPoints) return;

        if (minLat === maxLat && minLng === maxLng) {
            map.setView([minLat, minLng], 14);
            return;
        }

        const bounds = [[minLat, minLng], [maxLat, maxLng]];
        map.fitBounds(bounds, { padding: [20, 20], maxZoom: 14 });
    }

    function applyFiltersAndRender() {
        if (!mapFacilities || !mapFacilities.length) return;
        
        let filtered = mapFacilities;
        
        if (mapState.mode === 'ANANTHAPURAMU') {
            filtered = filtered.filter(f => f.district === 'Ananthapuramu');
        }
        
        if (mapState.type !== 'all') {
            if (mapState.type === 'Hospital') {
                filtered = filtered.filter(f =>
                    typeof f.type === 'string' &&
                    f.type.toLowerCase().includes('hospital')
                );
            } else {
                filtered = filtered.filter(f => f.type === mapState.type);
            }
        }
        if (mapState.mode === 'AP' && mapState.district) {
            filtered = filtered.filter(f => f.district === mapState.district);
        }
        if (mapState.mandal) filtered = filtered.filter(f => f.mandal === mapState.mandal);
        if (mapState.village) filtered = filtered.filter(f => f.village === mapState.village);
        
        if (mapState.search) {
            filtered = filtered.filter(f => {
                return (f.name && f.name.toLowerCase().includes(mapState.search)) ||
                       (f.village && f.village.toLowerCase().includes(mapState.search)) ||
                       (f.mandal && f.mandal.toLowerCase().includes(mapState.search)) ||
                       (f.district && f.district.toLowerCase().includes(mapState.search));
            });
        }
        
        const lang = window.getLang ? window.getLang() : 'en';
        const resultText = window.t ? window.t('mapFoundCount', { count: filtered.length }) : `Found: ${filtered.length}`;
        ['searchResults', 'searchResultsFull'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.innerText = resultText;
        });

        if (filtered.length > 0) {
            if (inlineMapObj) {
                fitFacilitiesBounds(inlineMapObj, filtered);
                renderFacilitiesOnMap(inlineMapObj, filtered, inlineFacilityMarkers);
            }
            if (fullMapObj) {
                fitFacilitiesBounds(fullMapObj, filtered);
                renderFacilitiesOnMap(fullMapObj, filtered, fullFacilityMarkers);
            }
        } else {
            if (inlineMapObj) {
                inlineFacilityMarkers.forEach(m => inlineMapObj.removeLayer(m));
                inlineFacilityMarkers.length = 0;
                fitFacilitiesBounds(inlineMapObj, []);
            }
            if (fullMapObj) {
                fullFacilityMarkers.forEach(m => fullMapObj.removeLayer(m));
                fullFacilityMarkers.length = 0;
                fitFacilitiesBounds(fullMapObj, []);
            }
        }
    }

    function getMarkerIcon(type) {
        let emoji = '🏥';
        if (type === 'PHC') emoji = '🩺';
        if (type === 'CHC') emoji = '🚑';
        
        return L.divIcon({
            html: `<div style="font-size:24px; text-shadow: 0 0 2px white; text-align:center;">${emoji}</div>`,
            className: 'custom-div-icon',
            iconSize: [30, 30],
            iconAnchor: [15, 15],
            popupAnchor: [0, -15]
        });
    }

    function renderFacilitiesOnMap(map, facilities, markersArray) {
        markersArray.forEach(m => map.removeLayer(m));
        markersArray.length = 0;
        
        let renderedCount = 0;
        let singleMarkerToOpen = null;
        const contactLabel = 'Contact:';
        const distLabel = 'Distance:';
        const kmUnit = 'km';
        const mandalSuffix = 'Mandal';
        
        facilities.forEach(fac => {
            if (!hasValidCoordinates(fac)) return;
            
            const lat = Number(fac.lat !== undefined ? fac.lat : fac.latitude);
            const lng = Number(fac.lng !== undefined ? fac.lng : fac.longitude);
            
            const rawType = fac.type || fac.facility_type || 'Hospital';
            let localizedType = rawType;
            if (rawType.toLowerCase().includes('hospital') || rawType === 'ఆసుపత్రి') {
                localizedType = 'Hospital';
            } else if (rawType === 'PHC') {
                localizedType = 'Primary Health Centre (PHC)';
            } else if (rawType === 'CHC') {
                localizedType = 'Community Health Centre (CHC)';
            }

            const safeName = window.escapeHtml(fac.name || 'Healthcare Facility');
            const safeType = window.escapeHtml(localizedType);
            const safeVillage = window.escapeHtml(fac.village || '');
            const safeMandal = window.escapeHtml(fac.mandal || '');
            const safeDistrict = window.escapeHtml(fac.district || '');
            const safeContact = window.escapeHtml(fac.contact || fac.phone || '');

            const marker = L.marker([lat, lng], {
                icon: getMarkerIcon(fac.type || fac.facility_type),
                title: fac.name || 'Healthcare Facility'
            }).addTo(map);

            // Consistent English Tooltip on Hover
            marker.bindTooltip(`<strong>${safeName}</strong><br><span style="color:#0284c7; font-size:0.8rem;">${safeType}</span>${safeDistrict ? `<br><span style="color:#64748b; font-size:0.75rem;">${safeDistrict}</span>` : ''}`, {
                direction: 'top',
                offset: [0, -10],
                opacity: 0.95
            });
            
            renderedCount++;
            singleMarkerToOpen = marker;
            
            let popupContent = '';
            if (safeName) popupContent += `<div style="font-family:system-ui, -apple-system, sans-serif; min-width:180px;"><strong style="font-size:0.95rem; color:#0f172a;">${safeName}</strong><br>`;
            if (safeType) popupContent += `<span style="font-size:0.82rem; color:#0284c7; font-weight:600;">${safeType}</span><br>`;
            
            let locParts = [];
            if (safeVillage) locParts.push(safeVillage);
            if (safeMandal) locParts.push(`${safeMandal} (${mandalSuffix})`);
            if (safeDistrict) locParts.push(safeDistrict);
            
            if (locParts.length > 0) popupContent += `<span style="font-size:0.82rem; color:#475569;">${locParts.join(', ')}</span><br>`;
            if (safeContact) popupContent += `<span style="font-size:0.82rem; color:#334155;"><b>${contactLabel}</b> ${safeContact}</span><br>`;
            if (fac.distance_km !== undefined && fac.distance_km !== null) {
                popupContent += `<span style="font-size:0.82rem; color:#059669; font-weight:600;"><b>${distLabel}</b> ${fac.distance_km} ${kmUnit}</span><br>`;
            }
            popupContent += `</div>`;
            
            marker.bindPopup(popupContent);
            markersArray.push(marker);
        });
        
        if (renderedCount === 1 && singleMarkerToOpen) {
            setTimeout(() => {
                singleMarkerToOpen.openPopup();
            }, 200);
        }
    }

    window.initInlineMap = async function() {
        const container = document.getElementById('inlineMap');
        const containerWrap = document.getElementById('inlineMapContainer');
        if (!container || !containerWrap || !window.L) return;
        
        containerWrap.style.display = 'block';
        setupEventListenersOnce();
        
        if (inlineMapObj) {
            inlineMapObj.remove();
            inlineMapObj = null;
            inlineFacilityMarkers = [];
            inlineUserMarker = null;
        }
        
        inlineMapObj = L.map('inlineMap');
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors',
            maxZoom: 18
        }).addTo(inlineMapObj);
        
        if (userLat !== null && userLng !== null) {
            const isEn = window.getLang && window.getLang() === 'en';
            const yourLocText = window.t ? window.t('mapYourLocationPopup') : (isEn ? 'Your Location' : 'మీ స్థానం');
            inlineUserMarker = L.circleMarker([userLat, userLng], {
                radius: 8, fillColor: '#228be6', color: '#fff', weight: 2, opacity: 1, fillOpacity: 0.8
            }).addTo(inlineMapObj)
              .bindPopup(`<b>Your Location</b>`)
              .bindTooltip('Your Location', { direction: 'top', offset: [0, -6] });
        }

        setTimeout(() => inlineMapObj.invalidateSize(), 100);

        await loadFacilities();
        applyFiltersAndRender();
    };

    window.expandMap = async function() {
        const overlay = document.getElementById('fullScreenMapContainer') || document.getElementById('mapOverlay');
        const mapDiv = document.getElementById('fullScreenMap');
        if (!overlay || !mapDiv || !window.L) return;
        
        overlay.style.display = 'flex';
        overlay.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        setupEventListenersOnce();

        if (window.SmartGovI18n && typeof window.SmartGovI18n.applyStaticTranslations === 'function') {
            window.SmartGovI18n.applyStaticTranslations();
        }
        populateDropdowns();
        syncUiFromState();
        
        if (!fullMapObj) {
            fullMapObj = L.map('fullScreenMap');
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors',
                maxZoom: 18
            }).addTo(fullMapObj);
            
            if (userLat !== null && userLng !== null) {
                fullUserMarker = L.circleMarker([userLat, userLng], {
                    radius: 8, fillColor: '#228be6', color: '#fff', weight: 2, opacity: 1, fillOpacity: 0.8
                }).addTo(fullMapObj)
                  .bindPopup(`<b>Your Location</b>`)
                  .bindTooltip('Your Location', { direction: 'top', offset: [0, -6] });
            }
        }
        
        if (inlineMapObj) {
            fullMapObj.setView(inlineMapObj.getCenter(), inlineMapObj.getZoom());
        }
        
        setTimeout(() => fullMapObj.invalidateSize(), 200);

        await loadFacilities();
        applyFiltersAndRender();
    };

    window.initMap = window.expandMap;

    window.closeMapOverlay = function() {
        const overlay = document.getElementById('fullScreenMapContainer') || document.getElementById('mapOverlay');
        if (overlay) {
            overlay.style.display = 'none';
            overlay.classList.add('hidden');
            document.body.style.overflow = '';
            
            if (fullMapObj && inlineMapObj) {
                inlineMapObj.setView(fullMapObj.getCenter(), fullMapObj.getZoom());
            }
        }
    };

    // Listen for language change events to re-render active interactive views
    window.addEventListener('languagechange', () => {
        renderFavoritesAndRecent();
        if (currentGuidedSchemeName) {
            renderGuidedStep(currentGuidedStep);
        }
        if (activeSymptomCategory) {
            renderSymptomResults(activeSymptomCategory);
        }
        populateDropdowns();
        syncUiFromState();
        applyFiltersAndRender();
    });

    const uxExports = {
        startGuidedMode,
        exitGuidedMode,
        nextGuidedStep,
        prevGuidedStep,
        goToGuidedStep,
        renderGuidedStep,
        renderStepPills,
        toggleFavorite,
        isFavorite,
        getFavorites,
        renderFavoritesAndRecent,
        initFontSize,
        setFontSize,
        initTheme,
        toggleContrast,
        applyTheme,
        openFeedbackModal,
        closeFeedbackModal,
        submitFeedback,
        initMap: window.expandMap,
        expandMap: window.expandMap,
        closeMapOverlay: window.closeMapOverlay,
        addRecent,
        getRecentSearches,
        addRecentSearch,
        removeRecentSearch,
        clearRecentSearches,
        renderRecentSearches,
        openSymptomFinder,
        closeSymptomFinder,
        showSymptomCategories,
        applyFontSize
    };

    window.SmartGovUX = uxExports;

    if (!window.SmartGovEnhanced) {
        window.SmartGovEnhanced = {};
    }
    window.SmartGovEnhanced.initMap = window.expandMap;
    window.SmartGovEnhanced.expandMap = window.expandMap;
    window.SmartGovEnhanced.closeMapOverlay = window.closeMapOverlay;
    window.SmartGovEnhanced.loadFacilities = loadFacilities;

    return uxExports;
})();


// ==========================================
// SCHEME COMPARISON LOGIC
// ==========================================
window.openCompareModal = function() {
    const modal = document.getElementById('compareModal');
    if (!modal) return;
    
    window.populateCompareDropdowns();
    if (typeof window.attachCompareListeners === 'function') {
        window.attachCompareListeners();
    }
    
    // Clear previous results
    const resultsContainer = document.getElementById('compareResults');
    if (resultsContainer) {
        const promptText = window.t ? window.t('compareEmptyPrompt') : 'Please select two schemes from the lists above to compare.';
        resultsContainer.innerHTML = `
            <div class="empty-state" style="text-align:center; padding:40px 20px; color:var(--muted); font-size:1.05rem;">
                ${window.escapeHtml(promptText)}
            </div>
        `;
    }

    if (typeof modal.showModal === 'function') {
        modal.showModal();
    } else {
        modal.classList.remove('hidden');
    }
};

window.closeCompareModal = function() {
    const modal = document.getElementById('compareModal');
    if (modal) {
        if (typeof modal.close === 'function') {
            modal.close();
        } else {
            modal.classList.add('hidden');
        }
    }
};

window.populateCompareDropdowns = function() {
    const s1 = document.getElementById('compareSelect1');
    const s2 = document.getElementById('compareSelect2');
    if (!s1 || !s2 || !window.schemesCatalog) return;

    const val1 = s1.value;
    const val2 = s2.value;

    const schemes = Object.keys(window.schemesCatalog).sort();
    const lang = window.getLang ? window.getLang() : 'en';
    const defaultText = window.t ? window.t('selectDropdownPlaceholder') : '-- Select Scheme --';

    const optionsHtml = `<option value="">${defaultText}</option>` + schemes.map(s => {
        const label = window.getLocalizedSchemeName ? window.getLocalizedSchemeName(s, lang) : s;
        return `<option value="${s}">${window.escapeHtml(label)}</option>`;
    }).join('');

    s1.innerHTML = optionsHtml;
    s2.innerHTML = optionsHtml;

    if (val1) s1.value = val1;
    if (val2) s2.value = val2;
};

window.renderComparison = function() {
    const s1Name = document.getElementById('compareSelect1')?.value;
    const s2Name = document.getElementById('compareSelect2')?.value;
    const resultsContainer = document.getElementById('compareResults');
    if (!resultsContainer) return;

    if (!s1Name || !s2Name) {
        const promptText = window.t ? window.t('compareEmptyPrompt') : 'Please select two schemes from the lists above to compare.';
        resultsContainer.innerHTML = `
            <div class="empty-state" style="text-align:center; padding:40px 20px; color:var(--muted); font-size:1.05rem;">
                ${window.escapeHtml(promptText)}
            </div>
        `;
        return;
    }

    const s1 = window.schemesCatalog[s1Name];
    const s2 = window.schemesCatalog[s2Name];
    const lang = window.getLang ? window.getLang() : 'en';
    const isEn = lang === 'en';
    const isHi = lang === 'hi';

    const getListHtml = (arr, fallbackText = '') => {
        const list = (Array.isArray(arr) && arr.length > 0)
            ? arr.map(item => (typeof item === 'object' && item !== null ? (isEn ? (item.name || item.name_en || '') : (isHi ? (item.name_hi || item.name || '') : (item.name_te || item.name || ''))) : String(item || ''))).filter(Boolean)
            : (fallbackText ? fallbackText.split(/\n|। |\. (?=\S|$)/).map(x => x.trim()).filter(Boolean).slice(0, 4) : []);
        if (list.length === 0) return '-';
        return `<ul>${list.map(item => `<li>${window.escapeHtml(item)}</li>`).join('')}</ul>`;
    };

    const s1Display = window.getLocalizedSchemeName ? window.getLocalizedSchemeName(s1Name, lang) : s1Name;
    const s2Display = window.getLocalizedSchemeName ? window.getLocalizedSchemeName(s2Name, lang) : s2Name;
    const s1Cat = window.translateCategory ? window.translateCategory(s1.category, lang) : (s1.category || '-');
    const s2Cat = window.translateCategory ? window.translateCategory(s2.category, lang) : (s2.category || '-');

    const lblCat = isEn ? 'Category' : (isHi ? 'श्रेणी' : 'వర్గం');
    const lblBenAmt = isEn ? 'Benefit Limit' : (isHi ? 'वित्तीय सहायता सीमा' : 'ఆర్థిక సాయం / పరిమితి');
    const lblBen = isEn ? 'Benefits' : (isHi ? 'लाभ' : 'ప్రయోజనాలు');
    const lblElig = isEn ? 'Eligibility' : (isHi ? 'पात्रता' : 'అర్హతలు');
    const lblDocs = isEn ? 'Required Documents' : (isHi ? 'आवश्यक दस्तावेज' : 'అవసరమైన పత్రాలు');

    const pickAmt = (sc) => isEn
        ? (sc.benefit_amount || sc.target_beneficiary || '-')
        : (isHi ? (sc.benefit_amount_hi || sc.target_beneficiary_hi || sc.benefit_amount || '-') : (sc.benefit_amount_te || sc.target_beneficiary_te || sc.benefit_amount || '-'));

    const html = `
        <table class="compare-table">
            <thead>
                <tr>
                    <th class="attribute-col" style="border:none; background:transparent;"></th>
                    <th class="compare-header">${window.escapeHtml(s1Display)}</th>
                    <th class="compare-header">${window.escapeHtml(s2Display)}</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td class="attribute-col">${lblCat}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s1Display)}">${window.escapeHtml(s1Cat)}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s2Display)}">${window.escapeHtml(s2Cat)}</td>
                </tr>
                <tr>
                    <td class="attribute-col">${lblBenAmt}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s1Display)}">${window.escapeHtml(pickAmt(s1))}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s2Display)}">${window.escapeHtml(pickAmt(s2))}</td>
                </tr>
                <tr>
                    <td class="attribute-col">${lblBen}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s1Display)}">${getListHtml(isEn ? s1.benefits : (isHi ? (s1.benefits_hi || s1.benefits) : (s1.benefits_te || s1.benefits)), isEn ? s1.simplified?.benefits : (isHi ? s1.hindi?.benefits : s1.telugu?.benefits))}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s2Display)}">${getListHtml(isEn ? s2.benefits : (isHi ? (s2.benefits_hi || s2.benefits) : (s2.benefits_te || s2.benefits)), isEn ? s2.simplified?.benefits : (isHi ? s2.hindi?.benefits : s2.telugu?.benefits))}</td>
                </tr>
                <tr>
                    <td class="attribute-col">${lblElig}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s1Display)}">${getListHtml(isEn ? s1.eligibility_criteria : (isHi ? (s1.eligibility_criteria_hi || s1.eligibility_criteria) : (s1.eligibility_criteria_te || s1.eligibility_criteria)), isEn ? s1.simplified?.eligibility : (isHi ? s1.hindi?.eligibility : s1.telugu?.eligibility))}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s2Display)}">${getListHtml(isEn ? s2.eligibility_criteria : (isHi ? (s2.eligibility_criteria_hi || s2.eligibility_criteria) : (s2.eligibility_criteria_te || s2.eligibility_criteria)), isEn ? s2.simplified?.eligibility : (isHi ? s2.hindi?.eligibility : s2.telugu?.eligibility))}</td>
                </tr>
                <tr>
                    <td class="attribute-col">${lblDocs}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s1Display)}">${getListHtml(s1.required_documents)}</td>
                    <td class="value-col" data-scheme-name="${window.escapeHtml(s2Display)}">${getListHtml(s2.required_documents)}</td>
                </tr>
            </tbody>
        </table>
    `;

    resultsContainer.innerHTML = html;
};

// Attach listeners for compare
function attachCompareListeners() {
    const s1 = document.getElementById('compareSelect1');
    const s2 = document.getElementById('compareSelect2');
    if (s1 && !s1.dataset.hasCompareListener) {
        s1.dataset.hasCompareListener = 'true';
        s1.addEventListener('change', window.renderComparison);
    }
    if (s2 && !s2.dataset.hasCompareListener) {
        s2.dataset.hasCompareListener = 'true';
        s2.addEventListener('change', window.renderComparison);
    }
}
window.attachCompareListeners = attachCompareListeners;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', attachCompareListeners);
} else {
    attachCompareListeners();
}

/**
 * =============================================================================
 * BatchSchemeLoader: High-Performance Progressive Batch Fetching Engine
 * =============================================================================
 * Ensures instantaneous portal & Recharts dashboard initializations while
 * continuously and smoothly streaming scraped schemes in non-blocking batches.
 */
window.BatchSchemeLoader = (function () {
    const BATCH_SIZE = 25;
    const CACHE_KEY = 'smartgov_schemes_batch_cache_v2';
    const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

    let isFetching = false;
    let totalSchemes = 0;
    let loadedSchemes = 0;
    let currentPage = 1;

    function getSessionCache() {
        try {
            const raw = sessionStorage.getItem(CACHE_KEY);
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (Date.now() - (parsed.timestamp || 0) < CACHE_TTL && parsed.schemes) {
                return parsed;
            }
        } catch (e) {
            console.warn('[BatchLoader] Cache read failed', e);
        }
        return null;
    }

    function saveSessionCache(schemesMap, total) {
        try {
            sessionStorage.setItem(CACHE_KEY, JSON.stringify({
                timestamp: Date.now(),
                total,
                schemes: schemesMap
            }));
        } catch (e) {
            console.warn('[BatchLoader] Cache write quota exceeded', e);
        }
    }

    function notifyBatchProgress(detail) {
        window.dispatchEvent(new CustomEvent('schemesBatchProgress', { detail }));
    }

    function notifyBatchLoaded(detail) {
        window.dispatchEvent(new CustomEvent('schemesBatchLoaded', { detail }));
    }

    async function fetchBatch(page = 1, limit = BATCH_SIZE) {
        try {
            const res = await fetch(`/api/schemes/batch?page=${page}&limit=${limit}`, {
                headers: { 'Accept': 'application/json' }
            });
            if (!res.ok) throw new Error(`HTTP error ${res.status}`);
            return await res.json();
        } catch (err) {
            console.error(`[BatchLoader] Failed to fetch batch ${page}:`, err);
            return null;
        }
    }

    async function fetchSummary() {
        try {
            const res = await fetch('/api/schemes/summary', {
                headers: { 'Accept': 'application/json' }
            });
            if (!res.ok) return null;
            return await res.json();
        } catch (e) {
            return null;
        }
    }

    async function startProgressiveBatchHydration(options = {}) {
        if (isFetching) return;
        isFetching = true;

        if (!window.schemesCatalog) {
            window.schemesCatalog = {};
        }

        const existingCount = Object.keys(window.schemesCatalog).length;
        loadedSchemes = existingCount;

        // 1. If catalog already has schemes in memory from initial render, cache and return immediately
        if (!options.force && existingCount >= 15) {
            saveSessionCache(window.schemesCatalog, existingCount);
            notifyBatchLoaded({
                page: 1,
                totalPages: 1,
                loaded: existingCount,
                total: existingCount,
                progress: 100,
                fromCache: true
            });
            isFetching = false;
            return;
        }

        // 2. Check Session Cache for zero-latency boot
        const cached = getSessionCache();
        if (cached && Object.keys(cached.schemes).length > existingCount) {
            Object.assign(window.schemesCatalog, cached.schemes);
            loadedSchemes = Object.keys(window.schemesCatalog).length;
            totalSchemes = cached.total || loadedSchemes;
            if (window.registerNewSchemesBatch) {
                window.registerNewSchemesBatch(cached.schemes, true);
            }
            notifyBatchLoaded({
                page: 1,
                totalPages: 1,
                loaded: loadedSchemes,
                total: totalSchemes,
                progress: 100,
                fromCache: true
            });
            isFetching = false;
            return;
        }

        // 2. Fetch Batch 1 if not already populated
        const batch1 = await fetchBatch(1, BATCH_SIZE);
        if (batch1 && batch1.success) {
            totalSchemes = batch1.total || 0;
            const newItems = batch1.schemes || {};
            Object.assign(window.schemesCatalog, newItems);
            loadedSchemes = Object.keys(window.schemesCatalog).length;

            if (window.registerNewSchemesBatch) {
                window.registerNewSchemesBatch(newItems, false);
            }

            const totalPages = batch1.totalPages || 1;
            const progress = Math.min(100, Math.round((loadedSchemes / (totalSchemes || 1)) * 100));

            notifyBatchProgress({
                page: 1,
                totalPages,
                loaded: loadedSchemes,
                total: totalSchemes,
                progress
            });

            notifyBatchLoaded({
                page: 1,
                totalPages,
                loaded: loadedSchemes,
                total: totalSchemes,
                progress,
                batch: newItems
            });

            // 3. Fetch remaining batches progressively in non-blocking background loop
            if (totalPages > 1) {
                for (let p = 2; p <= totalPages; p++) {
                    // Small yield to let UI and user interactions remain 60fps buttery smooth
                    await new Promise(r => setTimeout(r, 60));
                    const nextBatch = await fetchBatch(p, BATCH_SIZE);
                    if (nextBatch && nextBatch.success && nextBatch.schemes) {
                        Object.assign(window.schemesCatalog, nextBatch.schemes);
                        loadedSchemes = Object.keys(window.schemesCatalog).length;
                        if (window.registerNewSchemesBatch) {
                            window.registerNewSchemesBatch(nextBatch.schemes, false);
                        }
                        const curProgress = Math.min(100, Math.round((loadedSchemes / (totalSchemes || 1)) * 100));
                        notifyBatchProgress({
                            page: p,
                            totalPages,
                            loaded: loadedSchemes,
                            total: totalSchemes,
                            progress: curProgress
                        });
                        notifyBatchLoaded({
                            page: p,
                            totalPages,
                            loaded: loadedSchemes,
                            total: totalSchemes,
                            progress: curProgress,
                            batch: nextBatch.schemes
                        });
                    }
                }
            }

            // Save consolidated cache
            saveSessionCache(window.schemesCatalog, totalSchemes);
        }

        isFetching = false;
    }

    async function syncLatestScrapedSchemes() {
        try {
            isFetching = true;
            sessionStorage.removeItem(CACHE_KEY);
            const refRes = await fetch('/api/schemes/refresh', { method: 'POST', headers: getCsrfHeader() });
            const refData = await refRes.json();
            isFetching = false;
            await startProgressiveBatchHydration({ force: true });
            return refData;
        } catch (err) {
            isFetching = false;
            console.error('[BatchLoader] Refresh failed:', err);
            throw err;
        }
    }

    return {
        init: startProgressiveBatchHydration,
        fetchBatch,
        fetchSummary,
        syncLatest: syncLatestScrapedSchemes,
        getStatus: () => ({ isFetching, loadedSchemes, totalSchemes })
    };
})();

window.syncLatestScrapedSchemesBatch = function () {
    const lang = window.getLang ? window.getLang() : 'en';
    const noticeEl = document.getElementById('batchSyncStatusBanner');
    if (noticeEl) {
        const msg = lang === 'te' ? 'డేటాబేస్ నుండి తాజా పథకాలను సమన్వయం చేస్తోంది...' : (lang === 'hi' ? 'डेटाबेस से नवीनतम योजनाएं सिंक हो रही हैं...' : 'Syncing latest scraped schemes from database...');
        noticeEl.innerHTML = `🔄 <span style="font-weight:600;">${msg}</span>`;
        noticeEl.style.display = 'block';
    }

    return window.BatchSchemeLoader.syncLatest()
        .then(res => {
            if (noticeEl) {
                const count = res.schemes_count || Object.keys(window.schemesCatalog || {}).length;
                const doneMsg = lang === 'te'
                    ? `విజయవంతంగా ${count} ఆరోగ్య పథకాలు అప్‌డేట్ చేయబడ్డాయి!`
                    : (lang === 'hi' ? `${count} सक्रिय स्वास्थ्य योजनाएं सफलतापूर्वक सिंक हो गईं!` : `Successfully synchronized ${count} active healthcare schemes!`);
                noticeEl.innerHTML = `✅ <span style="font-weight:600; color:#10b981;">${doneMsg}</span>`;
                setTimeout(() => {
                    if (noticeEl) noticeEl.style.display = 'none';
                }, 4000);
            }
        })
        .catch(() => {
            if (noticeEl) {
                const errMsg = lang === 'te' ? 'సమన్వయం విఫలమైంది. దయచేసి నెట్‌వర్క్ తనిఖీ చేయండి.' : (lang === 'hi' ? 'सिंक विफल रहा। कृपया नेटवर्क जांचें।' : 'Sync failed. Please check network connection.');
                noticeEl.innerHTML = `⚠️ <span style="color:#ef4444;">${errMsg}</span>`;
            }
        });
};

