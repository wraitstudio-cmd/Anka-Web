function createLimitPanel() {
    if (document.getElementById('limit-panel')) return;

    const styles = `
    <style>
        #limit-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 100000; }
        #limit-panel { display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.96); width: min(420px, calc(100vw - 32px)); max-height: 90vh; overflow: auto; background: var(--panel, #18181b); color: var(--text, #f4f4f5); border-radius: 12px; box-shadow: var(--shadow-pop, 0 30px 70px rgba(0,0,0,0.5)); z-index: 100001; border: 1px solid var(--border, #27272a); font-family: var(--font, system-ui, sans-serif); padding: 24px; transition: transform 0.16s ease, opacity 0.16s ease; opacity: 0; }
        .limit-item { margin-bottom: 20px; }
        .limit-item label { display: block; margin-bottom: 10px; font-size: 14px; color: var(--text-secondary, #a1a1aa); }
        .limit-slider { width: 100%; height: 6px; background: var(--hover, #27272a); border-radius: 3px; appearance: none; outline: none; accent-color: var(--accent, #ff4757); }
        .limit-slider::-webkit-slider-thumb { appearance: none; width: 20px; height: 20px; background: var(--accent, #ff4757); border: 2px solid var(--panel, #18181b); border-radius: 50%; cursor: pointer; }
        .l-btn-act { width: 100%; min-height: 48px; background: var(--accent, #ff4757); border: none; padding: 12px; border-radius: 8px; cursor: pointer; font-weight: bold; color: #fff; font-size: 15px; touch-action: manipulation; }
        #limit-panel h2 { color: var(--accent, #ff4757) !important; }
        #limit-panel button[onclick="toggleLimit()"] { color: var(--text-secondary, #a1a1aa) !important; min-width: 40px; min-height: 40px; touch-action: manipulation; }
        #limit-panel span { color: var(--accent, #ff4757) !important; }
    </style>`;

    document.head.insertAdjacentHTML('beforeend', styles);

    const html = `
    <div id="limit-overlay" onclick="toggleLimit()"></div>
    <div id="limit-panel">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:24px;">
            <h2 style="margin:0; font-size:20px;">Performans Yöneticisi</h2>
            <button onclick="toggleLimit()" style="background:none; border:none; cursor:pointer; font-size:20px;">✕</button>
        </div>
        <div class="limit-item">
            <label for="limit-tabs">En fazla sekme: <span id="limit-tabs-val">10</span></label>
            <input id="limit-tabs" type="range" class="limit-slider" min="1" max="30" step="1" oninput="updateLimitValue('limit-tabs-val', this.value)">
        </div>
        <div class="limit-item">
            <label for="limit-live-tabs">Canlı tutulacak sekme: <span id="limit-live-tabs-val">10</span></label>
            <input id="limit-live-tabs" type="range" class="limit-slider" min="1" max="30" step="1" oninput="updateLimitValue('limit-live-tabs-val', this.value)">
        </div>
        <div class="limit-item">
            <label for="limit-sleep">Boşta sekmeyi uyut: <span id="limit-sleep-val">20 dk</span></label>
            <input id="limit-sleep" type="range" class="limit-slider" min="0" max="60" step="5" oninput="updateLimitValue('limit-sleep-val', this.value, ' dk', true)">
        </div>
        <div class="limit-item">
            <label for="limit-cache">Bellek önbelleği sınırı: <span id="limit-cache-val">500 MB</span></label>
            <input id="limit-cache" type="range" class="limit-slider" min="100" max="5000" step="100" oninput="updateLimitValue('limit-cache-val', this.value, ' MB')">
        </div>
        <button class="l-btn-act" onclick="applyLimits()">Ayarları Uygula</button>
    </div>`;

    document.body.insertAdjacentHTML('beforeend', html);
    if (window.AnkaWindowUtils) {
        const panel = document.getElementById('limit-panel');
        const overlay = document.getElementById('limit-overlay');
        window.AnkaWindowUtils.register('performance', {
            panel,
            overlay,
            group: 'modal',
            isOpen: () => panel.dataset.ankaOpen === 'true',
            close: () => { if (panel.dataset.ankaOpen === 'true') toggleLimit(); },
            dismissOnEscape: true
        });
    }
}

function updateLimitValue(id, value, suffix = '', allowOff = false) {
    const label = document.getElementById(id);
    if (label) label.textContent = allowOff && Number(value) === 0 ? 'Kapalı' : value + suffix;
}

function syncLimitPanel() {
    const getValue = (key, fallback, min, max) => {
        const value = Number(localStorage.getItem('set_' + key));
        return Number.isFinite(value) && value >= min && value <= max ? value : fallback;
    };
    const tabs = document.getElementById('limit-tabs');
    const liveTabs = document.getElementById('limit-live-tabs');
    const sleep = document.getElementById('limit-sleep');
    const cache = document.getElementById('limit-cache');
    if (!tabs || !liveTabs || !sleep || !cache) return;
    const lowEnd = !!(window.ANKA_ENV && window.ANKA_ENV.lowEnd) ||
        (navigator.deviceMemory || 8) <= 4 ||
        (navigator.hardwareConcurrency || 4) <= 2;
    tabs.value = getValue('max-tabs', lowEnd ? 8 : 10, 1, 30);
    liveTabs.value = getValue('max-live-tabs', lowEnd ? 4 : 8, 1, 30);
    sleep.value = getValue('tab-sleep-minutes', lowEnd ? 5 : 20, 0, 60);
    cache.value = getValue('cache-size-limit', 500, 100, 5000);
    updateLimitValue('limit-tabs-val', tabs.value);
    updateLimitValue('limit-live-tabs-val', liveTabs.value);
    updateLimitValue('limit-sleep-val', sleep.value, ' dk', true);
    updateLimitValue('limit-cache-val', cache.value, ' MB');
}

function showLimitToast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
}

function toggleLimit() {
    createLimitPanel();
    const p = document.getElementById('limit-panel'), o = document.getElementById('limit-overlay');
    syncLimitPanel();
    if (p.dataset.ankaOpen === 'true') {
        p.dataset.ankaOpen = 'false';
        if (window.AnkaWindowUtils) window.AnkaWindowUtils.deactivate('performance');
        p.style.transform = 'translate(-50%, -50%) scale(0.96)'; p.style.opacity = '0';
        o.style.display = 'none';
        setTimeout(() => { if (p.style.opacity === '0') p.style.display = 'none'; }, 180);
    } else {
        p.dataset.ankaOpen = 'true';
        p.style.display = 'block'; o.style.display = 'block';
        if (window.AnkaWindowUtils) window.AnkaWindowUtils.activate('performance');
        requestAnimationFrame(() => { p.style.transform = 'translate(-50%, -50%) scale(1)'; p.style.opacity = '1'; });
    }
}

async function applyLimits() {
    try {
        const getNumVal = (elementId, min, max, defaultVal) => {
            const el = document.getElementById(elementId);
            if (!el) return defaultVal;
            const val = parseInt(el.value, 10);
            if (isNaN(val)) return defaultVal;
            return Math.max(min, Math.min(max, val));
        };

        const values = {
            'max-tabs': getNumVal('limit-tabs', 1, 30, 10),
            'max-live-tabs': getNumVal('limit-live-tabs', 1, 30, 8),
            'tab-sleep-minutes': getNumVal('limit-sleep', 0, 60, 20),
            'cache-size-limit': getNumVal('limit-cache', 100, 5000, 500)
        };

        const isPrivate = !!(window.ANKA_ENV && window.ANKA_ENV.isPrivate);
        const profileScoped = !!window.ANKA_PROFILE_STORAGE_SCOPED;
        const shouldPersist = !!(window.ANKA_ENV && window.ANKA_ENV.isElectron) &&
            !isPrivate && !profileScoped;
        let ipc = null;
        if (shouldPersist) {
            try { ipc = window.require('electron').ipcRenderer; }
            catch (err) { throw new Error('Ayar kaydetme bağlantısı başlatılamadı.'); }
            if (!ipc || typeof ipc.invoke !== 'function') throw new Error('Ayar kaydetme bağlantısı kullanılamıyor.');
        }
        const pendingSaves = [];
        for (const [id, value] of Object.entries(values)) {
            const stringVal = String(value);
            localStorage.setItem('set_' + id, stringVal);
            if (ipc) {
                pendingSaves.push(ipc.invoke('save-app-setting:commit', { id, val: stringVal }).then((result) => {
                    if (!result || !result.ok) throw new Error('Ayar kaydedilemedi: ' + id);
                }));
            }
        }

        if (typeof window.__ankaApplyLimits === 'function') window.__ankaApplyLimits();
        await Promise.all(pendingSaves);

        if (typeof showLimitToast === 'function') {
            showLimitToast('Performans limitleri anında uygulandı.');
        }

        if (typeof toggleLimit === 'function') {
            toggleLimit();
        }

    } catch (err) {
        console.error('Performans limitleri uygulanamadı:', err);
        if (typeof showLimitToast === 'function') {
            showLimitToast(err && err.message ? err.message : 'Performans limitleri uygulanamadı.');
        }
    }
}