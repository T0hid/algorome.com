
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

        // --- 4. OPEN DEMOS MENU ---
        const demosWrap = document.getElementById('nav-demos');
        const demosBtn = document.getElementById('demos-btn');
        function setDemos(open) {
            document.getElementById('demos-menu').classList.toggle('open', open);
            demosBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }
        demosBtn.addEventListener('click', () => setDemos(demosBtn.getAttribute('aria-expanded') !== 'true'));
        document.addEventListener('click', (e) => { if (!demosWrap.contains(e.target)) setDemos(false); });
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            if (demosWrap.contains(document.activeElement)) demosBtn.focus();
            setDemos(false);
            setMenu(false);
        });

        // --- 5. CONTACT FORM (AJAX) ---
        // FormSubmit emails a one-time activation link to a new address. The form only
        // delivers after that link has been clicked.
        const CONTACT_EMAIL = 'info@algorome.com';
        const FORMSUBMIT_URL = 'https://formsubmit.co/ajax/' + CONTACT_EMAIL;

        // Footer sign-up: sends the address to the contact mailbox.
        document.getElementById('signup-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const input = document.getElementById('signup-email');
            const btn = document.getElementById('signup-btn');
            const msg = document.getElementById('signup-msg');
            const email = input.value.trim();
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                msg.textContent = 'Please enter a valid email address.';
                input.focus();
                return;
            }
            btn.disabled = true;
            msg.textContent = 'Sending...';
            try {
                const res = await fetch(FORMSUBMIT_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                    body: JSON.stringify({ _subject: 'New sign-up for Algorome updates', email })
                });
                const data = await res.json();
                if (data.success !== 'true' && data.success !== true) throw new Error('non-success');
                msg.textContent = 'Thank you. You are on the list.';
                input.value = '';
            } catch (_) {
                msg.textContent = 'That did not go through. Please email ' + CONTACT_EMAIL;
            }
            btn.disabled = false;
        });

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
                feedback.textContent = 'Something went wrong. Please email us directly at ' + CONTACT_EMAIL;
                feedback.classList.add('error');
            }

            feedback.style.display = 'block';
            btn.textContent = 'Submit inquiry';
            btn.disabled = false;
        }
    
;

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
