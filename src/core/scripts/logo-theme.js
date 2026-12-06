(function () {
    'use strict';
    if (window.__ankaLogoThemeLoaded) return;
    window.__ankaLogoThemeLoaded = true;

    function resolveIconsBase() {
        try {
            const list = document.querySelectorAll('script[src*="logo-theme"]');
            const s = list[list.length - 1];
            if (s && s.src) {
                return new URL('../../icons/', s.src).href;
            }
        } catch (e) {}
        return new URL('../icons/', document.baseURI).href;
    }

    const ICONS_BASE = resolveIconsBase();
    const LOGO_NORMAL = ICONS_BASE + 'dark-logo.png';
    const LOGO_LIGHT = ICONS_BASE + 'main-logo.png';
    const LOGO_FALLBACK = ICONS_BASE + 'logo.ico';
    const LOGO_FILE_RE = /\/(?:dark-logo|main-logo)\.png$/i;

    function isLight() {
        const html = document.documentElement;
        const body = document.body;
        if ((html && html.classList.contains('light-theme')) ||
            (body && body.classList.contains('light-theme')) ||
            (html && html.dataset.themePreset === 'light')) return true;
        if (html && html.dataset.themePreset === 'dark') return false;
        try {
            const preset = localStorage.getItem('set_theme-preset');
            if (preset) {
                if (preset === 'light') return true;
                if (preset !== 'system') return false;
            } else {
                const legacy = localStorage.getItem('set_dark-mode');
                if (legacy === 'false') return true;
                if (legacy === 'true') return false;
            }
        } catch (error) {}
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches);
    }

    function currentLogo() {
        return isLight() ? LOGO_LIGHT : LOGO_NORMAL;
    }

    window.ankaGetLogo = currentLogo;
    window.ankaLogoNormal = LOGO_NORMAL;
    window.ankaLogoLight = LOGO_LIGHT;
    window.ankaLogoMain = LOGO_LIGHT;

    function updateCssVar() {
        document.documentElement.style.setProperty(
            '--anka-logo-url',
            'url("' + currentLogo() + '")'
        );
    }

    function logoVariant(src, name) {
        try {
            const url = new URL(String(src || ''), document.baseURI);
            if (url.protocol !== 'file:' && url.origin !== window.location.origin) return '';
            if (!LOGO_FILE_RE.test(url.pathname)) return '';
            url.pathname = url.pathname.replace(LOGO_FILE_RE, '/' + name);
            url.search = '';
            url.hash = '';
            return url.href;
        } catch (error) {
            return '';
        }
    }

    function swapImg(img) {
        if (!img || img.tagName !== 'IMG') return;
        if (img.dataset.ankaLogoFallback === 'true') return;
        const current = img.getAttribute('src') || '';
        let base = img.getAttribute('data-anka-logo-base');

        if (!base) {
            base = logoVariant(current, 'dark-logo.png');
            if (!base) return;
            img.setAttribute('data-anka-logo-base', base);
            img.addEventListener('error', function () {
                if (img.dataset.ankaLogoFallback === 'true') {
                    console.error('Anka Web logo yedek simgesi de yüklenemedi:', img.currentSrc || img.src);
                    return;
                }
                img.dataset.ankaLogoFallback = 'true';
                img.src = LOGO_FALLBACK;
            });
        }

        const target = isLight() ? logoVariant(base, 'main-logo.png') : base;
        if (!target) return;

        if (current !== target) {
            img.setAttribute('src', target);
        }
    }

    function swapFavicons() {
        document
            .querySelectorAll('link[rel~="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]')
            .forEach(function (link) {
                const href = link.getAttribute('href') || '';
                if (/^(data:|https?:)/i.test(href)) return;
                const marked = link.getAttribute('data-anka-logo') === 'true';
                const darkLogo = logoVariant(href, 'dark-logo.png');
                if (!marked && !darkLogo) return;
                link.setAttribute('data-anka-logo', 'true');
                link.setAttribute('href', currentLogo());
            });
    }

    function refresh() {
        updateCssVar();
        document.querySelectorAll('img').forEach(swapImg);
        swapFavicons();
    }

    function startObservers() {
        const themeObs = new MutationObserver(refresh);
        themeObs.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'data-theme-preset']
        });
        if (document.body) {
            themeObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });

            const domObs = new MutationObserver(function (mutations) {
                for (let i = 0; i < mutations.length; i++) {
                    const m = mutations[i];
                    if (m.type === 'childList') {
                        for (let j = 0; j < m.addedNodes.length; j++) {
                            const n = m.addedNodes[j];
                            if (n.nodeType !== 1) continue;
                            if (n.tagName === 'IMG') swapImg(n);
                            else if (n.querySelectorAll) n.querySelectorAll('img').forEach(swapImg);
                        }
                    } else if (m.type === 'attributes' && m.attributeName === 'src') {
                        swapImg(m.target);
                    }
                }
            });

            domObs.observe(document.body, {
                childList: true,
                subtree: true,
                attributes: true,
                attributeFilter: ['src']
            });
        }
    }

    function init() {
        refresh();
        startObservers();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.addEventListener('storage', function (e) {
        if (e.key === 'set_theme-preset') refresh();
    });

    window.addEventListener('anka-theme-changed', refresh);
    window.ankaRefreshLogos = refresh;
})();