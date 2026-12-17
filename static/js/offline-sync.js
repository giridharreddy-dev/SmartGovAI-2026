/* Offline Network Status Banner & Automatic Background Synchronization */
(function (window, document) {
    'use strict';

    function updateNetworkBanner() {
        const banner = document.getElementById('offlineStatusBanner');
        const bannerText = document.getElementById('offlineBannerText');
        if (!banner || !bannerText) return;

        const lang = window.getLang ? window.getLang() : 'en';

        if (!navigator.onLine) {
            banner.className = 'offline-status-banner';
            if (lang === 'te') {
                bannerText.innerHTML = '<strong>మీరు ప్రస్తుతం ఆఫ్‌లైన్‌లో ఉన్నారు.</strong> స్థానికంగా భద్రపరిచిన పథకాల సమాచారాన్ని చూపిస్తున్నాం.';
            } else if (lang === 'hi') {
                bannerText.innerHTML = '<strong>आप वर्तमान में ऑफ़लाइन हैं।</strong> स्थानीय रूप से सहेजी गई योजनाओं की जानकारी दिखाई जा रही है।';
            } else {
                bannerText.innerHTML = '<strong>You are currently offline.</strong> Displaying cached health scheme data from local browser storage.';
            }
            banner.style.display = 'flex';
        } else {
            banner.style.display = 'none';
        }
    }

    async function forceSyncOfflineCache() {
        const banner = document.getElementById('offlineStatusBanner');
        const bannerText = document.getElementById('offlineBannerText');
        const refreshBtn = document.getElementById('offlineRefreshBtn');
        const lang = window.getLang ? window.getLang() : 'en';

        if (refreshBtn) {
            refreshBtn.disabled = true;
            refreshBtn.innerHTML = `⏳ ${lang === 'te' ? 'సింక్ అవుతోంది...' : (lang === 'hi' ? 'सिंक हो रहा है...' : 'Syncing...')}`;
        }

        try {
            const resp = await fetch('/offline-cache?force_sync=' + Date.now(), { cache: 'no-store' });
            if (resp.ok) {
                const data = await resp.json();
                if (data && data.schemes_list) {
                    if (window.SmartGovEnhanced && typeof window.SmartGovEnhanced.saveOfflineData === 'function') {
                        window.SmartGovEnhanced.saveOfflineData(data);
                    } else {
                        localStorage.setItem('smartgov_offline_data', JSON.stringify(data));
                    }
                    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
                        navigator.serviceWorker.controller.postMessage({ type: 'CACHE_ALL_AUDIO' });
                    }
                }
                if (banner && bannerText) {
                    banner.className = 'offline-status-banner online-restored';
                    if (lang === 'te') {
                        bannerText.innerHTML = '✅ <strong>సరికొత్త డేటాతో కాష్ సింక్ అయింది!</strong> నవీకరించిన సమాచారం లోడ్ అయింది.';
                    } else if (lang === 'hi') {
                        bannerText.innerHTML = '✅ <strong>नवीनतम डेटा के साथ ऑफ़लाइन कैश सिंक हो गया!</strong>';
                    } else {
                        bannerText.innerHTML = '✅ <strong>Local scheme cache synced with Flask server successfully!</strong> Fresh data loaded.';
                    }
                }
                setTimeout(() => {
                    if (banner) banner.style.display = 'none';
                }, 3500);
            } else {
                throw new Error('Sync failed');
            }
        } catch (err) {
            if (bannerText) {
                if (lang === 'te') {
                    bannerText.innerHTML = '⚠️ <strong>సింక్ చేయడం వీలుకాలేదు.</strong> దయచేసి మీ ఇంటర్నెట్ కనెక్షన్ సరిచూసుకుని మళ్లీ ప్రయత్నించండి.';
                } else if (lang === 'hi') {
                    bannerText.innerHTML = '⚠️ <strong>सिंक विफल रहा।</strong> कृपया अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।';
                } else {
                    bannerText.innerHTML = '⚠️ <strong>Unable to sync offline cache.</strong> Please check your internet connection and try again.';
                }
            }
        } finally {
            if (refreshBtn) {
                refreshBtn.disabled = false;
                refreshBtn.innerHTML = window.t ? window.t('offlineSyncBtn') : `🔄 ${lang === 'te' ? 'రీఫ్రెష్ & సింక్' : (lang === 'hi' ? 'रीफ़्रेश एवं सिंक' : 'Refresh & Sync')}`;
            }
        }
    }

    async function checkNetworkAndSync() {
        if (navigator.onLine) {
            await forceSyncOfflineCache();
        } else {
            updateNetworkBanner();
        }
    }

    window.updateNetworkBanner = updateNetworkBanner;
    window.forceSyncOfflineCache = forceSyncOfflineCache;
    window.checkNetworkAndSync = checkNetworkAndSync;

    window.addEventListener('online', checkNetworkAndSync);
    window.addEventListener('offline', updateNetworkBanner);
    window.addEventListener('load', updateNetworkBanner);
})(window, document);
