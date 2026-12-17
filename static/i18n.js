/**
 * SmartGovAI Localization Engine (i18n.js)
 * Global English ↔ Telugu ↔ Hindi localization system.
 * Defaults to English ('en') on initial visit, with persistent localStorage support.
 */

(function () {
    'use strict';

    const STORAGE_KEY = 'smartgov_lang';
    const DEFAULT_LANG = 'en';
    const SUPPORTED_LANGS = new Set(['en', 'te', 'hi']);

    const TRANSLATIONS = {
        en: {
            // App Shell & Header
            appTitle: 'SmartGovAI',
            documentTitle: 'SmartGovAI Health Portal | Citizen Healthcare Schemes',
            // Compare
            compareSchemes: 'Compare Schemes',
            compareSub: 'Side-by-Side Comparison',
            compareModalTitle: 'Compare Schemes',
            compareSelect1: 'First Scheme',
            compareSelect2: 'Second Scheme',
            compareEmptyPrompt: 'Please select two schemes from the lists above to compare.',

            appSubtitle: 'Discover free medical care, medicines, surgeries, and government schemes easily.',
            heroBadge: 'Citizen Information Guide • Public Health',
            heroSub: 'Accessible Guide for Rural & Elderly Citizens',
            floatingAssistantLabel: 'AI Assistant',
            appEyebrow: 'Andhra Pradesh Healthcare Assistance',
            footerCredit: 'SmartGovAI - Community Service Project',
            footerDesc: 'This platform is designed to simplify government healthcare schemes. We value your feedback to improve this project.',
            footerAdminDashboard: '📊 Admin / Impact Dashboard',
            reportToProfessor: 'Report Feedback',
            appSubhead: 'National & State Health Welfare Schemes',
            langLabel: 'Language:',
            langToggleEn: 'English',
            langToggleTe: 'తెలుగు',
            langToggleHi: 'हिन्दी',
            langToggleEnTitle: 'Switch to English',
            langToggleTeTitle: 'తెలుగులోకి మార్చండి',
            langToggleHiTitle: 'हिन्दी में बदलें',
            fontSizeLabel: 'Text Size:',
            fontSizeSmall: 'Small text (A-)',
            fontSizeNormal: 'Normal text (A)',
            fontSizeLarge: 'Large text (A+)',
            fontSizeExtraLarge: 'Extra large text (A++)',
            fontSizeAria: 'Adjust font size',
            reportModalTitle: 'Report Issue / Feedback',
            feedbackCategoryLabel: 'Category:',
            feedbackOptionWrongInfo: 'Incorrect Information',
            feedbackOptionAudio: 'Audio Issue',
            feedbackOptionMissing: 'Missing Scheme',
            feedbackOptionSuggestion: 'Suggestion',
            feedbackDescLabel: 'Description:',
            feedbackPlaceholder: 'Briefly describe the issue...',
            feedbackSubmitBtn: 'Submit Feedback',
            feedbackSubmitting: 'Submitting...',
            feedbackSelectPdfPrompt: '⚠️ Please select a PDF or image file first.',
            feedbackConsentPrompt: '⚠️ Please check "I confirm this document contains no personal data / PII and consent to processing" before uploading.',
            fileTooLargeError: 'File size exceeds 20MB limit. Please select a document under 20MB.',
            pdfOcrSupport: 'Supports scanned image documents (OCR) & PDFs (Max: 20 MB)',
            pdfProcTitle: 'Understanding Document...',
            pdfProcDesc: 'SmartGov AI is simplifying the document into clear steps.',
            pdfProcRead: 'Reading your document...',
            pdfProcExtract: 'Extracting key eligibility criteria...',
            pdfProcTranslate: 'Formatting into active language...',
            pdfProcAudio: 'Preparing audio guide...',
            mapSearchPlaceholder: '🔍 Search facilities...',
            themeToggle: 'Toggle Theme',
            contrastBtn: 'Contrast',
            themeLight: 'Light',
            themeDark: 'Dark',
            themeContrast: 'Contrast',
            shareWhatsAppBtn: '📱 Share on WhatsApp',
            shareSmsBtn: '💬 Share via SMS',
            offlineBannerMsg: 'You are currently offline. Displaying cached health scheme data from local browser storage.',
            offlineSyncBtn: '🔄 Refresh & Sync',
            symptomChipDiabetes: '🩺 BP & Diabetes Care',
            symptomChipTelemedicine: '📱 Telemedicine (eSanjeevani)',
            symptomChipAsara: '💵 Post-Surgery Allowance',
            installApp: '📲 Install App',
            installAppBtn: 'Install',
            installGuideTitle: '📲 Install SmartGovAI App',
            installGuideAndroid: 'On Android / Chrome: Open the browser menu (⋮) and choose Install app / Add to Home Screen.',
            installGuideIos: 'On iPhone / Safari: Tap the Share icon and choose Add to Home Screen.',

            // Assistant & Quick Tools Bar
            aiAssistantTitle: 'Ask AI Assistant',
            aiAssistantSub: 'Instant answers to your health scheme queries',
            guidedModeTitle: 'Step-by-Step Scheme Slides',
            guidedModeSub: 'Understand schemes clearly one-by-one',
            guidedModeBadge: 'Step-by-Step Walkthrough',
            listenSlide: 'Listen (Voice Guide)',
            mapTitle: 'Nearby Hospitals & PHC Map',
            mapSub: 'Healthcare facilities across Andhra Pradesh',
            analyticsTitle: 'Scheme Analytics',
            analyticsSub: 'Category, age & eligibility insights',
            dashboardModalHeading: '📊 Health Schemes Analytics Dashboard',
            dashboardModalSub: 'Live categorization, budget limits & demographic insights',
            emergencyTitle: 'Emergency Helplines',
            emergencySub: '108 • 104 • 102 Toll-free helplines',
            guidedModeBannerTitle: 'Step-by-Step Scheme Slideshow',
            guidedModeBannerSub: 'View schemes one-by-one as clear visual slides',
            guidedModeBannerBtn: 'View Slides',
            pdfToolTitle: 'Secretariat Staff PDF Simplifier',
            pdfToolSub: 'Convert government circulars into simple citizen cards',

            // Helplines
            helpline108Title: 'Emergency Ambulance',
            helpline108Sub: 'Free 24/7 Emergency Transport',
            helpline104Title: 'Medical Advice Helpline',
            helpline104Sub: 'Health guidance & scheme info',
            helpline102Title: 'Mother & Child Express',
            helpline102Sub: 'Transport for pregnant women & infants',
            helpline181Title: "Women's Helpline",
            helpline181Sub: 'Protection & welfare support',
            helplineTeleManasTitle: 'Tele-MANAS',
            helplineTeleManasSub: '24/7 Free Mental Health Counseling',
            helplinePmjayTitle: 'PM-JAY Ayushman Bharat',
            helplinePmjaySub: 'National Health Card Support Desk',
            emergencyNote: 'All these helplines are Toll-Free and can be dialed from any mobile or landline.',

            // Emergency Strip
            emergency: '🚑 Emergency Ambulance',
            healthAdvice: '🩺 Health Advice & Schemes',
            nearbyPhc: 'Nearby PHC',

            // Search & Filters
            searchSectionTitle: '🔍 Search Schemes & Filters',
            searchSectionSub: 'Search by scheme name, medical condition, or keyword',
            searchPlaceholder: 'Search scheme name or health condition (e.g. Aarogyasri, diabetes, 108)...',
            searchBtn: 'Search',
            searchBtnTitle: 'Search or press Enter',
            searchKbdHint: '↵ Enter',
            searchFeedbackDefault: 'Type a scheme name or medical condition — results update instantly',
            searchFeedbackTyping: '⚡ Searching for "{query}"...',
            searchProcessing: '⚡ Processing search request...',
            searchFeedbackFound: '✅ Found {count} schemes for "{query}"',
            searchFeedbackNear: '💡 Closest matching schemes: {count} found',
            searchFeedbackEmpty: '⚠️ No schemes found for "{query}". Try another keyword.',
            jumpToResults: 'View Results',
            symptomFinderSummary: '🎯 Find schemes matching your medical need (19 Quick Filters)',
            symptomChipHospital: '🏥 Hospitalization & Surgery',
            symptomChipPregnancy: '🤰 Pregnancy & Maternity',
            symptomChipChildren: '👶 Child Health & Vaccines',
            symptomChipElderly: '👴 Senior Citizen Care & Pension',
            symptomChipMedicines: '💊 Free Medicines & Clinics',
            symptomChipEmergency: '🚑 Emergency Transport (108/104)',
            symptomChipKidney: '🧬 Dialysis & Kidney Care',
            symptomChipTb: '🫁 TB Treatment & Nutrition',
            symptomChipEye: '👁️ Eye Care & Free Surgery',
            symptomChipCancer: '🩺 Cancer Care & Oncology',
            symptomChipMental: '🧠 Mental Health & Counseling',
            symptomChipBlood: '🩸 Blood Disorders & Thalassemia',
            symptomChipDisability: '🦽 Disability Assistive Aids',
            symptomChipAyush: '🌿 AYUSH & Traditional Medicine',
            symptomChipDental: '🦷 Oral & Dental Health',
            symptomChipInsurance: '🛡️ Aarogyasri & ABHA Health Cards',
            filterLabel: 'Filter:',
            filterAll: 'All Schemes',
            filterAp: 'Andhra Pradesh',
            filterAP: 'Andhra Pradesh',
            filterNational: 'National',
            filterFavorites: '⭐ Favorites',
            recentSearchesTitle: 'Recent Searches:',
            clearRecentSearches: 'Clear All',
            clearRecentSearchesTitle: 'Clear recent searches history',
            removeSearchItem: 'Remove search',
            quickSearchTip: 'Click to search',
            availableSchemesTitle: '🏥 Available Government Health Schemes',
            voiceBtnAria: 'Search by voice',
            voiceBtnTitle: 'Search by voice',
            clearSearchAria: 'Clear search',
            voiceStatusDefault: 'Search schemes or tap microphone',
            voiceListening: 'Listening... please speak',
            voiceNotSupported: 'Voice search is not supported on this browser.',
            voiceStartError: 'Could not start microphone. Please try again.',
            voiceErrNotAllowed: 'Microphone permission was denied. Please allow microphone access in browser settings.',
            voiceErrNoSpeech: 'No speech was detected. Please try speaking again.',
            voiceErrAudioCapture: 'No microphone found or audio capture failed.',
            voiceErrNetwork: 'Network error during voice recognition.',
            voiceErrAborted: 'Voice input was cancelled.',
            voiceErrGeneric: 'Microphone error: {error}',
            voiceCommandTitle: 'Voice Commands:',
            voiceStopListening: 'Stop voice recording',
            voiceSearchCleared: 'Search cleared',
            voiceOpeningScheme: 'Opening scheme details...',
            voiceSchemesFound: '{count} schemes found',
            voiceNearMatchesFound: 'Found {count} near or related schemes for "{query}"',
            voiceDidYouMean: 'Did you mean: {scheme}?',
            nearMatchesBanner: '💡 No exact match for "{query}". Showing <strong>closest matching government schemes</strong>:',
            nearMatchBadge: 'Near Match',
            showAllSchemesBtn: 'Show All Schemes',
            tryOtherVoiceKeywords: 'Tip: Try speaking keywords like "Aarogyasri", "Eye care", "Dialysis", "108".',

            // Entry Banners
            symptomTitle: 'What is my health concern?',
            symptomSubtitle: 'Find government schemes matching your health condition',
            symptomStartBtn: 'Get Started →',
            chatTitle: 'Ask About Schemes',
            chatSubtitle: 'Ask questions in English, Telugu, or Hindi for instant AI guidance',
            chatBtn: 'AI Help',

            // Lists & Favorites
            favoritesTitle: '⭐ Favorite Schemes',
            recentlyViewedTitle: '🕒 Recently Viewed Schemes',
            emptyResultsTitle: 'No Schemes Found',
            emptyResultsMsg: 'Try searching with different keywords.',
            levelAp: 'Andhra Pradesh',
            levelNational: 'National',
            favoriteBtnTitle: 'Toggle favorite',

            // Scheme Detail Panel
            loadingDetails: 'Loading scheme details...',
            errorLoading: 'Failed to load details.',
            eligibilityTitle: '👤 Eligibility',
            benefitsTitle: '🎁 Benefits',
            documentsTitle: '📄 Required Documents',
            stepsTitle: '📝 How to Apply',
            aboutSchemeTitle: 'About This Scheme',
            sourceLabel: 'Source:',
            officialSource: 'Official Source',
            uploadedSource: 'Uploaded Document',
            audioTitle: '🎙️ Audio Guide',
            speakPageBtn: '🔊 Listen in English',
            speakSlowBtn: '🔊 Read Aloud',
            audioNotAvailable: 'Audio not available',
            startGuidedModeBtn: '👉 Guided Step-by-Step',
            shareResultBtn: '📤 Share Result',
            downloadPdfBtn: '📥 Download PDF',
            printSchemeBtn: '🖨️ Print Scheme Details',
            printChecklistBtn: '🖨️ Print Checklist',
            qrCardBtn: '📄 QR Flyer',
            reportIssueBtn: '⚠️ Report Issue',
            feedbackGood: '👍 Helpful',
            feedbackImprove: '👎 Needs Improvement',
            feedbackSaving: 'Saving...',
            feedbackSuccess: '✅ Thank you! Your feedback has been recorded.',
            feedbackError: '❌ Could not submit feedback. Please try again.',
            pleaseEnterFeedback: 'Please enter your feedback or description.',
            feedbackTooShort: 'Description is too short. Please provide a little more detail.',
            networkError: 'Network error: {error}',
            selectSchemeError: 'Please select a scheme.',
            selectPdfError: 'Please select a PDF file.',
            pdfRequiresInternet: 'PDF analysis requires Internet (All schemes work offline)',
            pdfOfflineAlert: '🌐 Internet connection required: The Document Simplifier / PDF feature requires an active internet connection to analyze files with AI. All scheme browsing, audio guides, and eligibility quizzes remain fully functional offline.',
            trustVerified: 'Verifying Authority:',
            trustLastUpdated: 'Last Updated:',
            trustOfficialSite: '🌐 Official Website',
            trustConfirmation: 'Eligibility Confirmation:',
            privacyWarning: '🔒 Privacy Notice: Do not upload Aadhaar card numbers or private medical prescriptions here.',

            // Eligibility Checker
            quizTitle: '🎯 Eligibility Check',
            quizSubtitle: 'Answer simple questions to check eligibility:',
            btnYes: 'Yes',
            btnNo: 'No',
            quizScore: 'Estimated Eligibility:',
            quizHigh: 'You are highly likely to be eligible for this scheme.',
            quizMedium: 'You may be eligible subject to specific conditions.',
            quizLow: 'Eligibility criteria may not be fully met.',
            quizDisclaimer: 'Please verify final eligibility at an official hospital, PHC, ASHA/ANM or Village Secretariat.',

            // Document Checklist
            docChecklistTitle: '📋 Document Checklist',
            docChecklistSubtitle: 'Verify before visiting the government office:',
            docOptional: '(Optional)',
            docMandatory: '(Mandatory)',
            docProgress: '{count} of {total} documents ready',

            // Rich Scheme Details
            keyParametersTitle: '⚡ Key Scheme Parameters & Highlights',
            coverageTypeLabel: 'Coverage Type',
            benefitAmountLabel: 'Financial Benefit Limit',
            targetBeneficiaryLabel: 'Target Beneficiaries',
            facilityTypeLabel: 'Healthcare Facilities',
            applicationModeLabel: 'Application & Access Mode',
            processingTimeLabel: 'Processing Time',
            validityPeriodLabel: 'Validity Period',
            keyTreatmentsTitle: '🩺 Key Treatments & Services Covered',
            helplineNumbersTitle: '📞 Official Toll-Free Helplines',
            exclusionsTitle: '🚫 Coverage Exclusions & Boundaries',
            directDial: 'Call Now',

            // Guided Mode (Slide by Slide)
            guidedStep: 'Step {step} of 6',
            guidedTitle1: 'ℹ️ About This Scheme',
            guidedTitle2: '👤 Who is Eligible?',
            guidedTitle3: '🎁 What Benefits are Provided?',
            guidedTitle4: '📄 What Documents to Carry?',
            guidedTitle5: '📝 How to Apply?',
            guidedTitle6: '📍 Where to Get Help?',
            guidedPrev: 'Previous',
            guidedNext: 'Next',
            guidedFinish: 'Done',
            guidedClose: 'Close',
            localHelp: 'Local Assistance:',
            nearbyCentres: 'Nearby Healthcare Facilities:',

            // Symptom Finder
            symptomNavBack: '← Back',
            symptomNavCategories: '← Categories',
            symptomNavAll: 'All Schemes ✕',
            symptomHeaderTitle: 'What is your health concern?',
            symptomHeaderSubtitle: 'What type of assistance do you need?',
            symptomResultsTitle: 'Matching Health Schemes ({count})',
            catHospital: 'Hospital / Emergency Care',
            catPregnancy: 'Pregnancy & Maternity',
            catChild: 'Child & Infant Health',
            catMedicines: 'Medicines & Diagnostics',
            catEyeHearing: 'Eye & Hearing Care',
            catNutrition: 'Nutrition & Anemia',
            catChronic: 'Chronic Diseases',
            catTelehealth: 'Telemedicine & Digital Health',

            // Facilities GIS Map
            mapHeader: '📍 Nearby Healthcare Facilities',
            mapOverlayTitle: 'Andhra Pradesh Healthcare Centres & PHC Map',
            mapExpand: 'Expand Map ⤢',
            mapCollapse: 'Collapse ✕',
            mapLocationBtn: '📍 My Location',
            mapViewAllBtn: '🗺️ View All AP',
            mapRadiusLabel: 'Radius: {km} km',
            mapTypeAll: 'All Facilities',
            mapTypePhc: 'PHC',
            mapTypeChc: 'CHC',
            mapTypeHospital: 'Hospital',
            mapTypeMapOnly: 'Map Only',
            mapTypeDistrict: 'District Hospital',
            mapTypeArea: 'Area Hospital',
            mapDist: 'Distance:',
            mapType: 'Type:',
            mapDistrict: 'District:',
            mapMandal: 'Mandal:',
            mapVillage: 'Village:',
            mapContact: 'Contact:',
            mapKm: 'km',
            mapSelectDistrict: '-- Select District --',
            mapSelectMandal: '-- Select Mandal --',
            mapSelectVillage: '-- Select Village --',
            mapLocationFinding: '⏳ Locating...',
            mapYourLocationPopup: 'Your Location',
            mapErrDenied: '❌ Location permission denied',
            mapErrUnavailable: '❌ Location unavailable',
            mapErrTimeout: '❌ Location request timed out',
            mapErrNotFound: '❌ Location not found',
            mapFoundCount: 'Found: {count}',

            // AI Chat
            chatModalTitle: 'SmartGovAI Health Advisor',
            chatModalSubtitle: 'Ask questions about health schemes',
            chatModalSub: 'AP & National Healthcare Schemes Virtual Advisor',
            chatStatusOnline: 'AI Online',
            downloadChatBtn: 'Download Chat',
            clearChatBtn: 'New Chat',
            clearChatTitle: 'Clear conversation history',
            chatModelLabel: 'AI Mode:',
            modeFast: 'Fast (Flash Lite)',
            modeGeneral: 'General (3.5 Flash)',
            modeComplex: 'Detailed (Pro Preview)',
            chatQuickPromptLabel: 'Suggestions:',
            chatInputPlaceholder: 'Ask any question (e.g., How to apply for Aarogyasri card?)...',
            chatPlaceholder: 'Type your question in English, Telugu, or Hindi...',
            chatSendBtn: 'Send',
            chatCloseAria: 'Close chat',
            chatUserRole: 'You',
            chatBotRole: 'SmartGovAI Advisor',
            chatWelcome: 'Hello! I am SmartGovAI, your official Healthcare & Welfare Schemes Advisor. You can ask any question regarding AP and National healthcare schemes (Dr. NTR Vaidya Seva / Aarogyasri, PM-JAY, maternal assistance, free medicines).',
            chatDisclaimer: '⚠️ AI responses are for guidance only. Please verify with your local Village/Ward Secretariat or hospital Aarogya Mithra desk for formal confirmation.',
            chatCopyBtn: '📋 Copy',
            chatCopied: '✅ Copied',
            chatSpeakBtn: '🔊 Listen',
            chatSpeakingBtn: '⏹️ Stop',
            chatViewScheme: '🏥 View Scheme',
            chatSugg1: 'How to get free hospital treatment?',
            chatSugg2: 'What schemes are available for pregnant women?',
            chatSugg3: 'What is the eligibility for Aarogyasri?',
            chatSugg4: 'How to call the 108 emergency ambulance?',
            chatThinking: 'Preparing response...',
            chatError: 'Sorry, an error occurred while fetching the response. Please try again.',
            chatCleared: 'Conversation cleared. Ask a new question.',

            // Secretariat / Staff Tools
            staffToolsSummary: 'Secretariat / Health Staff Tools',
            selectSchemeFromList: 'Select Scheme From List',
            selectDropdownPlaceholder: '-- Select Scheme --',
            showDetailsBtn: 'Show Details',
            pdfDocumentLabel: 'PDF / Image Document',
            pdfSimplifyTitle: '📄 Simplify Policy Document',
            pdfConsent: 'I confirm this document contains no personal data / PII and consent to processing',
            pdfSimplifyBtn: 'Simplify Document',
            offlineModeNotice: '📡 Offline Mode - Showing cached data',
            staffReportTitle: 'Report Scheme Discrepancy',
            staffVillage: 'Village / Mandal',
            staffDetails: 'Details',
            staffSubmit: 'Submit Report',

            // Modals
            feedbackTitle: 'Was this information helpful?',
            feedbackRating: 'Rating:',
            feedbackComment: 'Comments:',
            feedbackSubmit: 'Submit Feedback',
            feedbackCancel: 'Cancel',
            shareSuccess: '✅ Result copied to clipboard!',
            qrCardTitle: 'Scheme Flyer (QR Card)',
            qrPrintBtn: '🖨️ Print Flyer',
            qrCloseBtn: 'Close'
        },

        te: {
            // App Shell & Header
            appTitle: 'SmartGovAI',
            documentTitle: 'SmartGovAI ఆరోగ్య పోర్టల్ | ఆంధ్రప్రదేశ్ ఆరోగ్య సహాయం',
            // Compare
            compareSchemes: 'పోల్చి చూడండి',
            compareSub: 'పక్కపక్కనే పథకాల పోలిక',
            compareModalTitle: 'పథకాల పోలిక',
            compareSelect1: 'మొదటి పథకం',
            compareSelect2: 'రెండవ పథకం',
            compareEmptyPrompt: 'దయచేసి పై జాబితా నుండి రెండు పథకాలను ఎంచుకోండి.',

            appSubtitle: 'మీకు వర్తించే ఉచిత వైద్యం, మందులు మరియు ప్రభుత్వ పథకాలను సులభంగా తెలుసుకోండి.',
            heroBadge: 'పౌర సమాచార వేదిక • ప్రజా ఆరోగ్యం',
            heroSub: 'గ్రామీణ, వయోవృద్ధుల సులభ మార్గదర్శి',
            floatingAssistantLabel: 'AI సహాయకుడు',
            appEyebrow: 'ఆంధ్రప్రదేశ్ ఆరోగ్య సహాయం',
            appSubhead: 'జాతీయ మరియు రాష్ట్ర ఆరోగ్య పథకాలు',
            langLabel: 'భాష:',
            langToggleEn: 'English',
            langToggleTe: 'తెలుగు',
            langToggleHi: 'हिन्दी',
            langToggleEnTitle: 'Switch to English',
            langToggleTeTitle: 'తెలుగులోకి మార్చండి',
            langToggleHiTitle: 'हिन्दी में बदलें',
            fontSizeLabel: 'పరిమాణం:',
            fontSizeSmall: 'చిన్న అక్షరాలు (A-)',
            fontSizeNormal: 'సాధారణ అక్షరాలు (A)',
            fontSizeLarge: 'పెద్ద అక్షరాలు (A+)',
            fontSizeExtraLarge: 'చాలా పెద్ద అక్షరాలు (A++)',
            fontSizeAria: 'అక్షరాల పరిమాణం మార్చండి',
            reportModalTitle: 'సమస్య నివేదిక / అభిప్రాయం',
            feedbackCategoryLabel: 'వర్గం / రకం:',
            feedbackOptionWrongInfo: 'తప్పుడు సమాచారం',
            feedbackOptionAudio: 'ఆడియో సమస్య',
            feedbackOptionMissing: 'పథకం దొరకలేదు',
            feedbackOptionSuggestion: 'సలహా',
            feedbackDescLabel: 'వివరణ:',
            feedbackPlaceholder: 'సమస్యను క్లుప్తంగా వివరించండి...',
            feedbackSubmitBtn: 'సమర్పించండి',
            feedbackSubmitting: 'పంపుతున్నాం...',
            feedbackSelectPdfPrompt: '⚠️ దయచేసి ముందుగా PDF లేదా ఇమేజ్ ఫైల్‌ను ఎంచుకోండి.',
            feedbackConsentPrompt: '⚠️ దయచేసి పత్రం అప్‌లోడ్ చేయడానికి ముందు గోప్యతా అంగీకారం చెక్‌బాక్స్‌ను టిక్ చేయండి.',
            fileTooLargeError: 'ఫైల్ పరిమాణం 20MB కంటే ఎక్కువగా ఉంది. దయచేసి 20MB లోపు ఉన్న PDF లేదా ఇమేజ్ ఫైల్‌ను ఎంచుకోండి.',
            pdfOcrSupport: 'స్కాన్ చేసిన ఇమేజ్ పత్రాలు (OCR) & PDF లకు మద్దతు కలదు (గరిష్టం: 20 MB)',
            pdfProcTitle: 'పత్రాన్ని అర్థం చేసుకుంటున్నాము...',
            pdfProcDesc: 'SmartGov AI మీ కోసం సమాచారాన్ని సరళీకరిస్తుంది.',
            pdfProcRead: 'మీ పత్రం చదువుతున్నాం...',
            pdfProcExtract: 'ముఖ్యమైన వివరాలు వెతుకుతున్నాం...',
            pdfProcTranslate: 'తెలుగులోకి మారుస్తున్నాం...',
            pdfProcAudio: 'సమాధానం సిద్ధం చేస్తున్నాం...',
            mapSearchPlaceholder: '🔍 వెతకండి...',
            themeToggle: 'థీమ్ మార్చండి',
            contrastBtn: 'కాంట్రాస్ట్',
            themeLight: 'లైట్',
            themeDark: 'డార్క్',
            themeContrast: 'కాంట్రాస్ట్',
            shareWhatsAppBtn: '📱 WhatsApp షేర్',
            shareSmsBtn: '💬 SMS షేర్',
            offlineBannerMsg: 'మీరు ప్రస్తుతం ఆఫ్‌లైన్‌లో ఉన్నారు. స్థానికంగా భద్రపరిచిన పథకాల సమాచారాన్ని చూపిస్తున్నాం.',
            offlineSyncBtn: '🔄 రీఫ్రెష్ & సింక్',
            symptomChipDiabetes: '🩺 బీపీ / షుగర్ మందులు',
            symptomChipTelemedicine: '📱 ఫోన్ ద్వారా డాక్టర్ (ఈ-సంజీవని)',
            symptomChipAsara: '💵 ఆపరేషన్ తర్వాత ఆసరా భృతి',
            installApp: '📲 ఇన్‌స్టాల్',
            installAppBtn: 'ఇన్‌స్టాల్',
            installGuideTitle: '📲 యాప్‌ను ఇన్‌స్టాల్ చేయండి',
            installGuideAndroid: 'Android / Chrome లో: బ్రౌజర్ మెనూ (⋮) నుండి Install app / Add to Home Screen ఎంచుకోండి.',
            installGuideIos: 'iPhone / Safari లో: Share ఐకాన్ నొక్కి Add to Home Screen ఎంచుకోండి.',

            // Assistant & Quick Tools Bar
            aiAssistantTitle: 'AI సహాయకుడిని అడగండి',
            aiAssistantSub: 'పథకాలపై మీ ప్రశ్నలకు తక్షణ సమాధానాలు',
            guidedModeTitle: 'పథకాల స్లైడ్లు (దశలవారీగా)',
            guidedModeSub: 'ఒక్కొక్కటిగా సులభంగా అర్థం చేసుకోండి',
            guidedModeBadge: 'దశల వారీ వివరణ',
            listenSlide: 'వినండి (వాయిస్ గైడ్)',
            mapTitle: 'సమీప ఆసుపత్రులు & PHC మ్యాప్',
            mapSub: 'AP వ్యాప్తంగా ఆరోగ్య కేంద్రాలు',
            analyticsTitle: 'పథకాల విశ్లేషణ',
            analyticsSub: 'వర్గాలు, వయస్సు & అర్హతల చార్ట్‌లు',
            dashboardModalHeading: '📊 ఆరోగ్య పథకాల విశ్లేషణ డాష్‌బోర్డ్',
            dashboardModalSub: 'లైవ్ వర్గీకరణ, బడ్జెట్ పరిమితులు & జనాభా విశ్లేషణ',
            emergencyTitle: 'అత్యవసర హెల్ప్‌లైన్లు',
            emergencySub: '108 • 104 • 102 ఉచిత నంబర్లు',
            guidedModeBannerTitle: 'పథకాల స్లైడ్ ప్రెజెంటేషన్',
            guidedModeBannerSub: 'ఒక్కొక్కటిగా సులభమైన కార్డుల రూపంలో చూడండి',
            guidedModeBannerBtn: 'స్లైడ్లు చూడండి',
            pdfToolTitle: 'సచివాలయ సిబ్బంది PDF టూల్',
            pdfToolSub: 'ప్రభుత్వ ఉత్తర్వులు సులభమైన కార్డులుగా మార్చండి',

            // Helplines
            helpline108Title: 'అత్యవసర అంబులెన్స్',
            helpline108Sub: 'ఉచిత 24/7 అత్యవసర సర్వీస్',
            helpline104Title: 'వైద్య సమాచార కేంద్రం',
            helpline104Sub: 'ఆరోగ్య సలహాలు, పథకాల వివరాలు',
            helpline102Title: 'తల్లీ-బిడ్డ ఎక్స్‌ప్రెస్',
            helpline102Sub: 'గర్భిణులు & బాలింతల వాహనం',
            helpline181Title: 'మహిళా హెల్ప్‌లైన్',
            helpline181Sub: 'మహిళల రక్షణ & సహాయం',
            helplineTeleManasTitle: 'టెలి-మానస్ (Tele-MANAS)',
            helplineTeleManasSub: '24/7 ఉచిత మానసిక ఆరోగ్య సలహా',
            helplinePmjayTitle: 'PM-JAY ఆయుష్మాన్ భారత్',
            helplinePmjaySub: 'జాతీయ ఆరోగ్య కార్డు సహాయ కేంద్రం',
            emergencyNote: 'ఈ నంబర్లన్నీ ఉచితం. ఏదైనా ఫోన్ నుండి డయల్ చేయవచ్చు.',

            // Emergency Strip
            emergency: '🚑 అత్యవసర అంబులెన్స్',
            healthAdvice: '🩺 ఆరోగ్య సలహా & పథకాలు',
            nearbyPhc: 'దగ్గర సేవ',

            // Search & Filters
            searchSectionTitle: '🔍 పథకాల శోధన & ఫిల్టర్లు',
            searchSectionSub: 'పథకం పేరు, వ్యాధి లేదా కీవర్డ్ ద్వారా వెతకండి',
            searchPlaceholder: 'పథకం పేరు లేదా సమస్య రాయండి (ఉదా: ఆరోగ్యశ్రీ, షుగర్, 108)...',
            searchBtn: 'వెతకండి',
            searchBtnTitle: 'వెతకండి లేదా Enter నొక్కండి',
            searchKbdHint: '↵ Enter',
            searchFeedbackDefault: 'పథకం పేరు లేదా సమస్య టైప్ చేయండి — ఫలితాలు తక్షణమే కనిపిస్తాయి',
            searchFeedbackTyping: '⚡ శోధిస్తున్నాం: "{query}"...',
            searchProcessing: '⚡ శోధన ప్రాసెస్ చేస్తున్నాం...',
            searchFeedbackFound: '✅ "{query}" కోసం {count} పథకాలు దొరికాయి',
            searchFeedbackNear: '💡 సరిపోలిన సంబంధిత పథకాలు: {count} దొరికాయి',
            searchFeedbackEmpty: '⚠️ "{query}" కోసం పథకాలు దొరకలేదు. వేరే పదం ప్రయత్నించండి.',
            jumpToResults: 'ఫలితాలు చూడండి',
            symptomFinderSummary: '🎯 మీ వైద్య అవసరం / సమస్య ఆధారంగా పథకం కనుగొనండి (19 ఫిల్టర్లు)',
            symptomChipHospital: '🏥 ఆసుపత్రి & శస్త్రచికిత్స',
            symptomChipPregnancy: '🤰 గర్భం & ప్రసవ సంరక్షణ',
            symptomChipChildren: '👶 పిల్లల ఆరోగ్యం & టీకాలు',
            symptomChipElderly: '👴 వృద్ధాప్య చికిత్స & పింఛను',
            symptomChipMedicines: '💊 ఉచిత మందులు & క్లినిక్',
            symptomChipEmergency: '🚑 అత్యవసర రవాణా (108/104)',
            symptomChipKidney: '🧬 డయాలసిస్ & కిడ్నీ సంరక్షణ',
            symptomChipTb: '🫁 క్షయ (టీబీ) చికిత్స & పోషణ',
            symptomChipEye: '👁️ కంటి పరీక్ష & ఉచిత ఆపరేషన్లు',
            symptomChipCancer: '🩺 క్యాన్సర్ చికిత్స & మద్దతు',
            symptomChipMental: '🧠 మానసిక ఆరోగ్యం & కౌన్సెలింగ్',
            symptomChipBlood: '🩸 రక్త వ్యాధులు & థలస్సేమియా',
            symptomChipDisability: '🦽 దివ్యాంగుల సహాయ పరికరాలు',
            symptomChipAyush: '🌿 ఆయుష్ & సాంప్రదాయ వైద్యం',
            symptomChipDental: '🦷 దంత & నోటి సంరక్షణ',
            symptomChipInsurance: '🛡️ ఆరోగ్యశ్రీ & ABHA హెల్త్ కార్డులు',
            filterLabel: 'ఫిల్టర్లు:',
            filterAll: 'అన్ని పథకాలు',
            filterAp: 'ఆంధ్రప్రదేశ్',
            filterAP: 'ఆంధ్రప్రదేశ్',
            filterNational: 'జాతీయ',
            filterFavorites: '⭐ నాకు నచ్చినవి',
            recentSearchesTitle: 'ఇటీవలి శోధనలు:',
            clearRecentSearches: 'అన్నీ తుడిచివేయి',
            clearRecentSearchesTitle: 'శోధన చరిత్రను తొలగించండి',
            removeSearchItem: 'ఈ శోధనను తీసివేయి',
            quickSearchTip: 'శోధించడానికి నొక్కండి',
            availableSchemesTitle: '🏥 అందుబాటులో ఉన్న ప్రభుత్వ ఆరోగ్య పథకాలు',
            voiceBtnAria: 'వాయిస్ ద్వారా వెతకండి',
            voiceBtnTitle: 'వాయిస్ ద్వారా వెతకండి',
            clearSearchAria: 'శోధన తొలగించండి',
            voiceStatusDefault: 'పథకం వెతకండి లేదా మైక్ నొక్కండి',
            voiceListening: 'వింటున్నాం... మాట్లాడండి',
            voiceNotSupported: 'ఈ బ్రౌజర్ వాయిస్ సెర్చ్‌కు మద్దతు ఇవ్వదు.',
            voiceStartError: 'మైక్ ప్రారంభం కాలేదు. మళ్లీ ప్రయత్నించండి.',
            voiceErrNotAllowed: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్ సెట్టింగ్స్‌లో మైక్ అనుమతించండి.',
            voiceErrNoSpeech: 'మాట వినిపించలేదు. దయచేసి మళ్లీ మాట్లాడండి.',
            voiceErrAudioCapture: 'మైక్రోఫోన్ కనుగొనబడలేదు లేదా ఆడియో రికార్డింగ్ విఫలమైంది.',
            voiceErrNetwork: 'వాయిస్ గుర్తింపులో నెట్‌వర్క్ సమస్య ఏర్పడింది.',
            voiceErrAborted: 'వాయిస్ ఇన్‌పుట్ రద్దు చేయబడింది.',
            voiceErrGeneric: 'మైక్ లోపం: {error}',
            voiceCommandTitle: 'వాయిస్ ఆదేశాలు:',
            voiceStopListening: 'వాయిస్ రికార్డింగ్ ఆపండి',
            voiceSearchCleared: 'శోధన క్లియర్ చేయబడింది',
            voiceOpeningScheme: 'పథకం వివరాలు తెరుస్తున్నాం...',
            voiceSchemesFound: '{count} పథకాలు లభించాయి',
            voiceNearMatchesFound: '"{query}" కోసం {count} సమీప లేదా సంబంధిత పథకాలు లభించాయి',
            voiceDidYouMean: 'మీరు ఉద్దేశించినది: {scheme}?',
            nearMatchesBanner: '💡 "{query}" కోసం ఖచ్చితమైన సరిపోలిక లేకపోయినా, <strong>సమీప లేదా సంబంధిత పథకాలు</strong> ఇవి:',
            nearMatchBadge: 'సమీప సరిపోలిక',
            showAllSchemesBtn: 'అన్ని పథకాలు చూపించు',
            tryOtherVoiceKeywords: 'సూచన: "ఆరోగ్యశ్రీ", "కంటి వెలుగు", "డయాలసిస్", "108" వంటి పదాలతో మాట్లాడండి.',

            // Entry Banners
            symptomTitle: 'నా సమస్య ఏమిటి?',
            symptomSubtitle: 'మీ సమస్యకు సరిపోయే పథకాలను కనుగొనండి',
            symptomStartBtn: 'ప్రారంభించండి →',
            chatTitle: 'పథకాల గురించి అడగండి',
            chatSubtitle: 'తెలుగులో ప్రశ్నలు అడగండి, AI సహాయం పొందండి',
            chatBtn: 'AI సహాయం',

            // Lists & Favorites
            favoritesTitle: '⭐ ఇష్టమైన పథకాలు',
            recentlyViewedTitle: '🕒 ఇటీవల చూసిన పథకాలు',
            emptyResultsTitle: 'ఫలితాలు లేవు',
            emptyResultsMsg: 'మరో పదంతో వెతకండి.',
            levelAp: 'ఆంధ్రప్రదేశ్',
            levelNational: 'జాతీయ',
            favoriteBtnTitle: 'ఇష్టమైనదిగా గుర్తించండి',

            // Scheme Detail Panel
            loadingDetails: 'వివరాలు తెస్తున్నాం...',
            errorLoading: 'సమాచారం లోడ్ కాలేదు.',
            eligibilityTitle: '👤 అర్హత',
            benefitsTitle: '🎁 ప్రయోజనాలు',
            documentsTitle: '📄 కావలసిన పత్రాలు',
            stepsTitle: '📝 దరఖాస్తు విధానం',
            aboutSchemeTitle: 'ఈ పథకం గురించి',
            sourceLabel: 'మూలం:',
            officialSource: 'అధికారిక మూలం',
            uploadedSource: 'అప్‌లోడ్ చేసిన పత్రం',
            audioTitle: '🎙️ తెలుగు ఆడియో',
            speakPageBtn: '🔊 ఈ పేజీ చదవండి',
            speakSlowBtn: '🔊 మెల్లగా చదవండి',
            audioNotAvailable: 'ఆడియో అందుబాటులో లేదు',
            startGuidedModeBtn: '👉 సులభంగా ఒక్కొక్కటిగా చూడండి',
            shareResultBtn: '📤 ఫలితాన్ని షేర్ చేయండి',
            downloadPdfBtn: '📥 PDF డౌన్‌లోడ్',
            printSchemeBtn: '🖨️ పథకం ముద్రణ',
            printChecklistBtn: '🖨️ ముద్రణ',
            qrCardBtn: '📄 QR కార్డు',
            reportIssueBtn: '⚠️ సమస్య తెలపండి',
            feedbackGood: '👍 ఉపయోగపడింది',
            feedbackImprove: '👎 మెరుగుపర్చండి',
            feedbackSaving: 'సేవ్ చేస్తున్నాం...',
            feedbackSuccess: '✅ ధన్యవాదాలు! మీ అభిప్రాయం నమోదు చేయబడింది.',
            feedbackError: '❌ అభిప్రాయం పంపలేకపోయాము. దయచేసి మళ్లీ ప్రయత్నించండి.',
            pleaseEnterFeedback: 'దయచేసి మీ అభిప్రాయాన్ని నమోదు చేయండి.',
            feedbackTooShort: 'మీ అభిప్రాయం మరీ చిన్నదిగా ఉంది. దయచేసి మరికొన్ని వివరాలు ఇవ్వండి.',
            networkError: 'నెట్‌వర్క్ లోపం: {error}',
            selectSchemeError: 'దయచేసి పథకం ఎంచుకోండి.',
            selectPdfError: 'దయచేసి PDF ఫైల్ ఎంచుకోండి.',
            pdfRequiresInternet: 'PDF విశ్లేషణకు ఇంటర్నెట్ అవసరం (మిగతా పథకాలు ఆఫ్‌లైన్‌లో పనిచేస్తాయి)',
            pdfOfflineAlert: '🌐 ఇంటర్నెట్ కనెక్షన్ అవసరం: కొత్త PDF పత్రాలను AI ద్వారా విశ్లేషించడానికి ఇంటర్నెట్ కనెక్షన్ అవసరం. మిగతా అన్ని పథకాల వివరాలు, ఆడియో మరియు అర్హత పరీక్షలు ఆఫ్‌లైన్‌లో పూర్తిగా పనిచేస్తాయి.',
            trustVerified: 'ధృవీకరించిన అధికారి:',
            trustLastUpdated: 'చివరిగా నవీకరించబడింది:',
            trustOfficialSite: '🌐 అధికారిక వెబ్‌సైట్',
            trustConfirmation: 'అర్హత ధృవీకరణ:',
            privacyWarning: '🔒 గోప్యతా నోటీసు: ఆధార్ కార్డు నంబర్లు లేదా వ్యక్తిగత వైద్య పత్రాలను ఇక్కడ అప్‌లోడ్ చేయవద్దు.',

            // Eligibility Checker
            quizTitle: '🎯 అర్హత పరీక్ష',
            quizSubtitle: 'సులభమైన ప్రశ్నలకు సమాధానం ఇవ్వండి:',
            btnYes: 'అవును',
            btnNo: 'కాదు',
            quizScore: 'మీ అర్హత అవకాశం:',
            quizHigh: 'మీరు ఈ పథకానికి అర్హత పొందే అవకాశం చాలా ఉంది.',
            quizMedium: 'మీరు కొన్ని నిబంధనలతో అర్హత పొందవచ్చు.',
            quizLow: 'ఈ పథకానికి అర్హత తక్కువగా ఉండవచ్చు.',
            quizDisclaimer: 'అధికారిక ఆసుపత్రి, PHC, ASHA/ANM లేదా గ్రామ సచివాలయం వద్ద చివరి అర్హతను తప్పక ధృవీకరించండి.',

            // Document Checklist
            docChecklistTitle: '📋 డాక్యుమెంట్ చెక్‌లిస్ట్',
            docChecklistSubtitle: 'కార్యాలయానికి వెళ్లేముందు సరిచూసుకోండి:',
            docOptional: '(ఐచ్ఛికం)',
            docMandatory: '(తప్పనిసరి)',
            docProgress: '{count} / {total} పత్రాలు సిద్ధంగా ఉన్నాయి',

            // Rich Scheme Details
            keyParametersTitle: '⚡ పథకం కీలక ప్రమాణాలు & ముఖ్యాంశాలు',
            coverageTypeLabel: 'కవరేజ్ రకం',
            benefitAmountLabel: 'ఆర్థిక ప్రయోజనం / పరిమితి',
            targetBeneficiaryLabel: 'లబ్ధిదారులు',
            facilityTypeLabel: 'ఆసుపత్రులు / కేంద్రాలు',
            applicationModeLabel: 'దరఖాస్తు & యాక్సెస్ విధానం',
            processingTimeLabel: 'ప్రాసెసింగ్ వ్యవధి',
            validityPeriodLabel: 'చెల్లుబాటు కాలం',
            keyTreatmentsTitle: '🩺 కవర్ చేయబడే ప్రధాన చికిత్సలు & సేవలు',
            helplineNumbersTitle: '📞 అధికారిక హెల్ప్‌లైన్ నంబర్లు',
            exclusionsTitle: '🚫 మినహాయింపులు (వర్తించనివి)',
            directDial: 'డయల్ చేయండి',

            // Guided Mode (Slide by Slide)
            guidedStep: 'దశ {step} / 6',
            guidedTitle1: 'ℹ️ ఈ పథకం గురించి',
            guidedTitle2: '👤 ఎవరు పొందవచ్చు?',
            guidedTitle3: '🎁 ఏమి లభిస్తుంది?',
            guidedTitle4: '📄 ఏమి తీసుకెళ్లాలి?',
            guidedTitle5: '📝 ఎలా దరఖాస్తు చేయాలి?',
            guidedTitle6: '📍 ఎక్కడ సహాయం పొందాలి?',
            guidedPrev: 'వెనుకకు',
            guidedNext: 'తర్వాత',
            guidedFinish: 'ముగించు',
            guidedClose: 'మూసివేయి',
            localHelp: 'స్థానిక సహాయం:',
            nearbyCentres: 'దగ్గరలోని ఆరోగ్య కేంద్రాలు:',

            // Symptom Finder
            symptomNavBack: '← వెనుకకు',
            symptomNavCategories: '← సమస్యలు',
            symptomNavAll: 'అన్ని పథకాలు ✕',
            symptomHeaderTitle: 'నా సమస్య ఏమిటి?',
            symptomHeaderSubtitle: 'మీకు ఏ రకమైన సహాయం కావాలి?',
            symptomResultsTitle: 'సరిపోయే పథకాలు ({count})',
            catHospital: 'ఆసుపత్రి / అత్యవసర చికిత్స',
            catPregnancy: 'గర్భం / ప్రసవం',
            catChild: 'పిల్లల ఆరోగ్యం',
            catMedicines: 'మందులు / పరీక్షలు',
            catEyeHearing: 'కన్ను మరియు వినికిడి',
            catNutrition: 'పోషణ / రక్తం',
            catChronic: 'దీర్ఘకాలిక వ్యాధులు',
            catTelehealth: 'ఫోన్ ద్వారా వైద్య సేవలు',

            // Facilities GIS Map
            mapHeader: '📍 దగ్గరలోని ఆరోగ్య కేంద్రాలు',
            mapOverlayTitle: 'ఆంధ్రప్రదేశ్ ఆరోగ్య కేంద్రాలు & PHC మ్యాప్',
            mapExpand: 'విస్తరించు ⤢',
            mapCollapse: 'కుదించు ✕',
            mapLocationBtn: '📍 నా స్థానం',
            mapViewAllBtn: '🗺️ మొత్తం AP',
            mapRadiusLabel: 'దూరం: {km} కి.మీ',
            mapTypeAll: 'అన్నీ',
            mapTypePhc: 'PHC',
            mapTypeChc: 'CHC',
            mapTypeHospital: 'ఆసుపత్రి',
            mapTypeMapOnly: 'కేవలం మ్యాప్',
            mapTypeDistrict: 'డిస్ట్రిక్ట్ ఆసుపత్రి',
            mapTypeArea: 'ఏరియా ఆసుపత్రి',
            mapDist: 'దూరం:',
            mapType: 'రకం:',
            mapDistrict: 'జిల్లా:',
            mapMandal: 'మండలం:',
            mapVillage: 'గ్రామం:',
            mapContact: 'సంప్రదించండి:',
            mapKm: 'కి.మీ',
            mapSelectDistrict: '-- జిల్లాను ఎంచుకోండి --',
            mapSelectMandal: '-- మండలాన్ని ఎంచుకోండి --',
            mapSelectVillage: '-- గ్రామాన్ని ఎంచుకోండి --',
            mapLocationFinding: '⏳ వెతుకుతోంది...',
            mapYourLocationPopup: 'మీ స్థానం',
            mapErrDenied: '❌ అనుమతి నిరాకరించబడింది',
            mapErrUnavailable: '❌ స్థానం అందుబాటులో లేదు',
            mapErrTimeout: '❌ సమయం ముగిసింది',
            mapErrNotFound: '❌ స్థానం దొరకలేదు',
            mapFoundCount: 'కనుగొనబడినవి: {count}',

            // AI Chat
            chatModalTitle: 'SmartGovAI ఆరోగ్య సహాయకుడు',
            chatModalSubtitle: 'ఆరోగ్య పథకాల గురించి అడగండి',
            chatModalSub: 'ఆంధ్రప్రదేశ్ & జాతీయ ఆరోగ్య పథకాల సలహాదారు',
            chatStatusOnline: 'AI ఆన్‌లైన్',
            downloadChatBtn: 'చాట్ డౌన్‌లోడ్',
            clearChatBtn: 'కొత్త చాట్',
            clearChatTitle: 'సంభాషణను క్లియర్ చేయండి',
            chatModelLabel: 'AI మోడ్:',
            modeFast: 'వేగవంతం (Flash Lite)',
            modeGeneral: 'సాధారణం (3.5 Flash)',
            modeComplex: 'సమగ్రం (Pro Preview)',
            chatQuickPromptLabel: 'సూచనలు:',
            chatInputPlaceholder: 'మీ ప్రశ్నను ఇక్కడ అడగండి (ఉదా: ఆరోగ్యశ్రీ కార్డు ఎలా పొందాలి?)...',
            chatPlaceholder: 'మీ ప్రశ్నను ఇక్కడ రాయండి...',
            chatSendBtn: 'పంపండి',
            chatCloseAria: 'చాట్ మూసివేయి',
            chatUserRole: 'మీరు',
            chatBotRole: 'SmartGovAI సలహాదారు',
            chatWelcome: 'నమస్కారం! నేను SmartGov AI సహాయకుడిని. ఆంధ్రప్రదేశ్ మరియు జాతీయ ప్రభుత్వ ఆరోగ్య పథకాల గురించి మీరు ఏమైనా అడగవచ్చు.',
            chatDisclaimer: '⚠️ AI సమాచారం కేవలం మార్గదర్శకత్వం కొరకు మాత్రమే. అధికారిక ధృవీకరణ కోసం సమీప సచివాలయం లేదా ఆరోగ్య మిత్రను సంప్రదించండి.',
            chatCopyBtn: '📋 కాపీ',
            chatCopied: '✅ కాపీ చేయబడింది',
            chatSpeakBtn: '🔊 వినండి',
            chatSpeakingBtn: '⏹️ ఆపండి',
            chatViewScheme: '🏥 పథకం వివరాలు',
            chatSugg1: 'ఉచిత చికిత్స ఎలా పొందాలి?',
            chatSugg2: 'గర్భిణీ స్త్రీలకు ఏ పథకాలు ఉన్నాయి?',
            chatSugg3: 'ఆరోగ్యశ్రీకి అర్హత ఏమిటి?',
            chatSugg4: '108 అంబులెన్స్ సేవ ఎలా పొందాలి?',
            chatThinking: 'సమాధానం సిద్ధం చేస్తున్నాం...',
            chatError: 'క్షమించండి, సమాధానం తీసుకురావడంలో లోపం ఏర్పడింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
            chatCleared: 'సంభాషణ క్లియర్ చేయబడింది. కొత్త ప్రశ్న అడగండి.',

            // Secretariat / Staff Tools
            staffToolsSummary: 'సచివాలయం / ఆరోగ్య సిబ్బంది సాధనాలు',
            selectSchemeFromList: 'జాబితా నుండి పథకం',
            selectDropdownPlaceholder: '-- ఎంచుకోండి --',
            showDetailsBtn: 'వివరాలు చూపించు',
            pdfDocumentLabel: 'PDF / ఇమేజ్ పత్రం',
            pdfSimplifyTitle: '📄 పాలసీ పత్రాన్ని సరళీకరించండి',
            pdfConsent: 'నేను వ్యక్తిగత డేటాను అప్‌లోడ్ చేయడం లేదని ధృవీకరిస్తున్నాను',
            pdfSimplifyBtn: 'PDF సరళీకరించు',
            offlineModeNotice: '📡 ఆఫ్‌లైన్ మోడ్ - కాష్‌ చేసిన సమాచారం చూపిస్తున్నాం',
            staffReportTitle: 'సమస్య నివేదించండి',
            staffVillage: 'గ్రామం',
            staffDetails: 'వివరాలు',
            staffSubmit: 'సమర్పించండి',

            // Modals
            feedbackTitle: 'ఈ సమాచారం ఉపయోగపడిందా?',
            feedbackRating: 'రేటింగ్:',
            feedbackComment: 'వ్యాఖ్యలు:',
            feedbackSubmit: 'పంపండి',
            feedbackCancel: 'రద్దు',
            shareSuccess: '✅ ఫలితం కాపీ చేయబడింది!',
            qrCardTitle: 'పథకం కరపత్రం (QR కార్డు)',
            qrPrintBtn: '🖨️ ముద్రించండి',
            qrCloseBtn: 'మూసివేయి',
            footerCredit: 'SmartGovAI - కమ్యూనిటీ సర్వీస్ ప్రాజెక్ట్',
            footerDesc: 'SmartGovAI: ఆంధ్రప్రదేశ్ ప్రభుత్వ & జాతీయ ఆరోగ్య పథకాల సహాయ పోర్టల్ (Python & Flask).',
            footerAdminDashboard: '📊 అడ్మిన్ / విశ్లేషణ డాష్‌బోర్డ్',
            reportToProfessor: 'అభిప్రాయం నివేదించండి'
        },

        hi: {
            // App Shell & Header
            appTitle: 'SmartGovAI',
            documentTitle: 'SmartGovAI स्वास्थ्य पोर्टल | नागरिक स्वास्थ्य योजना मार्गदर्शिका',
            // Compare
            compareSchemes: 'योजनाओं की तुलना करें',
            compareSub: 'आमने-सामने तुलना',
            compareModalTitle: 'योजनाओं की तुलना',
            compareSelect1: 'पहली योजना',
            compareSelect2: 'दूसरी योजना',
            compareEmptyPrompt: 'कृपया तुलना करने के लिए ऊपर दी गई सूची से दो योजनाएं चुनें।',

            appSubtitle: 'मुफ्त इलाज, दवाइयाँ, सर्जरी और सरकारी स्वास्थ्य योजनाओं की आसान जानकारी प्राप्त करें।',
            heroBadge: 'नागरिक सूचना मार्गदर्शिका • जन स्वास्थ्य',
            heroSub: 'ग्रामीण एवं वरिष्ठ नागरिकों के लिए सरल मार्गदर्शक',
            floatingAssistantLabel: 'AI सहायक',
            appEyebrow: 'आंध्र प्रदेश स्वास्थ्य सहायता',
            appSubhead: 'राष्ट्रीय एवं राज्य स्वास्थ्य कल्याण योजनाएं',
            langLabel: 'भाषा:',
            langToggleEn: 'English',
            langToggleTe: 'తెలుగు',
            langToggleHi: 'हिन्दी',
            langToggleEnTitle: 'Switch to English',
            langToggleTeTitle: 'తెలుగులోకి మార్చండి',
            langToggleHiTitle: 'हिन्दी में बदलें',
            fontSizeLabel: 'फ़ॉन्ट आकार:',
            fontSizeSmall: 'छोटे अक्षर (A-)',
            fontSizeNormal: 'सामान्य अक्षर (A)',
            fontSizeLarge: 'बड़े अक्षर (A+)',
            fontSizeExtraLarge: 'अति बड़े अक्षर (A++)',
            fontSizeAria: 'अक्षरों का आकार बदलें',
            reportModalTitle: 'समस्या रिपोर्ट / सुझाव',
            feedbackCategoryLabel: 'श्रेणी / प्रकार:',
            feedbackOptionWrongInfo: 'गलत जानकारी',
            feedbackOptionAudio: 'ऑडियो समस्या',
            feedbackOptionMissing: 'योजना उपलब्ध नहीं है',
            feedbackOptionSuggestion: 'सुझाव',
            feedbackDescLabel: 'विवरण:',
            feedbackPlaceholder: 'समस्या या सुझाव संक्षेप में लिखें...',
            feedbackSubmitBtn: 'सबमिट करें',
            feedbackSubmitting: 'भेजा जा रहा है...',
            feedbackSelectPdfPrompt: '⚠️ कृपया पहले कोई PDF या इमेज फाइल चुनें।',
            feedbackConsentPrompt: '⚠️ कृपया अपलोड करने से पहले गोपनीयता सहमति चेकबॉक्स को टिक करें।',
            fileTooLargeError: 'फाइल का आकार 20MB से अधिक है। कृपया 20MB से छोटी फाइल चुनें।',
            pdfOcrSupport: 'स्कैन किए गए दस्तावेज़ (OCR) और PDF समर्थित हैं (अधिकतम: 20 MB)',
            pdfProcTitle: 'दस्तावेज़ का विश्लेषण हो रहा है...',
            pdfProcDesc: 'SmartGov AI आपके लिए जानकारी को सरल बना रहा है।',
            pdfProcRead: 'दस्तावेज़ पढ़ा जा रहा है...',
            pdfProcExtract: 'मुख्य पात्रता और लाभ निकाले जा रहे हैं...',
            pdfProcTranslate: 'हिन्दी में तैयार किया जा रहा है...',
            pdfProcAudio: 'ऑडियो गाइड तैयार हो रही है...',
            mapSearchPlaceholder: '🔍 स्वास्थ्य केंद्र खोजें...',
            themeToggle: 'थीम बदलें',
            contrastBtn: 'कंट्रास्ट',
            themeLight: 'लाइट',
            themeDark: 'डार्क',
            themeContrast: 'कंट्रास्ट',
            shareWhatsAppBtn: '📱 WhatsApp पर शेयर करें',
            shareSmsBtn: '💬 SMS द्वारा शेयर करें',
            offlineBannerMsg: 'आप वर्तमान में ऑफ़लाइन हैं। स्थानीय रूप से सहेजी गई स्वास्थ्य योजनाओं की जानकारी दिखाई जा रही है।',
            offlineSyncBtn: '🔄 रीफ़्रेश एवं सिंक',
            symptomChipDiabetes: '🩺 बीपी एवं शुगर दवाइयाँ',
            symptomChipTelemedicine: '📱 फोन पर डॉक्टर सलाह (ई-संजीवनी)',
            symptomChipAsara: '💵 सर्जरी के बाद आसरा भत्ता',
            installApp: '📲 ऐप इंस्टॉल करें',
            installAppBtn: 'इंस्टॉल',
            installGuideTitle: '📲 SmartGovAI ऐप इंस्टॉल करें',
            installGuideAndroid: 'Android / Chrome पर: ब्राउज़र मेनू (⋮) से Install app / Add to Home Screen चुनें।',
            installGuideIos: 'iPhone / Safari पर: Share आइकन दबाएं और Add to Home Screen चुनें।',

            // Assistant & Quick Tools Bar
            aiAssistantTitle: 'AI सहायक से पूछें',
            aiAssistantSub: 'योजनाओं से जुड़े प्रश्नों के त्वरित उत्तर',
            guidedModeTitle: 'योजना स्लाइड्स (चरण-दर-चरण)',
            guidedModeSub: 'प्रत्येक योजना को सरल चरणों में समझें',
            guidedModeBadge: 'चरण-दर-चरण विवरण',
            listenSlide: 'सुनें (आवाज़ गाइड)',
            mapTitle: 'नज़दीकी अस्पताल एवं PHC मानचित्र',
            mapSub: 'आंध्र प्रदेश भर के स्वास्थ्य केंद्र',
            analyticsTitle: 'योजना विश्लेषण',
            analyticsSub: 'श्रेणी, आयु और पात्रता चार्ट',
            dashboardModalHeading: '📊 स्वास्थ्य योजना विश्लेषण डैशबोर्ड',
            dashboardModalSub: 'लाइव वर्गीकरण, वित्तीय सीमा और जनसांख्यिकी विवरण',
            emergencyTitle: 'आपातकालीन हेल्पलाइन',
            emergencySub: '108 • 104 • 102 टोल-फ्री नंबर',
            guidedModeBannerTitle: 'चरण-दर-चरण योजना प्रस्तुति',
            guidedModeBannerSub: 'सरल कार्ड के रूप में एक-एक करके देखें',
            guidedModeBannerBtn: 'स्लाइड देखें',
            pdfToolTitle: 'सचिवालय कर्मचारी PDF टूल',
            pdfToolSub: 'सरकारी आदेशों को सरल नागरिक कार्ड में बदलें',

            // Helplines
            helpline108Title: 'आपातकालीन एम्बुलेंस',
            helpline108Sub: 'मुफ्त 24/7 आपातकालीन सेवा',
            helpline104Title: 'चिकित्सा सलाह केंद्र',
            helpline104Sub: 'स्वास्थ्य सलाह व योजना जानकारी',
            helpline102Title: 'मातृ-शिशु एक्सप्रेस',
            helpline102Sub: 'गर्भवती व नवजात वाहन सेवा',
            helpline181Title: 'महिला हेल्पलाइन',
            helpline181Sub: 'महिला सुरक्षा एवं सहायता',
            helplineTeleManasTitle: 'टेली-मानस (Tele-MANAS)',
            helplineTeleManasSub: '24/7 मुफ्त मानसिक स्वास्थ्य परामर्श',
            helplinePmjayTitle: 'पीएम-जेएवाई आयुष्मान भारत',
            helplinePmjaySub: 'राष्ट्रीय स्वास्थ्य कार्ड सहायता केंद्र',
            emergencyNote: 'ये सभी नंबर टोल-फ्री (निःशुल्क) हैं। किसी भी फोन से डायल किए जा सकते हैं।',

            // Emergency Strip
            emergency: '🚑 आपातकालीन एम्बुलेंस',
            healthAdvice: '🩺 स्वास्थ्य सलाह एवं योजनाएं',
            nearbyPhc: 'नज़दीकी सेवा',

            // Search & Filters
            searchSectionTitle: '🔍 योजना खोज एवं फ़िल्टर',
            searchSectionSub: 'योजना का नाम, बीमारी या कीवर्ड लिखकर खोजें',
            searchPlaceholder: 'योजना का नाम या स्वास्थ्य समस्या लिखें (जैसे: आरोग्यश्री, शुगर, 108)...',
            searchBtn: 'खोजें',
            searchBtnTitle: 'खोजें या Enter दबाएं',
            searchKbdHint: '↵ Enter',
            searchFeedbackDefault: 'योजना का नाम या स्वास्थ्य समस्या लिखें — परिणाम तुरंत दिखेंगे',
            searchFeedbackTyping: '⚡ खोजा जा रहा है: "{query}"...',
            searchProcessing: '⚡ खोज प्रक्रिया जारी है...',
            searchFeedbackFound: '✅ "{query}" के लिए {count} योजनाएं मिलीं',
            searchFeedbackNear: '💡 मिलती-जुलती संबंधित योजनाएं: {count} मिलीं',
            searchFeedbackEmpty: '⚠️ "{query}" के लिए कोई योजना नहीं मिली। कोई अन्य शब्द आज़माएं।',
            jumpToResults: 'परिणाम देखें',
            symptomFinderSummary: '🎯 अपनी स्वास्थ्य आवश्यकता के अनुसार योजना खोजें (19 त्वरित फ़िल्टर)',
            symptomChipHospital: '🏥 अस्पताल एवं सर्जरी',
            symptomChipPregnancy: '🤰 गर्भावस्था एवं प्रसव देखभाल',
            symptomChipChildren: '👶 बाल स्वास्थ्य एवं टीकाकरण',
            symptomChipElderly: '👴 वरिष्ठ नागरिक उपचार एवं पेंशन',
            symptomChipMedicines: '💊 मुफ्त दवाइयाँ एवं क्लिनिक',
            symptomChipEmergency: '🚑 आपातकालीन परिवहन (108/104)',
            symptomChipKidney: '🧬 डायलिसिस एवं किडनी देखभाल',
            symptomChipTb: '🫁 टीबी उपचार एवं पोषण सहायता',
            symptomChipEye: '👁️ नेत्र जांच एवं मुफ्त सर्जरी',
            symptomChipCancer: '🩺 कैंसर उपचार एवं सहायता',
            symptomChipMental: '🧠 मानसिक स्वास्थ्य एवं परामर्श',
            symptomChipBlood: '🩸 रक्त विकार एवं थैलेसीमिया',
            symptomChipDisability: '🦽 दिव्यांग सहायक उपकरण',
            symptomChipAyush: '🌿 आयुष एवं पारंपरिक चिकित्सा',
            symptomChipDental: '🦷 दंत एवं मुख स्वास्थ्य',
            symptomChipInsurance: '🛡️ आरोग्यश्री एवं ABHA हेल्थ कार्ड',
            filterLabel: 'फ़िल्टर:',
            filterAll: 'सभी योजनाएं',
            filterAp: 'आंध्र प्रदेश',
            filterAP: 'आंध्र प्रदेश',
            filterNational: 'राष्ट्रीय',
            filterFavorites: '⭐ पसंदीदा',
            recentSearchesTitle: 'हाल की खोजें:',
            clearRecentSearches: 'सभी साफ़ करें',
            clearRecentSearchesTitle: 'खोज इतिहास साफ़ करें',
            removeSearchItem: 'इस खोज को हटाएं',
            quickSearchTip: 'खोजने के लिए क्लिक करें',
            availableSchemesTitle: '🏥 उपलब्ध सरकारी स्वास्थ्य योजनाएं',
            voiceBtnAria: 'आवाज़ से खोजें',
            voiceBtnTitle: 'आवाज़ से खोजें',
            clearSearchAria: 'खोज साफ़ करें',
            voiceStatusDefault: 'योजना खोजें या माइक बटन दबाएं',
            voiceListening: 'सुन रहे हैं... कृपया बोलें',
            voiceNotSupported: 'इस ब्राउज़र में वॉइस खोज समर्थित नहीं है।',
            voiceStartError: 'माइक शुरू नहीं हो सका। कृपया पुनः प्रयास करें।',
            voiceErrNotAllowed: 'माइक्रोफ़ोन की अनुमति अस्वीकार कर दी गई। कृपया ब्राउज़र सेटिंग में माइक की अनुमति दें।',
            voiceErrNoSpeech: 'कोई आवाज़ सुनाई नहीं दी। कृपया पुनः बोलें।',
            voiceErrAudioCapture: 'माइक्रोफ़ोन नहीं मिला या ऑडियो रिकॉर्डिंग विफल रही।',
            voiceErrNetwork: 'आवाज़ पहचान के दौरान नेटवर्क त्रुटि हुई।',
            voiceErrAborted: 'वॉइस इनपुट रद्द कर दिया गया।',
            voiceErrGeneric: 'माइक त्रुटि: {error}',
            voiceCommandTitle: 'आवाज़ आदेश:',
            voiceStopListening: 'रिकॉर्डिंग रोकें',
            voiceSearchCleared: 'खोज साफ़ की गई',
            voiceOpeningScheme: 'योजना का विवरण खोला जा रहा है...',
            voiceSchemesFound: '{count} योजनाएं मिलीं',
            voiceNearMatchesFound: '"{query}" के लिए {count} संबंधित योजनाएं मिलीं',
            voiceDidYouMean: 'क्या आपका आशय यह था: {scheme}?',
            nearMatchesBanner: '💡 "{query}" के लिए सटीक मिलान नहीं मिला, <strong>सबसे संबंधित योजनाएं</strong> नीचे हैं:',
            nearMatchBadge: 'संबंधित मिलान',
            showAllSchemesBtn: 'सभी योजनाएं दिखाएं',
            tryOtherVoiceKeywords: 'सुझाव: "आरोग्यश्री", "आंखों की जांच", "डायलिसिस", "108" बोलकर देखें।',

            // Entry Banners
            symptomTitle: 'मेरी स्वास्थ्य समस्या क्या है?',
            symptomSubtitle: 'अपनी स्वास्थ्य आवश्यकता के अनुसार सरकारी योजनाएं खोजें',
            symptomStartBtn: 'शुरू करें →',
            chatTitle: 'योजनाओं के बारे में पूछें',
            chatSubtitle: 'हिन्दी में प्रश्न पूछें और तुरंत AI सहायता पाएं',
            chatBtn: 'AI सहायता',

            // Lists & Favorites
            favoritesTitle: '⭐ पसंदीदा योजनाएं',
            recentlyViewedTitle: '🕒 हाल ही में देखी गई योजनाएं',
            emptyResultsTitle: 'कोई योजना नहीं मिली',
            emptyResultsMsg: 'कृपया अन्य शब्दों से खोजें।',
            levelAp: 'आंध्र प्रदेश',
            levelNational: 'राष्ट्रीय',
            favoriteBtnTitle: 'पसंदीदा के रूप में सहेजें',

            // Scheme Detail Panel
            loadingDetails: 'विवरण लोड हो रहा है...',
            errorLoading: 'जानकारी लोड नहीं हो सकी।',
            eligibilityTitle: '👤 पात्रता',
            benefitsTitle: '🎁 मुख्य लाभ',
            documentsTitle: '📄 आवश्यक दस्तावेज',
            stepsTitle: '📝 आवेदन कैसे करें',
            aboutSchemeTitle: 'योजना के बारे में',
            sourceLabel: 'स्रोत:',
            officialSource: 'आधिकारिक स्रोत',
            uploadedSource: 'अपलोड किया गया दस्तावेज़',
            audioTitle: '🎙️ हिन्दी ऑडियो गाइड',
            speakPageBtn: '🔊 इस पृष्ठ को सुनें',
            speakSlowBtn: '🔊 धीरे-धीरे सुनें',
            audioNotAvailable: 'ऑडियो उपलब्ध नहीं है',
            startGuidedModeBtn: '👉 चरण-दर-चरण देखें',
            shareResultBtn: '📤 परिणाम शेयर करें',
            downloadPdfBtn: '📥 PDF डाउनलोड करें',
            printSchemeBtn: '🖨️ योजना विवरण प्रिंट करें',
            printChecklistBtn: '🖨️ प्रिंट करें',
            qrCardBtn: '📄 QR कार्ड',
            reportIssueBtn: '⚠️ समस्या दर्ज करें',
            feedbackGood: '👍 उपयोगी',
            feedbackImprove: '👎 सुधार की आवश्यकता है',
            feedbackSaving: 'सहेजा जा रहा है...',
            feedbackSuccess: '✅ धन्यवाद! आपकी प्रतिक्रिया दर्ज कर ली गई है।',
            feedbackError: '❌ प्रतिक्रिया सहेजने में समस्या आई। कृपया पुनः प्रयास करें।',
            pleaseEnterFeedback: 'कृपया अपनी प्रतिक्रिया या समस्या लिखें।',
            feedbackTooShort: 'विवरण बहुत छोटा है। कृपया थोड़ा और स्पष्ट लिखें।',
            networkError: 'नेटवर्क त्रुटि: {error}',
            selectSchemeError: 'कृपया एक योजना चुनें।',
            selectPdfError: 'कृपया एक PDF फाइल चुनें।',
            pdfRequiresInternet: 'PDF विश्लेषण के लिए इंटरनेट आवश्यक है (सभी योजनाएं ऑफ़लाइन चलती हैं)',
            pdfOfflineAlert: '🌐 इंटरनेट आवश्यक: नए PDF दस्तावेजों को AI द्वारा समझने के लिए इंटरनेट की आवश्यकता है। अन्य सभी योजनाएं, ऑडियो और पात्रता जांच ऑफ़लाइन उपलब्ध हैं।',
            trustVerified: 'सत्यापन अधिकारी:',
            trustLastUpdated: 'अंतिम अद्यतन:',
            trustOfficialSite: '🌐 आधिकारिक वेबसाइट',
            trustConfirmation: 'पात्रता सत्यापन:',
            privacyWarning: '🔒 गोपनीयता सूचना: कृपया आधार नंबर या निजी मेडिकल पर्चे यहाँ अपलोड न करें।',

            // Eligibility Checker
            quizTitle: '🎯 पात्रता जांच',
            quizSubtitle: 'पात्रता जांचने के लिए सरल प्रश्नों के उत्तर दें:',
            btnYes: 'हाँ',
            btnNo: 'नहीं',
            quizScore: 'अनुमानित पात्रता:',
            quizHigh: 'आप इस योजना के लिए पात्र होने की उच्च संभावना रखते हैं।',
            quizMedium: 'आप कुछ शर्तों के साथ पात्र हो सकते हैं।',
            quizLow: 'पात्रता शर्तें पूरी तरह लागू न हों।',
            quizDisclaimer: 'कृपया अंतिम पात्रता की पुष्टि सरकारी अस्पताल, पीएचसी, आशा/एएनएम या ग्राम सचिवालय में अवश्य करें।',

            // Document Checklist
            docChecklistTitle: '📋 दस्तावेज़ जांच सूची',
            docChecklistSubtitle: 'कार्यालय जाने से पहले दस्तावेज़ जांच लें:',
            docOptional: '(वैकल्पिक)',
            docMandatory: '(अनिवार्य)',
            docProgress: '{total} में से {count} दस्तावेज़ तैयार हैं',

            // Rich Scheme Details
            keyParametersTitle: '⚡ योजना के मुख्य बिंदु एवं सीमाएं',
            coverageTypeLabel: 'कवरेज प्रकार',
            benefitAmountLabel: 'वित्तीय लाभ सीमा',
            targetBeneficiaryLabel: 'लक्षित लाभार्थी',
            facilityTypeLabel: 'स्वास्थ्य केंद्र / अस्पताल',
            applicationModeLabel: 'आवेदन एवं पहुंच प्रक्रिया',
            processingTimeLabel: 'प्रक्रिया समय',
            validityPeriodLabel: 'वैधता अवधि',
            keyTreatmentsTitle: '🩺 शामिल मुख्य उपचार एवं सेवाएं',
            helplineNumbersTitle: '📞 आधिकारिक टोल-फ्री हेल्पलाइन',
            exclusionsTitle: '🚫 योजना से बाहर सेवाएं (अपवाद)',
            directDial: 'कॉल करें',

            // Guided Mode (Slide by Slide)
            guidedStep: 'चरण {step} / 6',
            guidedTitle1: 'ℹ️ इस योजना के बारे में',
            guidedTitle2: '👤 कौन पात्र है?',
            guidedTitle3: '🎁 क्या लाभ मिलते हैं?',
            guidedTitle4: '📄 कौन से दस्तावेज़ साथ ले जाएं?',
            guidedTitle5: '📝 आवेदन कैसे करें?',
            guidedTitle6: '📍 सहायता कहां प्राप्त करें?',
            guidedPrev: 'पीछे',
            guidedNext: 'आगे',
            guidedFinish: 'पूर्ण',
            guidedClose: 'बंद करें',
            localHelp: 'स्थानीय सहायता:',
            nearbyCentres: 'नज़दीकी स्वास्थ्य केंद्र:',

            // Symptom Finder
            symptomNavBack: '← वापस',
            symptomNavCategories: '← श्रेणियाँ',
            symptomNavAll: 'सभी योजनाएं ✕',
            symptomHeaderTitle: 'मेरी स्वास्थ्य समस्या क्या है?',
            symptomHeaderSubtitle: 'आपको किस प्रकार की सहायता चाहिए?',
            symptomResultsTitle: 'मिलती-जुलती योजनाएं ({count})',
            catHospital: 'अस्पताल / आपातकालीन उपचार',
            catPregnancy: 'गर्भावस्था एवं मातृत्व',
            catChild: 'बाल स्वास्थ्य एवं टीकाकरण',
            catMedicines: 'दवाइयाँ एवं जांच',
            catEyeHearing: 'नेत्र एवं श्रवण देखभाल',
            catNutrition: 'पोषण एवं एनीमिया',
            catChronic: 'दीर्घकालिक रोग उपचार',
            catTelehealth: 'फोन द्वारा डॉक्टर एवं डिजिटल स्वास्थ्य',

            // Facilities GIS Map
            mapHeader: '📍 नज़दीकी स्वास्थ्य केंद्र',
            mapOverlayTitle: 'आंध्र प्रदेश स्वास्थ्य केंद्र एवं PHC मानचित्र',
            mapExpand: 'मानचित्र बड़ा करें ⤢',
            mapCollapse: 'छोटा करें ✕',
            mapLocationBtn: '📍 मेरा स्थान',
            mapViewAllBtn: '🗺️ संपूर्ण AP',
            mapRadiusLabel: 'दूरी: {km} किमी',
            mapTypeAll: 'सभी केंद्र',
            mapTypePhc: 'PHC',
            mapTypeChc: 'CHC',
            mapTypeHospital: 'अस्पताल',
            mapTypeMapOnly: 'केवल मानचित्र',
            mapTypeDistrict: 'जिला अस्पताल',
            mapTypeArea: 'क्षेत्रीय अस्पताल',
            mapDist: 'दूरी:',
            mapType: 'प्रकार:',
            mapDistrict: 'जिला:',
            mapMandal: 'मंडल:',
            mapVillage: 'गांव:',
            mapContact: 'संपर्क:',
            mapKm: 'किमी',
            mapSelectDistrict: '-- जिला चुनें --',
            mapSelectMandal: '-- मंडल चुनें --',
            mapSelectVillage: '-- गांव चुनें --',
            mapLocationFinding: '⏳ खोज रहे हैं...',
            mapYourLocationPopup: 'आपका स्थान',
            mapErrDenied: '❌ लोकेशन की अनुमति नहीं मिली',
            mapErrUnavailable: '❌ स्थान उपलब्ध नहीं है',
            mapErrTimeout: '❌ समय समाप्त हो गया',
            mapErrNotFound: '❌ स्थान नहीं मिला',
            mapFoundCount: 'मिले केंद्र: {count}',

            // AI Chat
            chatModalTitle: 'SmartGovAI स्वास्थ्य सलाहकार',
            chatModalSubtitle: 'स्वास्थ्य योजनाओं के बारे में पूछें',
            chatModalSub: 'एपी एवं राष्ट्रीय स्वास्थ्य योजना सलाहकार',
            chatStatusOnline: 'AI ऑनलाइन',
            downloadChatBtn: 'चैट डाउनलोड करें',
            clearChatBtn: 'नई चैट',
            clearChatTitle: 'बातचीत साफ़ करें',
            chatModelLabel: 'AI मोड:',
            modeFast: 'त्वरित (Flash Lite)',
            modeGeneral: 'सामान्य (3.5 Flash)',
            modeComplex: 'विस्तृत (Pro Preview)',
            chatQuickPromptLabel: 'सुझाव:',
            chatInputPlaceholder: 'अपना प्रश्न यहाँ पूछें (जैसे: आरोग्यश्री कार्ड कैसे बनवाएं?)...',
            chatPlaceholder: 'हिन्दी, तेलुगु या अंग्रेज़ी में अपना प्रश्न लिखें...',
            chatSendBtn: 'भेजें',
            chatCloseAria: 'चैट बंद करें',
            chatUserRole: 'आप',
            chatBotRole: 'SmartGovAI सलाहकार',
            chatWelcome: 'नमस्ते! मैं SmartGovAI स्वास्थ्य सलाहकार हूँ। आप आंध्र प्रदेश और राष्ट्रीय सरकारी स्वास्थ्य योजनाओं (डॉ. एनटीआर वैद्य सेवा, आयुष्मान भारत, मातृत्व सहायता, मुफ्त दवाइयाँ) के बारे में कोई भी प्रश्न पूछ सकते हैं।',
            chatDisclaimer: '⚠️ AI जानकारी केवल मार्गदर्शन के लिए है। आधिकारिक पुष्टि के लिए अपने नजदीकी ग्राम/वार्ड सचिवालय या अस्पताल के आरोग्य मित्र केंद्र से संपर्क करें।',
            chatCopyBtn: '📋 कॉपी करें',
            chatCopied: '✅ कॉपी हो गया',
            chatSpeakBtn: '🔊 सुनें',
            chatSpeakingBtn: '⏹️ रोकें',
            chatViewScheme: '🏥 योजना देखें',
            chatSugg1: 'अस्पताल में मुफ्त इलाज कैसे मिलेगा?',
            chatSugg2: 'गर्भवती महिलाओं के लिए कौन सी योजनाएं हैं?',
            chatSugg3: 'आरोग्यश्री की पात्रता क्या है?',
            chatSugg4: '108 आपातकालीन एम्बुलेंस कैसे बुलाएं?',
            chatThinking: 'उत्तर तैयार हो रहा है...',
            chatError: 'क्षमा करें, उत्तर लाने में त्रुटि हुई। कृपया पुनः प्रयास करें।',
            chatCleared: 'बातचीत साफ़ की गई। नया प्रश्न पूछें।',

            // Secretariat / Staff Tools
            staffToolsSummary: 'सचिवालय / स्वास्थ्य कर्मचारी उपकरण',
            selectSchemeFromList: 'सूची से योजना चुनें',
            selectDropdownPlaceholder: '-- योजना चुनें --',
            showDetailsBtn: 'विवरण दिखाएं',
            pdfDocumentLabel: 'PDF / इमेज दस्तावेज़',
            pdfSimplifyTitle: '📄 नीति दस्तावेज़ सरल बनाएं',
            pdfConsent: 'मैं पुष्टि करता हूँ कि इसमें व्यक्तिगत डेटा नहीं है और प्रोसेसिंग की सहमति देता हूँ',
            pdfSimplifyBtn: 'दस्तावेज़ सरल बनाएं',
            offlineModeNotice: '📡 ऑफ़लाइन मोड - सहेजा गया डेटा दिखाया जा रहा है',
            staffReportTitle: 'योजना विसंगति रिपोर्ट करें',
            staffVillage: 'गांव / मंडल',
            staffDetails: 'विवरण',
            staffSubmit: 'रिपोर्ट भेजें',

            // Modals
            feedbackTitle: 'क्या यह जानकारी उपयोगी थी?',
            feedbackRating: 'रेटिंग:',
            feedbackComment: 'टिप्पणी:',
            feedbackSubmit: 'सबमिट करें',
            feedbackCancel: 'रद्द करें',
            shareSuccess: '✅ जानकारी क्लिपबोर्ड पर कॉपी हो गई!',
            qrCardTitle: 'योजना विवरण (QR कार्ड)',
            qrPrintBtn: '🖨️ प्रिंट करें',
            qrCloseBtn: 'बंद करें',
            footerCredit: 'SmartGovAI - सामुदायिक सेवा परियोजना',
            footerDesc: 'SmartGovAI: आंध्र प्रदेश एवं राष्ट्रीय सरकारी स्वास्थ्य योजनाओं का त्रिभाषी सहायता पोर्टल (Python & Flask)।',
            footerAdminDashboard: '📊 एडमिन / प्रभाव डैशबोर्ड',
            reportToProfessor: 'प्रतिक्रिया भेजें'
        }
    };

    // Category translations mapping across English, Telugu & Hindi
    const CATEGORIES = {
        'Hospital treatment': { en: 'Hospital Treatment', te: 'ఆసుపత్రి చికిత్స', hi: 'अस्पताल उपचार' },
        'Hospital Treatment': { en: 'Hospital Treatment', te: 'ఆసుపత్రి చికిత్స', hi: 'अस्पताल उपचार' },
        'Hospital Care': { en: 'Hospital Care', te: 'ఆసుపత్రి చికిత్స', hi: 'अस्पताल देखभाल' },
        'Maternal & Child': { en: 'Maternal & Child Care', te: 'తల్లీ బిడ్డల సంరక్షణ', hi: 'मातृ एवं शिशु देखभाल' },
        'Maternal Health': { en: 'Maternal Health', te: 'తల్లీ బిడ్డల ఆరోగ్యం', hi: 'मातृ स्वास्थ्य' },
        'Maternal Cash Support': { en: 'Maternal Cash Support', te: 'గర్భిణులకు నగదు ప్రోత్సాహం', hi: 'मातृ नकद सहायता' },
        'Emergency Medical': { en: 'Emergency Medical Services', te: 'అత్యవసర వైద్య సేవలు', hi: 'आपातकालीन चिकित्सा सेवाएं' },
        'National Health': { en: 'National Health Scheme', te: 'జాతీయ ఆరోగ్య పథకం', hi: 'राष्ट्रीय स्वास्थ्य योजना' },
        'De-addiction Services': { en: 'De-addiction Services', te: 'వ్యసన విముక్తి సేవలు', hi: 'नशा मुक्ति सेवाएं' },
        'Leprosy Services': { en: 'Leprosy Eradication Services', te: 'కుష్టు నివారణ సేవలు', hi: 'कुष्ठ रोग उन्मूलन सेवाएं' },
        'Malaria & Dengue Services': { en: 'Vector Borne Disease Services', te: 'మలేరియా & డెంగ్యూ నివారణ', hi: 'मलेरिया एवं डेंगू नियंत्रण' },
        'Vector Borne Disease Services': { en: 'Vector Borne Disease Services', te: 'మలేరియా & డెంగ్యూ నివారణ', hi: 'वेक्टर जनित रोग सेवाएं' },
        'Eye Care Services': { en: 'Eye Care Services', te: 'నేత్ర చికిత్స సేవలు', hi: 'नेत्र चिकित्सा सेवाएं' },
        'Hearing Care Services': { en: 'Hearing Care Services', te: 'వినికిడి సంరక్షణ సేవలు', hi: 'श्रवण देखभाल सेवाएं' },
        'Dental Health': { en: 'Dental Healthcare', te: 'దంత ఆరోగ్యం', hi: 'दंत स्वास्थ्य सेवाएं' },
        'Health & Wellness': { en: 'Health & Wellness', te: 'ఆరోగ్యం మరియు శ్రేయస్సు', hi: 'स्वास्थ्य एवं कल्याण' },
        'Nutrition Services': { en: 'Nutrition Services', te: 'పోషకాహార సేవలు', hi: 'पोषण सेवाएं' },
        'Nutritional Services': { en: 'Nutritional Services', te: 'పోషకాహార సేవలు', hi: 'पोषण सेवाएं' },
        'Cancer Care': { en: 'Cancer Care', te: 'క్యాన్సర్ చికిత్స సేవలు', hi: 'कैंसर उपचार सेवाएं' },
        'Mental Health': { en: 'Mental Healthcare', te: 'మానసిక ఆరోగ్య సేవలు', hi: 'मानसिक स्वास्थ्य देखभाल' },
        'Mental Health Services': { en: 'Mental Health Services', te: 'మానసిక ఆరోగ్య సేవలు', hi: 'मानसिक स्वास्थ्य सेवाएं' },
        'Elderly Care': { en: 'Elderly Care', te: 'వృద్ధుల సంరక్షణ', hi: 'वरिष्ठ नागरिक देखभाल' },
        'Elderly Care Services': { en: 'Elderly Care Services', te: 'వృద్ధుల సంరక్షణ', hi: 'वृद्धजन देखभाल सेवाएं' },
        'Palliative Care': { en: 'Palliative Care', te: 'ఉపశమన సంరక్షణ', hi: 'उपशामक देखभाल' },
        'Adolescent Health': { en: 'Adolescent Health', te: 'కౌమార ఆరోగ్య సేవలు', hi: 'किशोर स्वास्थ्य सेवाएं' },
        'TB Services': { en: 'TB Elimination Services', te: 'క్షయ వ్యాధి నివారణ', hi: 'टीबी उन्मूलन सेवाएं' },
        'TB Elimination Services': { en: 'TB Elimination Services', te: 'క్షయ వ్యాధి నివారణ', hi: 'टीबी उन्मूलन सेवाएं' },
        'TB support': { en: 'TB Nutrition Support', te: 'క్షయ పోషణ సహాయం', hi: 'टीबी पोषण सहायता' },
        'HIV & AIDS Services': { en: 'HIV & AIDS Services', te: 'హెచ్‌ఐవి & ఎయిడ్స్ సేవలు', hi: 'एचआईवी एवं एड्स सेवाएं' },
        'Kidney dialysis': { en: 'Kidney Dialysis Services', te: 'డయాలసిస్ & కిడ్నీ సంరక్షణ', hi: 'किडनी डायलिसिस सेवाएं' },
        'Disability Welfare': { en: 'Disability Welfare', te: 'దివ్యాంగుల సంక్షేమం', hi: 'दिव्यांग कल्याण सेवाएं' },
        'Ayurveda & AYUSH': { en: 'AYUSH & Traditional Medicine', te: 'ఆయుష్ & ఆయుర్వేదం', hi: 'आयुष एवं पारंपरिक चिकित्सा' },
        'Occupational Health': { en: 'Occupational Health', te: 'వృత్తిపరమైన ఆరోగ్యం', hi: 'व्यावसायिक स्वास्थ्य सेवाएं' },
        'Rabies Control': { en: 'Rabies Control', te: 'రేబీస్ నివారణ', hi: 'रेबीज नियंत्रण' },
        'Rabies Prevention': { en: 'Rabies Prevention', te: 'రేబీస్ నివారణ', hi: 'रेबीज रोकथाम' },
        'Dialysis & Kidney Care': { en: 'Dialysis & Renal Care', te: 'డయాలసిస్ & కిడ్నీ సంరక్షణ', hi: 'डायलिसिस एवं गुर्दा देखभाल' },
        'Blood Bank Services': { en: 'Blood Bank Services', te: 'రక్తనిధి సేవలు', hi: 'ब्लड बैंक सेवाएं' },
        'Blood Transfusion': { en: 'Blood Bank Services', te: 'రక్తనిధి సేవలు', hi: 'रक्त बैंक सेवाएं' },
        'Tele-Medicine': { en: 'Telemedicine Services', te: 'టెలి-మెడిసిన్ సేవలు', hi: 'टेलीमेडिसिन सेवाएं' },
        'Digital Health Services': { en: 'Digital Health Services', te: 'డిజిటల్ ఆరోగ్య సేవలు', hi: 'डिजिटल स्वास्थ्य सेवाएं' },
        'Doctor by phone': { en: 'Doctor by Phone', te: 'ఫోన్ ద్వారా డాక్టర్ సలహా', hi: 'फोन पर डॉक्टर परामर्श' },
        'PHC and village care': { en: 'Primary Healthcare & Village Clinics', te: 'గ్రామ ప్రాథమిక ఆరోగ్య సేవలు', hi: 'प्राथमिक स्वास्थ्य एवं ग्राम क्लिनिक' },
        'Village health service': { en: 'Village Health Service', te: 'గ్రామ ఆరోగ్య సేవలు', hi: 'ग्राम स्वास्थ्य सेवा' },
        'Primary Care Clinics': { en: 'Primary Care Clinics', te: 'పట్టణ & ప్రాథమిక ఆరోగ్య కేంద్రాలు', hi: 'प्राथमिक उपचार क्लिनिक' },
        'Affordable Medicines': { en: 'Affordable Generic Medicines', te: 'తక్కువ ధరల మందులు (జన ఔషధి)', hi: 'किफायती जेनेरिक दवाइयाँ' },
        'Pregnancy and newborn': { en: 'Pregnancy & Newborn Care', te: 'గర్భిణి & నవజాత శిశు సంరక్షణ', hi: 'गर्भावस्था एवं नवजात देखभाल' },
        'Pregnancy cash support': { en: 'Maternity Cash Assistance', te: 'గర్భిణులకు నగదు ప్రోత్సాహం', hi: 'मातृत्व नकद सहायता' },
        'Child health': { en: 'Child Health & Screening', te: 'పిల్లల ఆరోగ్య సేవలు', hi: 'बाल स्वास्थ्य एवं जांच' },
        'Vaccination': { en: 'Vaccination & Immunization', te: 'టీకాల కార్యక్రమం', hi: 'टीकाकरण कार्यक्रम' },
        'Vaccination / Immunization': { en: 'Vaccination & Immunization', te: 'టీకాల కార్యక్రమం', hi: 'टीकाकरण कार्यक्रम' },
        'Emergency ambulance': { en: 'Emergency Ambulance Service', te: 'అత్యవసర అంబులెన్స్ సేవ', hi: 'आपातकालीन एम्बुलेंस सेवा' },
        'Organ Donation Services': { en: 'Organ Donation Services', te: 'అవయవ దాన సేవలు', hi: 'अंगदान सेवाएं' }
    };

    const LEVELS = {
        'Andhra Pradesh': { en: 'AP', te: 'ఆంధ్రప్రదేశ్', hi: 'आंध्र प्रदेश' },
        'National': { en: 'National', te: 'జాతీయ', hi: 'राष्ट्रीय' },
        'Andaman and Nicobar Islands': { en: 'A&N Islands', te: 'అండమాన్ & నికోబార్', hi: 'अंडमान एवं निकोबार' },
        'Assam': { en: 'Assam', te: 'అస్సాం', hi: 'असम' },
        'Bihar': { en: 'Bihar', te: 'బీహార్', hi: 'बिहार' },
        'Chhattisgarh': { en: 'Chhattisgarh', te: 'ఛత్తీస్‌గఢ్', hi: 'छत्तीसगढ़' },
        'Goa': { en: 'Goa', te: 'గోవా', hi: 'गोवा' },
        'Gujarat': { en: 'Gujarat', te: 'గుజరాత్', hi: 'गुजरात' },
        'Himachal Pradesh': { en: 'Himachal Pradesh', te: 'హిమాచల్ ప్రదేశ్', hi: 'हिमाचल प्रदेश' },
        'Jharkhand': { en: 'Jharkhand', te: 'జార్ఖండ్', hi: 'झारखंड' },
        'Karnataka': { en: 'Karnataka', te: 'కర్ణాటక', hi: 'कर्नाटक' },
        'Kerala': { en: 'Kerala', te: 'కేరళ', hi: 'केरल' },
        'Madhya Pradesh': { en: 'Madhya Pradesh', te: 'మధ్యప్రదేశ్', hi: 'मध्य प्रदेश' },
        'Manipur': { en: 'Manipur', te: 'మణిపూర్', hi: 'मणिपुर' },
        'Meghalaya': { en: 'Meghalaya', te: 'మేఘాలయ', hi: 'मेघालय' },
        'Odisha': { en: 'Odisha', te: 'ఒడిశా', hi: 'ओडिशा' },
        'Puducherry': { en: 'Puducherry', te: 'పుదుచ్చేరి', hi: 'पुदुचेरी' },
        'Punjab': { en: 'Punjab', te: 'పంజాబ్', hi: 'पंजाब' },
        'Rajasthan': { en: 'Rajasthan', te: 'రాజస్థాన్', hi: 'राजस्थान' },
        'Tamil Nadu': { en: 'Tamil Nadu', te: 'తమిళనాడు', hi: 'तमिलनाडु' },
        'Tripura': { en: 'Tripura', te: 'త్రిపుర', hi: 'त्रिपुरा' },
        'Uttarakhand': { en: 'Uttarakhand', te: 'ఉత్తరాఖండ్', hi: 'उत्तराखंड' },
        'West Bengal': { en: 'West Bengal', te: 'పశ్చిమ బెంగాల్', hi: 'पश्चिम बंगाल' }
    };

    let currentLang = DEFAULT_LANG;

    function normalizeLang(lang) {
        const lower = String(lang || '').trim().toLowerCase();
        if (lower.startsWith('te')) return 'te';
        if (lower.startsWith('hi')) return 'hi';
        if (lower.startsWith('en')) return 'en';
        return DEFAULT_LANG;
    }

    // Initialize language from localStorage (defaults to English)
    function initLanguage() {
        try {
            const storage = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
            const saved = storage ? (storage.getItem(STORAGE_KEY) || storage.getItem('smartgov_language')) : null;
            if (saved && SUPPORTED_LANGS.has(saved)) {
                currentLang = saved;
            } else {
                currentLang = DEFAULT_LANG;
            }
        } catch (e) {
            currentLang = DEFAULT_LANG;
        }
        if (typeof document !== 'undefined' && document.documentElement) {
            document.documentElement.setAttribute('lang', currentLang);
        }
    }

    function getLang() {
        return currentLang;
    }

    function t(key, params, lang) {
        const l = lang ? normalizeLang(lang) : currentLang;
        const langDict = TRANSLATIONS[l] || TRANSLATIONS[DEFAULT_LANG];
        let text = langDict[key] || (TRANSLATIONS[DEFAULT_LANG] ? TRANSLATIONS[DEFAULT_LANG][key] : '') || key;
        if (params && typeof params === 'object') {
            Object.keys(params).forEach(function (param) {
                text = text.replace(new RegExp('\\{' + param + '\\}', 'g'), params[param]);
            });
        }
        return text;
    }

    function translateCategory(cat, lang) {
        if (!cat) return '';
        const l = lang ? normalizeLang(lang) : currentLang;
        if (CATEGORIES[cat]) {
            return CATEGORIES[cat][l] || cat;
        }
        for (const k in CATEGORIES) {
            if (CATEGORIES[k].en === cat || CATEGORIES[k].te === cat || CATEGORIES[k].hi === cat) {
                return CATEGORIES[k][l] || cat;
            }
        }
        return cat;
    }

    function translateLevel(level, lang) {
        const l = lang ? normalizeLang(lang) : currentLang;
        if (!level) {
            return l === 'te' ? 'జాతీయ' : (l === 'hi' ? 'राष्ट्रीय' : 'National');
        }
        if (LEVELS[level]) {
            return LEVELS[level][l] || level;
        }
        return level;
    }

    function findSchemeInCatalog(schemeOrName) {
        if (!schemeOrName) return null;
        if (typeof schemeOrName === 'object') return schemeOrName;
        if (!window.schemesCatalog) return { name: schemeOrName };
        if (window.schemesCatalog[schemeOrName]) {
            return Object.assign({ name: schemeOrName }, window.schemesCatalog[schemeOrName]);
        }
        for (const key in window.schemesCatalog) {
            const item = window.schemesCatalog[key];
            if (key === schemeOrName || item.telugu_name === schemeOrName || item.hindi_name === schemeOrName || item.name === schemeOrName) {
                return Object.assign({ name: key }, item);
            }
        }
        return { name: schemeOrName };
    }

    // Strict Single-Language Scheme Name Resolver
    function getLocalizedSchemeName(schemeOrName, lang) {
        if (!schemeOrName) return '';
        const l = lang ? normalizeLang(lang) : currentLang;
        const scheme = findSchemeInCatalog(schemeOrName);
        if (l === 'en') {
            return scheme.name || scheme.scheme_name || (typeof schemeOrName === 'string' ? schemeOrName : '');
        }
        if (l === 'hi') {
            return scheme.hindi_name || scheme.name || scheme.scheme_name || (typeof schemeOrName === 'string' ? schemeOrName : '');
        }
        return scheme.telugu_name || scheme.name || scheme.scheme_name || (typeof schemeOrName === 'string' ? schemeOrName : '');
    }

    // Strict Single-Language Scheme Subtitle Resolver (localized category in all 3 languages)
    function getLocalizedSchemeSubtitle(schemeOrName, lang) {
        if (!schemeOrName) return '';
        const l = lang ? normalizeLang(lang) : currentLang;
        const scheme = findSchemeInCatalog(schemeOrName);
        if (scheme && scheme.category) {
            return translateCategory(scheme.category, l);
        }
        return '';
    }

    // Strict Single-Language Scheme Description Resolver
    function getLocalizedSchemeDescription(schemeOrName, lang) {
        if (!schemeOrName) return '';
        const l = lang ? normalizeLang(lang) : currentLang;
        const scheme = findSchemeInCatalog(schemeOrName);
        if (l === 'en') {
            return scheme.english_description || scheme.simplified?.description || scheme.simplified?.benefits || '';
        }
        if (l === 'hi') {
            return scheme.hindi_description || scheme.hindi?.description || scheme.hindi?.benefits || '';
        }
        return scheme.telugu_description || scheme.telugu?.description || scheme.telugu?.benefits || '';
    }

    function getLocalizedMicError(errorType, lang) {
        const l = lang ? normalizeLang(lang) : currentLang;
        const err = (errorType || '').toLowerCase();
        if (err.includes('not-allowed') || err.includes('permission') || err.includes('denied')) {
            return t('voiceErrNotAllowed', null, l);
        }
        if (err.includes('no-speech')) {
            return t('voiceErrNoSpeech', null, l);
        }
        if (err.includes('audio-capture')) {
            return t('voiceErrAudioCapture', null, l);
        }
        if (err.includes('network')) {
            return t('voiceErrNetwork', null, l);
        }
        if (err.includes('aborted')) {
            return t('voiceErrAborted', null, l);
        }
        return t('voiceErrGeneric', { error: errorType || 'unknown' }, l);
    }

    function syncLanguageButtons() {
        const buttons = {
            en: document.getElementById('langEnBtn'),
            te: document.getElementById('langTeBtn'),
            hi: document.getElementById('langHiBtn')
        };
        Object.keys(buttons).forEach(function (code) {
            const btn = buttons[code];
            if (!btn) return;
            const isActive = code === currentLang;
            btn.classList.toggle('active', isActive);
            btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        });
    }

    function setLang(lang) {
        if (!SUPPORTED_LANGS.has(lang)) return;

        if (typeof window !== 'undefined' && window.AudioController && typeof window.AudioController.onLanguageChange === 'function') {
            window.AudioController.onLanguageChange(lang);
        }

        currentLang = lang;
        try {
            const storage = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : (typeof localStorage !== 'undefined' ? localStorage : null);
            if (storage) {
                storage.setItem(STORAGE_KEY, lang);
                storage.setItem('smartgov_language', lang);
            }
        } catch (e) {
            // ignore localStorage quota/privacy errors
        }

        document.documentElement.setAttribute('lang', lang);
        const docTitle = t('documentTitle', null, lang);
        if (docTitle && docTitle !== 'documentTitle') {
            document.title = docTitle;
        }
        syncLanguageButtons();
        applyStaticTranslations();

        window.dispatchEvent(new CustomEvent('languagechange', { detail: { lang: lang } }));
    }

    function applyStaticTranslations() {
        document.querySelectorAll('[data-i18n]').forEach(function (el) {
            const key = el.getAttribute('data-i18n');
            if (key) {
                const translated = t(key);
                if (translated && translated !== key) {
                    el.textContent = translated;
                }
            }
        });

        document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-placeholder');
            if (key) {
                const translated = t(key);
                if (translated && translated !== key) {
                    el.setAttribute('placeholder', translated);
                }
            }
        });

        document.querySelectorAll('[data-i18n-title]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-title');
            if (key) {
                const translated = t(key);
                if (translated && translated !== key) {
                    el.setAttribute('title', translated);
                }
            }
        });

        document.querySelectorAll('[data-i18n-aria], [data-i18n-aria-label]').forEach(function (el) {
            const key = el.getAttribute('data-i18n-aria') || el.getAttribute('data-i18n-aria-label');
            if (key) {
                const translated = t(key);
                if (translated && translated !== key) {
                    el.setAttribute('aria-label', translated);
                }
            }
        });
    }

    initLanguage();

    window.SmartGovI18n = {
        getLang: getLang,
        setLang: setLang,
        setLanguage: setLang,
        initLanguage: initLanguage,
        syncLanguageButtons: syncLanguageButtons,
        t: t,
        translateCategory: translateCategory,
        translateLevel: translateLevel,
        getLocalizedSchemeName: getLocalizedSchemeName,
        getLocalizedSchemeSubtitle: getLocalizedSchemeSubtitle,
        getLocalizedSchemeDescription: getLocalizedSchemeDescription,
        getLocalizedMicError: getLocalizedMicError,
        applyStaticTranslations: applyStaticTranslations,
        TRANSLATIONS: TRANSLATIONS,
        CATEGORIES: CATEGORIES,
        LEVELS: LEVELS
    };

    window.t = t;
    window.getLang = getLang;
    window.setLang = setLang;
    window.setLanguage = setLang;
    window.getLocalizedSchemeName = getLocalizedSchemeName;
    window.getLocalizedSchemeSubtitle = getLocalizedSchemeSubtitle;
    window.getLocalizedSchemeDescription = getLocalizedSchemeDescription;
    window.getLocalizedMicError = getLocalizedMicError;
    window.translateCategory = translateCategory;
    window.translateLevel = translateLevel;

})();
