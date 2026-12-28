(function () {
    'use strict';

    const SETTINGS_KEY = 'shujia-reading';
    const PROGRESS_KEY = 'shujia-progress';

    const getStorage = (key) => {
        try {
            const val = localStorage.getItem(key);
            return val ? JSON.parse(val) : null;
        } catch (e) {
            return null;
        }
    };

    const setStorage = (key, val) => {
        try {
            localStorage.setItem(key, JSON.stringify(val));
        } catch (e) {}
    };

    const normalizePath = (path) => path ? path.replace(/\/$/, '') : '';

    /**
     * 1. Reading Settings
     */
    const initSettings = () => {
        try {
            const saved = getStorage(SETTINGS_KEY) || {};
            const cycle = ['paper', 'white', 'night'];
            const settings = {
                theme: cycle.includes(saved.theme) ? saved.theme : 'paper',
                font: saved.font === 'sans' ? 'sans' : 'serif',
                size: Number.isFinite(saved.size) ? Math.max(1, Math.min(1.375, saved.size)) : 1.125
            };

            const applySettings = () => {
                const doc = document.documentElement;
                doc.dataset.theme = settings.theme;
                doc.dataset.font = settings.font;
                doc.style.setProperty('--reading-size', settings.size + 'rem');

                const themeBtn = document.querySelector('.js-theme-cycle');
                if (themeBtn) {
                    const labels = { paper: '纸白', white: '纯白', night: '夜间' };
                    themeBtn.textContent = labels[settings.theme] || '纸白';
                }

                const fontBtn = document.querySelector('.js-font-toggle');
                if (fontBtn) {
                    fontBtn.textContent = settings.font === 'serif' ? '宋体' : '黑体';
                }
            };

            applySettings();

            document.addEventListener('click', (e) => {
                const dec = e.target.closest('.js-font-dec');
                const inc = e.target.closest('.js-font-inc');
                const theme = e.target.closest('.js-theme-cycle');
                const font = e.target.closest('.js-font-toggle');

                if (dec) {
                    settings.size = Math.max(1, settings.size - 0.0625);
                } else if (inc) {
                    settings.size = Math.min(1.375, settings.size + 0.0625);
                } else if (theme) {
                    const idx = cycle.indexOf(settings.theme);
                    settings.theme = cycle[(idx + 1) % cycle.length];
                } else if (font) {
                    settings.font = settings.font === 'serif' ? 'sans' : 'serif';
                } else {
                    return;
                }
                applySettings();
                setStorage(SETTINGS_KEY, settings);
            });
        } catch (err) {}
    };

    /**
     * 2. Chapter Logic & Progress Saving
     */
    const initChapters = () => {
        try {
            const post = document.querySelector('article.post');
            if (!post) return;

            const bookSlug = post.dataset.bookSlug;
            const chapterDataEl = document.getElementById('chapter-data');
            if (!bookSlug || !bookSlug.startsWith('book-') || !chapterDataEl) return;

            let chapters = [];
            const rawContent = chapterDataEl.textContent.trim();
            
            if (rawContent.startsWith('[')) {
                try {
                    const parsed = JSON.parse(rawContent);
                    chapters = parsed.map(item => typeof item === 'string' ? item : item.url);
                } catch (e) { chapters = []; }
            } else {
                chapters = rawContent.split('\n').map(line => line.trim()).filter(line => line.length > 0);
            }

            if (chapters.length === 0) return;

            const currentPath = normalizePath(window.location.pathname);
            const currentIndex = chapters.findIndex(url => normalizePath(new URL(url, window.location.origin).pathname) === currentPath);

            if (currentIndex === -1) return;

            // Update Nav
            const breadcrumb = document.querySelector('.chapter-breadcrumb');
            const nav = document.querySelector('.chapter-nav');
            if (breadcrumb) breadcrumb.hidden = false;
            if (nav) {
                nav.hidden = false;
                const prevBtn = nav.querySelector('.js-prev-chapter');
                const nextBtn = nav.querySelector('.js-next-chapter');
                const indexBtn = nav.querySelector('.js-chapter-index');

                const setupLink = (btn, url) => {
                    if (btn) {
                        if (url) {
                            btn.href = url;
                            btn.classList.remove('is-disabled');
                            btn.removeAttribute('aria-disabled');
                        } else {
                            btn.removeAttribute('href');
                            btn.classList.add('is-disabled');
                            btn.setAttribute('aria-disabled', 'true');
                        }
                    }
                };

                setupLink(prevBtn, chapters[currentIndex - 1]);
                setupLink(nextBtn, chapters[currentIndex + 1]);
                if (indexBtn) indexBtn.href = post.dataset.bookUrl || '#';
            }

            // Save Progress
            const saveProgress = () => {
                const saved = getStorage(PROGRESS_KEY);
                const allProgress = saved && typeof saved === 'object' && !Array.isArray(saved)
                    ? saved : {};
                allProgress[bookSlug] = {
                    url: window.location.pathname,
                    title: document.title,
                    index: currentIndex,
                    total: chapters.length,
                    scrollY: window.scrollY,
                    updatedAt: Date.now()
                };
                setStorage(PROGRESS_KEY, allProgress);
            };

            // Restore scroll if #continue
            if (window.location.hash === '#continue') {
                const allProgress = getStorage(PROGRESS_KEY) || {};
                const p = allProgress[bookSlug];
                if (p && p.url === window.location.pathname && p.scrollY > 0) {
                    window.scrollTo(0, p.scrollY);
                }
            }

            saveProgress();

            let saveTimer = null;
            const flushProgress = () => {
                if (saveTimer === null) return;
                window.clearTimeout(saveTimer);
                saveTimer = null;
                saveProgress();
            };

            window.addEventListener('scroll', () => {
                if (saveTimer === null) {
                    saveTimer = window.setTimeout(flushProgress, 250);
                }
            }, { passive: true });
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) flushProgress();
            });
            window.addEventListener('pagehide', flushProgress);

        } catch (err) {}
    };

    /**
     * 3. Continue Reading & Chapter List State
     */
    const initBookLists = () => {
        try {
            const allProgress = getStorage(PROGRESS_KEY) || {};

            // Continue buttons
            document.querySelectorAll('.js-continue').forEach(btn => {
                const slug = btn.dataset.bookSlug;
                const p = allProgress[slug];
                if (p && p.url) {
                    btn.href = p.url + '#continue';
                    btn.hidden = false;
                    btn.style.display = 'inline-flex';
                } else {
                    btn.hidden = true;
                    btn.style.display = 'none';
                }
            });

            // Start reading buttons
            document.querySelectorAll('.js-start-reading').forEach(btn => {
                const container = btn.closest('.book-card, .tag-header, .post-content') || document;
                const firstChapter = container.querySelector('.js-chapter[data-url]');
                if (firstChapter) {
                    btn.href = firstChapter.dataset.url;
                    btn.hidden = false;
                } else {
                    btn.hidden = true;
                    btn.style.display = 'none';
                }
            });

            // Chapter list decoration
            document.querySelectorAll('.chapter-list').forEach(list => {
                const slugElement = list.closest('[data-book-slug]');
                const slug = slugElement ? slugElement.dataset.bookSlug : null;
                if (!slug || !allProgress[slug]) return;

                const p = allProgress[slug];
                const savedUrl = normalizePath(p.url);
                const items = Array.from(list.querySelectorAll('.js-chapter'));
                
                let currentFoundIndex = -1;

                items.forEach((li, idx) => {
                    const liUrl = normalizePath(new URL(li.dataset.url, window.location.origin).pathname);
                    if (liUrl === savedUrl) {
                        li.classList.add('is-current');
                        currentFoundIndex = idx;
                    }
                });

                if (currentFoundIndex !== -1) {
                    items.forEach((li, idx) => {
                        if (idx < currentFoundIndex) {
                            li.classList.add('is-read');
                        }
                    });
                }
            });
        } catch (err) {}
    };

    /**
     * 4. Bottom Nav Active State
     */
    const initBottomNav = () => {
        try {
            const path = normalizePath(window.location.pathname);
            document.querySelectorAll('.bottom-nav-item').forEach((a) => {
                const target = normalizePath(a.pathname);
                const active = a.hasAttribute('data-home')
                    ? path.replace(/\/page\/\d+$/, '') === target
                    : path === target || path.startsWith(target + '/');
                a.classList.toggle('is-active', active);
                if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
            });
            const detectToolbar = () => {
                const found = document.body.querySelector('[id*="admin-toolbar"], [class*="admin-toolbar"], [id*="gh-admin"], [class*="gh-admin"]');
                document.body.classList.toggle('has-admin-toolbar', !!found);
            };
            detectToolbar();
            new MutationObserver(detectToolbar).observe(document.body, { childList: true, subtree: true });
        } catch (err) {}
    };

    /**
     * 5. Reading Progress Bar
     */
    const initProgressBar = () => {
        try {
            const bar = document.querySelector('.reading-progress-bar');
            const content = document.querySelector('.post-content');
            if (!bar || !content || bar.dataset.tracking === 'true') return;
            bar.dataset.tracking = 'true';

            const header = document.querySelector('.site-header');
            const bottomNav = document.querySelector('.bottom-nav');

            let ticking = false;
            const updateBar = () => {
                ticking = false;
                const rect = content.getBoundingClientRect();
                const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
                const navRect = bottomNav ? bottomNav.getBoundingClientRect() : null;
                const bottom = navRect && navRect.height > 0
                    ? Math.min(window.innerHeight, navRect.top)
                    : window.innerHeight;
                const visibleHeight = Math.max(0, bottom - top);
                const distance = rect.height - visibleHeight;

                let ratio = 0;
                if (rect.height > 0 && visibleHeight > 0) {
                    ratio = distance > 0
                        ? (top - rect.top) / distance
                        : (rect.bottom <= bottom ? 1 : 0);
                }

                bar.style.width = Math.max(0, Math.min(1, ratio)) * 100 + '%';
            };

            const queueUpdate = () => {
                if (ticking) return;
                ticking = true;
                window.requestAnimationFrame(updateBar);
            };

            window.addEventListener('scroll', queueUpdate, { passive: true });
            window.addEventListener('resize', queueUpdate);
            window.addEventListener('load', queueUpdate, { once: true });
            window.addEventListener('pageshow', queueUpdate);

            if (typeof ResizeObserver === 'function') {
                const observer = new ResizeObserver(queueUpdate);
                observer.observe(content);
                const article = content.closest('article');
                if (article) observer.observe(article);
            }

            updateBar();
        } catch (err) {}
    };

    /**
     * 6. External Links
     */
    const initExternalLinks = () => {
        try {
            document.querySelectorAll('.gh-content a[href], .post-feature-image a[href]').forEach(link => {
                if (!(link instanceof HTMLAnchorElement)) return;

                const isWebLink = link.protocol === 'http:' || link.protocol === 'https:';
                const external = isWebLink && link.origin !== window.location.origin;

                if (external && link.closest('.post-content')
                    && !link.hasAttribute('target') && !link.hasAttribute('download')) {
                    link.target = '_blank';
                }

                if (link.target.toLowerCase() === '_blank') {
                    link.relList.remove('opener');
                    link.relList.add('noopener');
                    if (external) link.relList.add('noreferrer');
                }
            });
        } catch (err) {}
    };

    const initSharing = () => {
        const group = document.querySelector('article.post > .post-footer > .post-share');
        if (!group || group.dataset.bound === 'true') return;

        const field = group.querySelector('.post-share-url');
        const copy = group.querySelector('.js-copy-link');
        const share = group.querySelector('.js-share');
        const status = group.querySelector('.post-share-status');
        if (!field || !field.value || !copy || !share || !status) return;

        group.dataset.bound = 'true';
        const url = field.value;

        const manualCopy = () => {
            field.focus();
            field.select();
            status.textContent = group.dataset.manual;
        };

        field.addEventListener('click', () => field.select());

        copy.addEventListener('click', async () => {
            status.textContent = '';
            try {
                if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
                    manualCopy();
                    return;
                }
                await navigator.clipboard.writeText(url);
                status.textContent = group.dataset.copied;
            } catch (err) {
                manualCopy();
            }
        });
        copy.hidden = false;

        if (typeof navigator.share !== 'function') return;

        share.addEventListener('click', async () => {
            status.textContent = '';
            try {
                await navigator.share({ title: document.title, url });
            } catch (err) {
                if (!err || err.name !== 'AbortError') manualCopy();
            }
        });
        share.hidden = false;
    };

    // Run
    initSharing();
    initSettings();
    initChapters();
    initBookLists();
    initBottomNav();
    initProgressBar();
    initExternalLinks();

    const initThemeColor = () => {
        if (!document.head || document.head.querySelector('meta[name="theme-color" i]')) return;

        const root = document.documentElement;
        const meta = document.createElement('meta');
        meta.name = 'theme-color';

        const syncColor = () => {
            const color = window.getComputedStyle(root).getPropertyValue('--bg').trim();
            if (color && meta.content !== color) meta.content = color;
        };

        syncColor();
        if (!meta.content) return;
        document.head.appendChild(meta);

        if (typeof MutationObserver === 'function') {
            new MutationObserver(syncColor).observe(root, {
                attributes: true,
                attributeFilter: ['data-theme']
            });
        }
    };

    initThemeColor();

})();
