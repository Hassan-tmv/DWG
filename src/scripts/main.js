(function () {
    'use strict';

    // 1. Mobile Navigation Drawer Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const mobileMenuIcon = document.getElementById('mobile-menu-icon');

    if (mobileMenuBtn && mobileMenu && mobileMenuIcon) {
        mobileMenuBtn.addEventListener('click', function () {
            const isHidden = mobileMenu.classList.contains('hidden');
            mobileMenu.classList.toggle('hidden', !isHidden);
            mobileMenuIcon.classList.toggle('fa-bars', !isHidden);
            mobileMenuIcon.classList.toggle('fa-xmark', isHidden);
        });

        document.querySelectorAll('.mobile-nav-link').forEach(function (link) {
            link.addEventListener('click', function () {
                mobileMenu.classList.add('hidden');
                mobileMenuIcon.classList.add('fa-bars');
                mobileMenuIcon.classList.remove('fa-xmark');
            });
        });
    }

    // 2. Hero Section 2-Slide Controller (Slide 1: Book Publishing, Slide 2: Digital Marketing)
    const heroSlides = Array.from(document.querySelectorAll('.hero-slide'));
    const heroDots = Array.from(document.querySelectorAll('.hero-dot'));
    const slideLabel = document.getElementById('hero-slide-label');
    const prevBtn = document.getElementById('hero-prev-btn');
    const nextBtn = document.getElementById('hero-next-btn');

    const slideTitles = [
        '01 / 02 — Book Publishing',
        '02 / 02 — Digital Marketing',
    ];

    let activeSlideIndex = 0;
    let autoSlideTimer = null;

    function renderHeroSlide(index) {
        if (!heroSlides.length) return;
        activeSlideIndex = ((index % heroSlides.length) + heroSlides.length) % heroSlides.length;

        heroSlides.forEach(function (slideEl, idx) {
            const isActive = idx === activeSlideIndex;
            slideEl.classList.toggle('opacity-100', isActive);
            slideEl.classList.toggle('opacity-0', !isActive);
            slideEl.classList.toggle('pointer-events-none', !isActive);
            slideEl.style.zIndex = isActive ? '20' : '10';
        });

        heroDots.forEach(function (dotEl, idx) {
            const isActive = idx === activeSlideIndex;
            dotEl.classList.toggle('w-10', isActive);
            dotEl.classList.toggle('w-4', !isActive);
            dotEl.classList.toggle('bg-wizard-sapphire', isActive);
            dotEl.classList.toggle('bg-slate-300', !isActive);
        });

        // Controls follow the active slide's service color (orange = publishing).
        const activeSlide = heroSlides[activeSlideIndex];
        const heroControls = document.getElementById('hero-controls');
        if (heroControls && activeSlide) {
            heroControls.classList.toggle('theme-publish', activeSlide.classList.contains('theme-publish'));
        }

        if (slideLabel && slideTitles[activeSlideIndex]) {
            slideLabel.textContent = slideTitles[activeSlideIndex];
        }
    }

    function restartAutoSlide() {
        if (autoSlideTimer) {
            clearInterval(autoSlideTimer);
        }
        autoSlideTimer = setInterval(function () {
            renderHeroSlide(activeSlideIndex + 1);
        }, 6500);
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', function () {
            renderHeroSlide(activeSlideIndex - 1);
            restartAutoSlide();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function () {
            renderHeroSlide(activeSlideIndex + 1);
            restartAutoSlide();
        });
    }

    heroDots.forEach(function (dotEl) {
        dotEl.addEventListener('click', function () {
            const targetIdx = Number(dotEl.getAttribute('data-go-slide'));
            if (!Number.isNaN(targetIdx)) {
                renderHeroSlide(targetIdx);
                restartAutoSlide();
            }
        });
    });

    renderHeroSlide(0);
    restartAutoSlide();

    // 3. Animated Counters for Metrics Strip
    const counters = document.querySelectorAll('.counter');
    let countersStarted = false;

    function animateCounters() {
        if (countersStarted) return;
        countersStarted = true;

        counters.forEach(function (el) {
            const target = parseFloat(el.getAttribute('data-target') || '0');
            const decimals = parseInt(el.getAttribute('data-decimals') || '0', 10);
            const prefix = el.getAttribute('data-prefix') || '';
            const suffix = el.getAttribute('data-suffix') || '';
            const duration = 1500;
            const startTime = performance.now();

            function step(now) {
                const progress = Math.min((now - startTime) / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                const currentVal = target * eased;
                el.textContent = prefix + currentVal.toFixed(decimals) + suffix;
                if (progress < 1) {
                    requestAnimationFrame(step);
                } else {
                    el.textContent = prefix + target.toFixed(decimals) + suffix;
                }
            }

            requestAnimationFrame(step);
        });
    }

    const metricsSection = document.getElementById('metrics');
    if (metricsSection && 'IntersectionObserver' in window) {
        const metricsObserver = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        animateCounters();
                        metricsObserver.disconnect();
                    }
                });
            },
            { threshold: 0.25 }
        );
        metricsObserver.observe(metricsSection);
    } else {
        animateCounters();
    }

    // 4. FAQ Accordion Toggle
    document.querySelectorAll('.faq-trigger').forEach(function (trigger) {
        trigger.addEventListener('click', function () {
            const currentItem = trigger.closest('.faq-item');
            if (!currentItem) return;

            const wasActive = currentItem.classList.contains('active');
            document.querySelectorAll('.faq-item').forEach(function (item) {
                item.classList.remove('active');
            });

            if (!wasActive) {
                currentItem.classList.add('active');
            }
        });
    });

    // 5. Audit & Consultation Form Handling
    const auditForm = document.getElementById('audit-form');
    const formFeedback = document.getElementById('form-feedback');

    // Form takes the color of the selected track (publishing tracks -> orange).
    const trackSelect = document.getElementById('track-select');
    if (auditForm && trackSelect) {
        const syncTrackTheme = function () {
            auditForm.classList.toggle('theme-publish', trackSelect.value === 'Book Publishing Consultation');
        };
        trackSelect.addEventListener('change', syncTrackTheme);
        auditForm.addEventListener('reset', function () {
            setTimeout(syncTrackTheme, 0);
        });
        syncTrackTheme();
    }

    if (auditForm && formFeedback) {
        auditForm.addEventListener('submit', function (event) {
            event.preventDefault();

            const nameVal = document.getElementById('full-name').value.trim();
            const emailVal = document.getElementById('email-address').value.trim();
            const trackVal = document.getElementById('track-select').value;
            const goalsVal = document.getElementById('goals-textarea').value.trim();

            const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal);

            if (!nameVal || !emailValid || !goalsVal) {
                formFeedback.className =
                    'p-4 rounded-xl text-sm font-medium border bg-red-50 border-red-300 text-red-800';
                formFeedback.textContent =
                    'Please enter your name, a valid email address, and your goals before submitting.';
                formFeedback.classList.remove('hidden');
                return;
            }

            formFeedback.className =
                'p-4 rounded-xl text-sm font-medium border bg-blue-50 border-blue-300 text-wizard-sapphire';
            formFeedback.textContent =
                'Request received for ' +
                nameVal +
                ' (' +
                trackVal +
                '). Our Digital Wizard Group team will follow up shortly.';
            formFeedback.classList.remove('hidden');
            auditForm.reset();
        });
    }

    // 6. Dynamic Copyright Year
    const yearEl = document.getElementById('current-year');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }
})();
