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
            const defaults = { theme: 'paper', font: 'serif', size: 1.125 };
            let settings = getStorage(SETTINGS_KEY) || defaults;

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
                setStorage(SETTINGS_KEY, settings);
            };

            applySettings();

            document.addEventListener('click', (e) => {
                const dec = e.target.closest('.js-font-dec');
                const inc = e.target.closest('.js-font-inc');
                const theme = e.target.closest('.js-theme-cycle');
                const font = e.target.closest('.js-font-toggle');

                if (dec) {
                    settings.size = Math.max(1, settings.size - 0.0625);
                    applySettings();
                } else if (inc) {
                    settings.size = Math.min(1.375, settings.size + 0.0625);
                    applySettings();
                } else if (theme) {
                    const cycle = ['paper', 'white', 'night'];
                    let idx = cycle.indexOf(settings.theme);
                    settings.theme = cycle[(idx + 1) % cycle.length];
                    applySettings();
                } else if (font) {
                    settings.font = settings.font === 'serif' ? 'sans' : 'serif';
                    applySettings();
                }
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
                const allProgress = getStorage(PROGRESS_KEY) || {};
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

            let ticking = false;
            window.addEventListener('scroll', () => {
                if (!ticking) {
                    window.requestAnimationFrame(() => {
                        saveProgress();
                        ticking = false;
                    });
                    ticking = true;
                }
            }, { passive: true });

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
            const mark = () => {
                const path = window.location.pathname;
                const hash = window.location.hash;
                document.querySelectorAll('.bottom-nav-item').forEach((a) => {
                    const href = a.getAttribute('href') || '';
                    let active = false;
                    if (href === '/') active = (path === '/' || /^\/page\/\d+\/?$/.test(path)) && hash !== '#latest';
                    else if (href === '/#latest') active = path === '/' && hash === '#latest';
                    else if (href.startsWith('/')) active = path.startsWith(href);
                    a.classList.toggle('is-active', active);
                    if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
                });
            };
            mark();
            window.addEventListener('hashchange', mark);
            const detectToolbar = () => {
                const found = document.querySelector('[id*="admin-toolbar"], [class*="admin-toolbar"], [id*="gh-admin"], [class*="gh-admin"]');
                document.body.classList.toggle('has-admin-toolbar', !!found);
            };
            detectToolbar();
            new MutationObserver(detectToolbar).observe(document.documentElement, { childList: true, subtree: true });
        } catch (err) {}
    };

    /**
     * 5. Reading Progress Bar
     */
    const initProgressBar = () => {
        try {
            const bar = document.querySelector('.reading-progress-bar');
            const content = document.querySelector('.post-content');
            if (!bar || !content) return;

            let ticking = false;
            const updateBar = () => {
                const rect = content.getBoundingClientRect();
                const height = content.offsetHeight;
                const winH = window.innerHeight;
                const start = rect.top + window.scrollY;
                const current = window.scrollY - start;
                let progress = (current / (height - winH)) * 100;
                progress = Math.max(0, Math.min(100, progress));
                bar.style.width = progress + '%';
                ticking = false;
            };

            window.addEventListener('scroll', () => {
                if (!ticking) {
                    window.requestAnimationFrame(updateBar);
                    ticking = true;
                }
            }, { passive: true });
        } catch (err) {}
    };

    /**
     * 6. External Links
     */
    const initExternalLinks = () => {
        try {
            document.querySelectorAll('.post-content a').forEach(link => {
                if (link.hostname && link.hostname !== window.location.hostname) {
                    link.setAttribute('target', '_blank');
                    link.setAttribute('rel', 'noopener noreferrer');
                }
            });
        } catch (err) {}
    };

    // Run
    initSettings();
    initChapters();
    initBookLists();
    initBottomNav();
    initProgressBar();
    initExternalLinks();

})();
