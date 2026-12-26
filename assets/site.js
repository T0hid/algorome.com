
        // --- 1. NAVIGATION: active link on scroll ---
        const navAnchors = document.querySelectorAll('.nav-links a[href^="#"]:not(.btn-login)');
        const sectionIds = Array.from(navAnchors).map(a => a.getAttribute('href').slice(1));
        const sections = sectionIds.map(id => document.getElementById(id)).filter(Boolean);

        function setActiveLink(id) {
            navAnchors.forEach(a => a.classList.toggle('active-link', a.getAttribute('href') === '#' + id));
        }

        if ('IntersectionObserver' in window) {
            const spy = new IntersectionObserver(entries => {
                entries.forEach(entry => { if (entry.isIntersecting) setActiveLink(entry.target.id); });
            }, { rootMargin: '-45% 0px -50% 0px' });
            sections.forEach(s => spy.observe(s));
            const heroSpy = new IntersectionObserver(entries => {
                entries.forEach(entry => { if (entry.isIntersecting) setActiveLink('home'); });
            }, { rootMargin: '-45% 0px -50% 0px' });
            // Subpages have no #home hero; without this guard the whole script stops here,
            // which killed the theme switch and the mobile menu on every subpage.
            const heroEl = document.getElementById('home');
            if (heroEl) heroSpy.observe(heroEl);
        }

        // Old links like algorome.com/#products-page still land on the right section.
        if (/-page$/.test(location.hash)) {
            const target = document.getElementById(location.hash.slice(1).replace(/-page$/, ''));
            if (target) { history.replaceState(null, '', '#' + target.id); target.scrollIntoView(); }
        }

        // --- 2. COOKIE NOTICE ---
        function acceptCookies(accepted) {
            document.getElementById('cookie-banner').classList.remove('visible');
            try { localStorage.setItem('cookieConsent', accepted ? 'true' : 'false'); } catch (e) {}
        }
        setTimeout(() => {
            let stored = null;
            try { stored = localStorage.getItem('cookieConsent'); } catch (e) {}
            if (!stored) document.getElementById('cookie-banner').classList.add('visible');
        }, 1500);

        // --- 3. THEME, NAVBAR, MOBILE MENU ---
        const html = document.documentElement;
        document.getElementById('theme-toggle').addEventListener('click', () => {
            const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            html.setAttribute('data-theme', next);
            document.querySelector('meta[name="theme-color"]').setAttribute('content', next === 'dark' ? '#0e1317' : '#ffffff');
            try { localStorage.setItem('algorome-theme', next); } catch (e) {}
        });

        window.addEventListener('scroll', () => {
            document.getElementById('navbar').classList.toggle('scrolled', window.scrollY > 8);
        }, { passive: true });

        const menuBtn = document.querySelector('.mobile-menu-btn');
        const navLinksElement = document.getElementById('nav-links');
        function setMenu(open) {
            navLinksElement.classList.toggle('active', open);
            menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
            menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        }
        menuBtn.addEventListener('click', () => setMenu(!navLinksElement.classList.contains('active')));
        navAnchors.forEach(a => a.addEventListener('click', () => setMenu(false)));

        // --- 4. AUTH (Netlify Identity) ---
        // Accounts stay in the Netlify project even though the pages are hosted elsewhere,
        // so the login service needs its full address.
        const IDENTITY_URL = 'https://algoromegithub.netlify.app/.netlify/identity';
        const FORMSUBMIT_URL = 'https://formsubmit.co/ajax/tohidgasemnejad@gmail.com';

        let currentUser = null;
        let pendingAppUrl = null;

        // The widget starts itself on DOMContentLoaded with the default address, and later
        // init() calls are ignored. This must run before then, so it is called at the end
        // of this file and not from an event.
        function startAuth() {
            if (typeof netlifyIdentity === 'undefined') {
                console.error('Netlify Identity widget failed to load.');
                return;
            }

            netlifyIdentity.on('init', user => {
                currentUser = user;
                refreshNavUser();
            });

            netlifyIdentity.on('login', user => {
                currentUser = user;
                netlifyIdentity.close();
                refreshNavUser();
                closeAuthModal();
                // If they logged in by clicking Launch app, send them to that app
                if (pendingAppUrl) {
                    const launchUrl = pendingAppUrl;
                    pendingAppUrl = null;
                    setTimeout(() => window.open(launchUrl, '_blank'), 300);
                }
            });

            netlifyIdentity.on('logout', () => {
                currentUser = null;
                refreshNavUser();
            });

            // Init: also handles email confirmation links automatically
            netlifyIdentity.init({ logo: false, APIUrl: IDENTITY_URL });
        }

        // Close user dropdown when clicking outside
        document.addEventListener('click', (e) => {
            const wrap = document.getElementById('nav-user-wrap');
            if (wrap && !wrap.contains(e.target)) {
                document.getElementById('nav-user-menu').classList.remove('open');
            }
        });

        // Close the modal and menus with Escape
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            closeAuthModal();
            document.getElementById('nav-user-menu').classList.remove('open');
            setMenu(false);
        });

        const PORTAL_ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>';

        function refreshNavUser() {
            const link = document.getElementById('nav-portal-link');
            if (currentUser && currentUser.confirmed_at) {
                const meta = currentUser.user_metadata || {};
                const name = (meta.full_name || currentUser.email || '').trim();
                const initials = name.split(/\s+/).map(n => n[0] || '').join('').toUpperCase().slice(0, 2);
                const firstName = name.split(' ')[0];
                link.textContent = '';
                const avatar = document.createElement('span');
                avatar.className = 'nav-avatar';
                avatar.textContent = initials;
                const label = document.createElement('span');
                label.textContent = firstName;
                link.append(avatar, label);
                if (currentUser.email) {
                    document.getElementById('nav-user-email').textContent = currentUser.email;
                }
            } else {
                link.innerHTML = PORTAL_ICON + '<span>Portal</span>';
            }
        }

        function handlePortalClick(e) {
            e.preventDefault();
            if (currentUser && currentUser.confirmed_at) {
                document.getElementById('nav-user-menu').classList.toggle('open');
            } else {
                pendingAppUrl = null;
                setMenu(false);
                openAuthModal('login');
            }
        }

        function handleLogout() {
            document.getElementById('nav-user-menu').classList.remove('open');
            currentUser = null;
            refreshNavUser();
            try {
                if (typeof netlifyIdentity !== 'undefined') {
                    netlifyIdentity.logout();
                }
            } catch (e) {
                console.warn('Logout error:', e);
            }
            // Clear any stored tokens
            try {
                Object.keys(localStorage).forEach(k => {
                    if (k.startsWith('gotrue-') || k.includes('netlify')) localStorage.removeItem(k);
                });
            } catch (e) {}
        }

        function launchApp(url) {
            document.getElementById('nav-user-menu').classList.remove('open');
            window.open(url, '_blank');
        }

        // Called by the "Launch app" buttons in Products
        function openPortalModal(url) {
            if (currentUser && currentUser.confirmed_at) {
                window.open(url, '_blank');
            } else {
                pendingAppUrl = url;
                openAuthModal('login');
            }
        }

        // ---- Auth modal ----
        function openAuthModal(tab) {
            resetAuthModal();
            switchTab(tab || 'login');
            document.getElementById('auth-overlay').classList.add('active');
            setTimeout(() => {
                const first = document.querySelector('.auth-panel.active input');
                if (first) first.focus();
            }, 60);
        }

        function closeAuthModal() {
            document.getElementById('auth-overlay').classList.remove('active');
        }

        document.getElementById('auth-overlay').addEventListener('click', function(e) {
            if (e.target === this) closeAuthModal();
        });

        function switchTab(tab) {
            document.querySelectorAll('.auth-tab').forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
            document.querySelectorAll('.auth-panel').forEach(p => p.classList.remove('active'));
            const activeTab = document.getElementById('tab-' + tab);
            activeTab.classList.add('active');
            activeTab.setAttribute('aria-selected', 'true');
            document.getElementById('panel-' + tab).classList.add('active');
        }

        function resetAuthModal() {
            document.getElementById('signup-form-view').style.display = 'block';
            document.getElementById('signup-email-sent').style.display = 'none';
            ['su-name','su-email','su-password','su-password2'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            showMsg('su-msg', '', '');
            setLoading('su-btn', false);
            ['li-email','li-password'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.value = '';
            });
            showMsg('li-msg', '', '');
            setLoading('li-btn', false);
        }

        function showMsg(id, type, text) {
            const el = document.getElementById(id);
            el.className = 'auth-msg' + (type ? ' ' + type : '');
            el.textContent = text;
            el.style.display = text ? 'block' : 'none';
        }

        function setLoading(btnId, loading) {
            const btn = document.getElementById(btnId);
            if (loading) { btn.classList.add('loading'); btn.disabled = true; }
            else { btn.classList.remove('loading'); btn.disabled = false; }
        }

        function togglePw(inputId, btn) {
            const input = document.getElementById(inputId);
            input.type = input.type === 'password' ? 'text' : 'password';
            btn.style.color = input.type === 'text' ? 'var(--accent)' : '';
            btn.setAttribute('aria-label', input.type === 'text' ? 'Hide password' : 'Show password');
        }

        async function handleSignUp() {
            const name  = document.getElementById('su-name').value.trim();
            const email = document.getElementById('su-email').value.trim();
            const pw    = document.getElementById('su-password').value;
            const pw2   = document.getElementById('su-password2').value;

            showMsg('su-msg', '', '');
            if (!name || !email || !pw) { showMsg('su-msg', 'error', 'Please fill in all fields.'); return; }
            if (pw.length < 8) { showMsg('su-msg', 'error', 'Password must be at least 8 characters.'); return; }
            if (pw !== pw2) { showMsg('su-msg', 'error', 'Passwords do not match.'); return; }

            setLoading('su-btn', true);
            try {
                await netlifyIdentity.gotrue.signup(email, pw, { full_name: name });

                // Notify you of new registration
                fetch(FORMSUBMIT_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({ _subject: 'New Algorome Portal Sign-Up', name, email, note: 'New account created.' })
                }).catch(() => {});

                // Log the new user straight in (requires email confirmation to be
                // disabled in Netlify: Identity > Registration > Email confirmation = not required)
                const user = await netlifyIdentity.gotrue.login(email, pw, true);

                if (!user.confirmed_at) {
                    // Safety net: this only happens if email confirmation is still
                    // Required in Netlify. Send them to sign in rather than dead-ending.
                    showMsg('su-msg', 'info', 'Account created. Please sign in.');
                    setLoading('su-btn', false);
                    setTimeout(() => switchTab('login'), 1200);
                    return;
                }

                currentUser = user;
                refreshNavUser();
                setLoading('su-btn', false);
                closeAuthModal();
                if (pendingAppUrl) {
                    const launchUrl = pendingAppUrl;
                    pendingAppUrl = null;
                    setTimeout(() => window.open(launchUrl, '_blank'), 300);
                }

            } catch (err) {
                let msg = 'Sign-up failed. Please try again.';
                try { const j = await err.json(); msg = j.msg || msg; } catch (_) { msg = err.message || msg; }
                if (msg.toLowerCase().includes('already registered')) {
                    showMsg('su-msg', 'info', 'Email already registered. Please sign in.');
                    setTimeout(() => switchTab('login'), 1800);
                } else {
                    showMsg('su-msg', 'error', msg);
                }
                setLoading('su-btn', false);
            }
        }

        async function handleSignIn() {
            const email = document.getElementById('li-email').value.trim();
            const pw    = document.getElementById('li-password').value;

            showMsg('li-msg', '', '');
            if (!email || !pw) { showMsg('li-msg', 'error', 'Please enter your email and password.'); return; }

            setLoading('li-btn', true);
            try {
                const user = await netlifyIdentity.gotrue.login(email, pw, true);

                if (!user.confirmed_at) {
                    showMsg('li-msg', 'info', 'Please verify your email first. Check your inbox for the confirmation link.');
                    setLoading('li-btn', false);
                    return;
                }

                currentUser = user;
                refreshNavUser();
                closeAuthModal();
                if (pendingAppUrl) {
                    const launchUrl = pendingAppUrl;
                    pendingAppUrl = null;
                    setTimeout(() => window.open(launchUrl, '_blank'), 300);
                }

            } catch (err) {
                let msg = 'Sign-in failed. Please try again.';
                try { const j = await err.json(); msg = j.msg || msg; } catch (_) { msg = err.message || msg; }
                if (msg.toLowerCase().includes('invalid') || msg.toLowerCase().includes('credentials') || msg.toLowerCase().includes('password')) {
                    showMsg('li-msg', 'error', 'Incorrect email or password.');
                } else {
                    showMsg('li-msg', 'error', msg);
                }
                setLoading('li-btn', false);
            }
        }

        async function handleForgotPassword(e) {
            e.preventDefault();
            const email = document.getElementById('li-email').value.trim();
            if (!email) { showMsg('li-msg', 'error', 'Enter your email address above first.'); return; }
            try {
                await netlifyIdentity.gotrue.requestPasswordRecovery(email);
                showMsg('li-msg', 'success', 'Password reset email sent. Check your inbox.');
            } catch (_) {
                showMsg('li-msg', 'error', 'Could not send reset email. Please check the address.');
            }
        }

        // Enter submits the active auth form
        document.getElementById('auth-box').addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' || e.target.tagName !== 'INPUT') return;
            e.preventDefault();
            if (e.target.closest('#panel-signup')) handleSignUp(); else handleSignIn();
        });

        // --- 5. CONTACT FORM (AJAX) ---
        async function submitContactForm() {
            const name      = document.getElementById('contact-name').value.trim();
            const email     = document.getElementById('contact-email').value.trim();
            const message   = document.getElementById('contact-message').value.trim();
            const feedback  = document.getElementById('contact-feedback');
            const btn       = document.getElementById('contact-submit-btn');

            feedback.style.display = 'none';
            feedback.className = 'contact-feedback';

            if (!name || !email || !message) {
                feedback.textContent = 'Please fill in all fields before submitting.';
                feedback.classList.add('error');
                feedback.style.display = 'block';
                return;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                feedback.textContent = 'Please enter a valid email address.';
                feedback.classList.add('error');
                feedback.style.display = 'block';
                return;
            }

            btn.textContent = 'Sending...';
            btn.disabled = true;

            try {
                const res = await fetch(FORMSUBMIT_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({
                        _subject: 'New Inquiry from Algorome Website',
                        name, email, message,
                        department: (document.getElementById('contact-dept') || { value: '' }).value
                    })
                });
                const data = await res.json();
                if (data.success === 'true' || data.success === true) {
                    feedback.textContent = 'Message sent. We will be in touch shortly.';
                    feedback.classList.add('success');
                    document.getElementById('contact-name').value = '';
                    document.getElementById('contact-email').value = '';
                    document.getElementById('contact-message').value = '';
                } else {
                    throw new Error('non-success');
                }
            } catch (_) {
                feedback.textContent = 'Something went wrong. Please email us directly at tohidgasemnejad@gmail.com';
                feedback.classList.add('error');
            }

            feedback.style.display = 'block';
            btn.textContent = 'Submit inquiry';
            btn.disabled = false;
        }
    
;

        // Hero tool switcher. Cycles on its own until the visitor picks a tool,
        // then stays where they put it.
        (function () {
            var tabs = Array.prototype.slice.call(document.querySelectorAll('.hero-switch [role=tab]'));
            if (!tabs.length) return;
            var host = document.getElementById('hero-host');
            var hosts = ['severity.algorome.com', 'finder.algorome.com', 'fetal.algorome.com'];
            var i = 0, timer = null;

            function show(n, focus) {
                i = n;
                tabs.forEach(function (t, k) {
                    var on = k === n;
                    t.setAttribute('aria-selected', on ? 'true' : 'false');
                    t.tabIndex = on ? 0 : -1;
                    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
                });
                if (host) host.textContent = hosts[n];
                if (focus) tabs[n].focus();
            }
            function stop() { if (timer) { clearInterval(timer); timer = null; } }

            tabs.forEach(function (t, k) {
                t.addEventListener('click', function () { stop(); show(k); });
                t.addEventListener('keydown', function (e) {
                    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                    if (!d) return;
                    e.preventDefault(); stop();
                    show((k + d + tabs.length) % tabs.length, true);
                });
            });

            if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                timer = setInterval(function () { show((i + 1) % tabs.length); }, 6000);
            }
        })();

        // Clinical path. Auto-advances, but hovering or focusing a step pins it.
        (function () {
            var wrap = document.querySelector('.path-wrap');
            if (!wrap) return;
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

            var nodes = wrap.querySelectorAll('.path-g');
            var steps = wrap.querySelectorAll('.path-step');
            var caps  = wrap.querySelectorAll('.path-cap-item');
            if (!nodes.length || !caps.length) return;

            wrap.classList.add('js-path');
            var i = 0, timer = null, held = false;

            function show(n) {
                i = n;
                [nodes, steps, caps].forEach(function (set) {
                    Array.prototype.forEach.call(set, function (el, k) {
                        el.classList.toggle('is-on', k === n);
                    });
                });
            }
            function play()  { if (!timer && !held) timer = setInterval(function () { show((i + 1) % caps.length); }, 3200); }
            function pause() { if (timer) { clearInterval(timer); timer = null; } }

            function bind(set) {
                Array.prototype.forEach.call(set, function (el, k) {
                    el.addEventListener('pointerenter', function () { held = true; pause(); show(k); });
                    el.addEventListener('pointerleave', function () { held = false; play(); });
                    el.addEventListener('focus', function () { held = true; pause(); show(k); });
                    el.addEventListener('blur', function () { held = false; play(); });
                    el.addEventListener('click', function () { show(k); });
                    el.addEventListener('keydown', function (e) {
                        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(k); }
                    });
                });
            }
            bind(nodes); bind(steps);

            show(0);
            // only run the cycle while the diagram is actually on screen
            if ('IntersectionObserver' in window) {
                new IntersectionObserver(function (es) {
                    es.forEach(function (e) { e.isIntersecting ? play() : pause(); });
                }, { threshold: 0.15 }).observe(wrap);
            } else { play(); }
        })();

        // Scroll reveal. The hidden state is only applied when JS runs, so the page
        // is fully visible without it, and prefers-reduced-motion pins it visible too.
        (function () {
            if (!('IntersectionObserver' in window)) return;
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            document.documentElement.classList.add('js-reveal');
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (e) {
                    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
                });
            }, { rootMargin: '0px 0px -40px 0px', threshold: 0 });
            document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
        })();

        startAuth();
