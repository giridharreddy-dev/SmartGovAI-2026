/**
 * SchemeChatbot - Real-time AI Health Scheme Assistant powered by Gemini API
 * Provides multi-turn conversational AI, voice recognition, TTS playback,
 * and grounded Andhra Pradesh & National Healthcare scheme guidance.
 */

class SchemeChatbot {
    constructor(options = {}) {
        this.containerId = options.containerId || 'chatModal';
        this.apiEndpoint = options.apiEndpoint || '/api/chat';
        this.history = [];
        this.mode = options.mode || 'fast'; // 'fast' | 'accurate' | 'general' | 'complex'
        this.lang = options.lang || (window.getLang ? window.getLang() : 'en');
        this.isListening = false;
        this.isThinking = false;
        this.recognition = null;
        this.onMessageReceived = options.onMessageReceived || null;
    }

    init() {
        const dialog = document.getElementById(this.containerId);
        if (!dialog) {
            return;
        }

        const form = document.getElementById('chatForm');
        const input = document.getElementById('chatInput');
        const micBtn = document.getElementById('chatMicBtn');
        const clearBtn = document.getElementById('chatClearHistoryBtn');
        const messagesContainer = document.getElementById('chatMessages');

        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const text = input ? input.value.trim() : '';
                if (text) {
                    if (input) input.value = '';
                    await this.sendMessage(text);
                }
            });
        }

        if (micBtn) {
            micBtn.addEventListener('click', () => this.toggleVoiceInput());
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', () => this.reset());
        }

        const downloadBtn = document.getElementById('downloadChatBtn');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', () => this.downloadHistory());
        }

        if (messagesContainer && !messagesContainer.dataset.schemeDelegateAttached) {
            messagesContainer.dataset.schemeDelegateAttached = 'true';
            messagesContainer.addEventListener('click', (event) => {
                const btn = event.target.closest('.chat-scheme-btn');
                if (!btn) return;
                const schemeName = btn.dataset.scheme;
                if (schemeName && typeof window.fetchScheme === 'function') {
                    window.fetchScheme(schemeName);
                    this.close();
                }
            });
        }

        const modelPills = document.querySelectorAll('.chat-model-pill, .model-chip');
        modelPills.forEach((pill) => {
            pill.addEventListener('click', () => {
                modelPills.forEach((p) => {
                    p.classList.remove('active');
                    p.setAttribute('aria-checked', 'false');
                });
                pill.classList.add('active');
                pill.setAttribute('aria-checked', 'true');
                this.mode = pill.dataset.mode || 'fast';
                this.updateModelBadge();
            });
        });

        window.addEventListener('languagechange', (e) => {
            if (e.detail && e.detail.lang) {
                this.lang = e.detail.lang;
            }
        });
    }

    getCsrfHeaders() {
        const meta = document.querySelector('meta[name="csrf-token"]');
        return meta ? { 'X-CSRFToken': meta.getAttribute('content') } : {};
    }

    downloadHistory() {
        const lang = window.getLang ? window.getLang() : (this.lang || 'en');
        if (!this.history || this.history.length === 0) {
            if (typeof window.showToast === 'function') {
                const emptyMsg = lang === 'te'
                    ? 'డౌన్‌లోడ్ చేయడానికి ఎటువంటి చాట్ సంభాషణ నమోదు కాలేదు.'
                    : (lang === 'hi' ? 'डाउनलोड करने के लिए कोई चैट इतिहास उपलब्ध नहीं है।' : 'No conversation history available to download.');
                window.showToast(emptyMsg, 'error');
            }
            return;
        }

        const now = new Date();
        const formattedDate = now.toLocaleDateString() + ' ' + now.toLocaleTimeString();

        let exportContent = '===========================================================\n';
        exportContent += ' SmartGovAI - Healthcare & Welfare Schemes Chat Summary\n';
        exportContent += ` Exported: ${formattedDate}\n`;
        exportContent += '===========================================================\n\n';

        this.history.forEach((turn) => {
            const speaker = turn.role === 'user' ? 'Citizen' : 'SmartGov AI';
            exportContent += `[${speaker}]\n${turn.text || turn.content || ''}\n\n`;
        });

        exportContent += '===========================================================\n';
        exportContent += 'Helplines: Emergency Ambulance: 108 | Health Advice: 104 | Mother & Child: 102\n';

        const blob = new Blob([exportContent], { type: 'text/plain;charset=utf-8' });
        const downloadUrl = URL.createObjectURL(blob);
        const downloadLink = document.createElement('a');
        downloadLink.download = `SmartGovAI-Health-Chat-${now.toISOString().slice(0, 10)}.txt`;
        downloadLink.href = downloadUrl;
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    }

    async sendMessage(query, overrideMode = null) {
        if (!query || this.isThinking) return;

        const effectiveMode = overrideMode || this.mode;
        const lang = window.getLang ? window.getLang() : (this.lang || 'en');

        this.appendMessage('user', query);
        this.history.push({ role: 'user', text: query });

        this.isThinking = true;
        const typingId = this.showTypingIndicator(effectiveMode);

        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    ...this.getCsrfHeaders()
                },
                body: JSON.stringify({
                    question: query,
                    history: this.history.slice(-10),
                    lang: lang,
                    mode: effectiveMode
                })
            });

            const data = await response.json();
            this.removeTypingIndicator(typingId);
            this.isThinking = false;

            if (!response.ok || data.error) {
                const errText = data.error || `HTTP ${response.status}`;
                const errMsg = lang === 'te'
                    ? `క్షమించండి, ప్రతిస్పందన లోపం: ${errText}`
                    : (lang === 'hi' ? `क्षमा करें, त्रुटि हुई: ${errText}` : `Sorry, an error occurred: ${errText}`);
                this.appendMessage('assistant', errMsg);
                return;
            }

            const defaultAns = lang === 'te' ? 'సమాధానం అందలేదు.' : (lang === 'hi' ? 'कोई उत्तर प्राप्त नहीं हुआ।' : 'No response received.');
            const answer = data.response || data.answer || data.text || defaultAns;
            const matchedSchemes = data.matched_schemes || [];
            const modelUsed = data.model_used || data.model || this.getModelLabel(effectiveMode);

            this.appendMessage('assistant', answer, {
                model: modelUsed,
                matchedSchemes
            });

            this.scrollToBottom(true);
            this.history.push({ role: 'assistant', text: answer });

            if (typeof this.onMessageReceived === 'function') {
                this.onMessageReceived(answer, data);
            }
        } catch (err) {
            console.error('[SchemeChatbot] Error sending message:', err);
            this.removeTypingIndicator(typingId);
            this.isThinking = false;
            const netErrMsg = lang === 'te'
                ? 'నెట్‌వర్క్ ఇబ్బంది ఉంది. దయచేసి మీ ఇంటర్నెట్ కనెక్షన్ సరిచూసుకుని మళ్ళీ ప్రయత్నించండి.'
                : (lang === 'hi'
                    ? 'नेटवर्क समस्या है। कृपया अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।'
                    : 'Network issue detected. Please verify your connection or retry your health scheme query.');
            this.appendMessage('assistant', netErrMsg);
            this.scrollToBottom(true);
        }
    }

    scrollToBottom(smooth = true) {
        const container = document.getElementById('chatMessages');
        if (!container) return;
        const performScroll = () => {
            try {
                container.scrollTo({
                    top: container.scrollHeight,
                    behavior: smooth ? 'smooth' : 'auto'
                });
            } catch (e) {
                container.scrollTop = container.scrollHeight;
            }
        };
        performScroll();
        requestAnimationFrame(() => {
            performScroll();
            setTimeout(performScroll, 60);
        });
    }

    appendMessage(role, text, meta = {}) {
        const container = document.getElementById('chatMessages');
        if (!container) return;

        const isUser = role === 'user';
        const lang = window.getLang ? window.getLang() : (this.lang || 'en');

        const wrapper = document.createElement('div');
        wrapper.className = `chat-bubble-wrap ${isUser ? 'user-wrap' : 'bot-wrap'}`;

        const avatar = document.createElement('div');
        avatar.className = `chat-avatar ${isUser ? 'user-avatar' : 'bot-avatar'}`;
        avatar.setAttribute('aria-hidden', 'true');
        avatar.innerHTML = isUser ? '👤' : '🤖';

        const bubble = document.createElement('div');
        bubble.className = `chat-bubble ${isUser ? 'user-bubble' : 'bot-bubble'}`;

        if (isUser) {
            bubble.innerHTML = `<p>${this.escapeHtml(text)}</p>`;
            wrapper.appendChild(bubble);
            wrapper.appendChild(avatar);
        } else {
            const formattedText = this.formatResponseText(text);
            let schemeBtnsHtml = '';

            if (Array.isArray(meta.matchedSchemes) && meta.matchedSchemes.length > 0) {
                const relatedLabel = lang === 'te' ? '📌 సంబంధిత ఆరోగ్య పథకాలు:' : (lang === 'hi' ? '📌 संबंधित स्वास्थ्य योजनाएं:' : '📌 Related Health Schemes:');
                schemeBtnsHtml = `
                    <div class="chat-matched-schemes" style="margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(0,0,0,0.08); display: flex; flex-wrap: wrap; gap: 6px;">
                        <span style="font-size: 0.72rem; color: #64748b; font-weight: 600; width: 100%;">
                            ${relatedLabel}
                        </span>
                        ${meta.matchedSchemes.map((item) => {
                            const sName = typeof item === 'string' ? item : (item.scheme_name || '');
                            let label = sName;
                            if (lang === 'te' && typeof item === 'object' && item.telugu_name) label = item.telugu_name;
                            else if (lang === 'hi' && typeof item === 'object' && item.hindi_name) label = item.hindi_name;
                            if (window.getLocalizedSchemeName && sName) label = window.getLocalizedSchemeName(sName, lang);
                            if (!sName) return '';
                            return `
                                <button type="button" class="chat-scheme-btn" data-scheme="${this.escapeHtml(sName)}" style="background: var(--primary-light, #e0f2fe); color: var(--primary-dark, #0369a1); border: 1px solid #bae6fd; border-radius: 6px; padding: 4px 8px; font-size: 0.75rem; font-weight: 700; cursor: pointer;">
                                    🔍 ${this.escapeHtml(label)}
                                </button>
                            `;
                        }).join('')}
                    </div>
                `;
            }

            const modelBadge = meta.model
                ? `<span class="chat-model-badge" style="font-size: 0.68rem; background: #f1f5f9; color: #475569; padding: 2px 6px; border-radius: 4px; font-weight: 600; float: right;">🤖 ${this.escapeHtml(meta.model)}</span>`
                : '';

            bubble.innerHTML = `
                ${modelBadge}
                <div class="bot-text">${formattedText}</div>
                ${schemeBtnsHtml}
            `;
            wrapper.appendChild(avatar);
            wrapper.appendChild(bubble);
        }

        container.appendChild(wrapper);
        this.scrollToBottom(true);
    }

    showTypingIndicator(mode) {
        const container = document.getElementById('chatMessages');
        if (!container) return null;

        const id = 'typing_' + Date.now();
        const lang = window.getLang ? window.getLang() : (this.lang || 'en');
        const modelName = this.getModelLabel(mode);
        const typingLabel = lang === 'te'
            ? `జెమిని (${this.escapeHtml(modelName)}) టైప్ చేస్తోంది...`
            : (lang === 'hi'
                ? `जेमिनी (${this.escapeHtml(modelName)}) उत्तर लिख रहा है...`
                : `Gemini (${this.escapeHtml(modelName)}) typing...`);

        const wrapper = document.createElement('div');
        wrapper.id = id;
        wrapper.className = 'chat-bubble-wrap bot-wrap typing-wrap';
        wrapper.innerHTML = `
            <div class="chat-avatar bot-avatar" aria-hidden="true">🤖</div>
            <div class="chat-bubble bot typing" style="display: inline-flex; align-items: center; gap: 8px;">
                <div class="typing-dots-container" style="display: flex; align-items: center; gap: 4px;">
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                    <span class="typing-dot"></span>
                </div>
                <span class="typing-status-text" style="font-size: 0.78rem; color: #64748b; font-weight: 600;">
                    ${typingLabel}
                </span>
            </div>
        `;

        container.appendChild(wrapper);
        this.scrollToBottom(true);
        return id;
    }

    removeTypingIndicator(id) {
        if (!id) return;
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    formatResponseText(text) {
        if (!text) return '';
        const formatted = this.escapeHtml(text)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n\n/g, '<br><br>')
            .replace(/\n• (.*?)(?=<br>|\n|$)/g, '<br>• $1')
            .replace(/\n/g, '<br>');
        return `<p>${formatted}</p>`;
    }

    toggleVoiceInput() {
        const micBtn = document.getElementById('chatMicBtn');
        const lang = window.getLang ? window.getLang() : (this.lang || 'en');

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            if (typeof window.showToast === 'function') {
                const msg = lang === 'te'
                    ? 'మీ బ్రౌజర్‌లో వాయిస్ రికగ్నిషన్ సపోర్ట్ లేదు.'
                    : (lang === 'hi' ? 'आपके ब्राउज़र में वॉइस पहचान समर्थित नहीं है।' : 'Speech recognition is not supported in this browser.');
                window.showToast(msg, 'error');
            }
            return;
        }

        if (this.isListening) {
            if (this.recognition) this.recognition.stop();
            this.isListening = false;
            if (micBtn) micBtn.classList.remove('listening');
            return;
        }

        try {
            this.recognition = new SpeechRecognition();
            this.recognition.lang = lang === 'te' ? 'te-IN' : (lang === 'hi' ? 'hi-IN' : 'en-IN');
            this.recognition.continuous = false;
            this.recognition.interimResults = true;

            this.recognition.onstart = () => {
                this.isListening = true;
                if (micBtn) micBtn.classList.add('listening');
            };

            this.recognition.onresult = (e) => {
                let interim = '';
                let final = '';
                for (let i = e.resultIndex; i < e.results.length; ++i) {
                    if (e.results[i].isFinal) {
                        final += e.results[i][0].transcript;
                    } else {
                        interim += e.results[i][0].transcript;
                    }
                }
                const spoken = (final || interim).trim();
                const input = document.getElementById('chatInput');
                if (input && spoken) {
                    input.value = spoken;
                }
                if (final) {
                    this.isListening = false;
                    if (micBtn) micBtn.classList.remove('listening');
                    this.sendMessage(final);
                }
            };

            this.recognition.onerror = () => {
                this.isListening = false;
                if (micBtn) micBtn.classList.remove('listening');
            };

            this.recognition.start();
        } catch (err) {
            console.error('[SchemeChatbot] Voice error:', err);
            this.isListening = false;
            if (micBtn) micBtn.classList.remove('listening');
        }
    }

    reset() {
        this.history = [];
        const container = document.getElementById('chatMessages');
        if (container) {
            const lang = window.getLang ? window.getLang() : (this.lang || 'en');
            const welcomeText = lang === 'te'
                ? '👋 నమస్కారం! నేను Gemini ద్వారా నడిచే SmartGovAI ఆరోగ్య సహాయకుడిని. ఆంధ్రప్రదేశ్ మరియు జాతీయ ఆరోగ్య పథకాల గురించి నన్ను ఏదైనా ప్రశ్న అడగండి.'
                : (lang === 'hi'
                    ? '👋 नमस्ते! मैं Gemini द्वारा संचालित SmartGovAI स्वास्थ्य सलाहकार हूँ। आप मुझसे आंध्र प्रदेश और राष्ट्रीय स्वास्थ्य योजनाओं के बारे में कोई भी प्रश्न पूछ सकते हैं।'
                    : '👋 Hello! I am your SmartGovAI Health Advisor powered by Gemini. Ask me any question about Andhra Pradesh & National Health Schemes.');
            container.innerHTML = `
                <div class="chat-bubble-wrap bot-wrap">
                    <div class="chat-avatar bot-avatar" aria-hidden="true">🤖</div>
                    <div class="chat-bubble bot-bubble">
                        <p>${welcomeText}</p>
                    </div>
                </div>
            `;
        }
    }

    open() {
        const dialog = document.getElementById(this.containerId);
        if (dialog && typeof dialog.showModal === 'function') {
            if (!dialog.open) dialog.showModal();
            document.getElementById('chatInput')?.focus();
        }
    }

    close() {
        const dialog = document.getElementById(this.containerId);
        if (dialog && typeof dialog.close === 'function' && dialog.open) {
            dialog.close();
        }
    }

    getModelLabel(mode) {
        if (mode === 'fast') return 'gemini-3.1-flash-lite';
        if (mode === 'accurate' || mode === 'complex') return 'gemini-3.5-flash';
        return 'gemini-3.5-flash';
    }

    updateModelBadge() {
        const badge = document.getElementById('chatActiveModelBadge');
        if (badge) {
            badge.textContent = `🤖 ${this.getModelLabel(this.mode)}`;
        }
    }

    escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
}

window.SchemeChatbot = SchemeChatbot;
window.smartGovChatbot = new SchemeChatbot();

document.addEventListener('DOMContentLoaded', () => {
    window.smartGovChatbot.init();
});
