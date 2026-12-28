/* DDLC Offline plugin — landing page interactions (no dependencies) */
(function () {
    'use strict';

    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

    /* ---------- year ---------- */
    var year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());

    /* ---------- sticky header shadow ---------- */
    var header = $('.site-header');
    var onScroll = function () {
        if (!header) return;
        header.classList.toggle('scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---------- mobile menu ---------- */
    var burger = $('#burger');
    var nav = $('#nav');
    var setNav = function (open) {
        if (!nav || !burger) return;
        nav.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    };
    if (burger && nav) {
        burger.addEventListener('click', function () {
            setNav(!nav.classList.contains('open'));
        });
        $$('a', nav).forEach(function (a) {
            a.addEventListener('click', function () { setNav(false); });
        });
        document.addEventListener('click', function (e) {
            if (!nav.classList.contains('open')) return;
            if (nav.contains(e.target) || burger.contains(e.target)) return;
            setNav(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') setNav(false);
        });
        window.addEventListener('resize', function () {
            if (window.innerWidth > 920) setNav(false);
        });
    }

    /* ---------- copy SHA-256 ---------- */
    var copyBtn = $('#copy-sha');
    var shaEl = $('#sha-full');
    if (copyBtn && shaEl) {
        var fallbackCopy = function (text) {
            try {
                var ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                var ok = document.execCommand('copy');
                document.body.removeChild(ta);
                return ok;
            } catch (e) { return false; }
        };
        copyBtn.addEventListener('click', function () {
            var text = (shaEl.textContent || '').trim();
            var done = function (ok) {
                copyBtn.textContent = ok ? 'Скопировано ✓' : 'Не удалось';
                copyBtn.classList.toggle('done', !!ok);
                setTimeout(function () {
                    copyBtn.textContent = 'Копировать';
                    copyBtn.classList.remove('done');
                }, 1800);
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
            } else {
                done(fallbackCopy(text));
            }
        });
    }

    /* ---------- gallery filter ---------- */
    var chips = $$('#filters .chip');
    var shots = $$('#gallery .shot');
    var applyFilter = function (cat) {
        chips.forEach(function (c) { c.classList.toggle('is-active', c.getAttribute('data-filter') === cat); });
        shots.forEach(function (s) {
            var show = cat === 'all' || s.getAttribute('data-cat') === cat;
            s.classList.toggle('is-hidden', !show);
        });
    };
    chips.forEach(function (c) {
        c.addEventListener('click', function () { applyFilter(c.getAttribute('data-filter') || 'all'); });
    });

    /* ---------- lightbox ---------- */
    var lb = $('#lightbox');
    var lbImg = $('#lb-img');
    var lbCap = $('#lb-cap');
    var lbClose = $('#lb-close');
    var lbPrev = $('#lb-prev');
    var lbNext = $('#lb-next');
    var current = [];
    var index = 0;
    var lastFocus = null;

    var visibleShots = function () {
        return shots.filter(function (s) { return !s.classList.contains('is-hidden'); });
    };
    var render = function (i) {
        if (!current.length) return;
        index = (i + current.length) % current.length;
        var s = current[index];
        var src = s.getAttribute('data-src') || '';
        lbImg.src = src;
        lbImg.alt = s.getAttribute('data-cap') || '';
        lbCap.textContent = (s.getAttribute('data-cap') || '') + '  ·  ' + (index + 1) + ' / ' + current.length;
        /* preload neighbours for instant swiping */
        [index - 1, index + 1].forEach(function (k) {
            var n = current[(k + current.length) % current.length];
            if (n) { var im = new Image(); im.src = n.getAttribute('data-src') || ''; }
        });
    };
    var openLb = function (shot) {
        current = visibleShots();
        var i = current.indexOf(shot);
        if (i < 0) return;
        lastFocus = document.activeElement;
        lb.hidden = false;
        document.body.style.overflow = 'hidden';
        render(i);
        try { lbClose.focus({ preventScroll: true }); } catch (e) {}
    };
    var closeLb = function () {
        if (!lb || lb.hidden) return;
        lb.hidden = true;
        lbImg.removeAttribute('src');
        document.body.style.overflow = '';
        if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    };
    if (lb && lbImg) {
        shots.forEach(function (s) {
            s.addEventListener('click', function () { openLb(s); });
        });
        lbClose.addEventListener('click', closeLb);
        lbPrev.addEventListener('click', function (e) { e.stopPropagation(); render(index - 1); });
        lbNext.addEventListener('click', function (e) { e.stopPropagation(); render(index + 1); });
        lb.addEventListener('click', function (e) {
            if (e.target === lb) closeLb();
        });
        document.addEventListener('keydown', function (e) {
            if (lb.hidden) return;
            if (e.key === 'Escape') { e.preventDefault(); closeLb(); }
            else if (e.key === 'ArrowLeft') { e.preventDefault(); render(index - 1); }
            else if (e.key === 'ArrowRight') { e.preventDefault(); render(index + 1); }
        });
        /* swipe on touch devices */
        var tx = 0, ty = 0, tracking = false;
        lb.addEventListener('touchstart', function (e) {
            if (!e.touches || e.touches.length !== 1) return;
            tx = e.touches[0].clientX; ty = e.touches[0].clientY; tracking = true;
        }, { passive: true });
        lb.addEventListener('touchend', function (e) {
            if (!tracking) return;
            tracking = false;
            var t = e.changedTouches && e.changedTouches[0];
            if (!t) return;
            var dx = t.clientX - tx, dy = t.clientY - ty;
            if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.4) render(index + (dx < 0 ? 1 : -1));
        }, { passive: true });
    }

    /* ---------- reveal on scroll ---------- */
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduce && 'IntersectionObserver' in window) {
        var targets = $$('.section-head, .card, .shot, .steps > li, .aside-card, .release, .faq details, .tip');
        targets.forEach(function (el) { el.classList.add('reveal'); });
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                if (en.isIntersecting) {
                    en.target.classList.add('in');
                    io.unobserve(en.target);
                }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
        targets.forEach(function (el) { io.observe(el); });
    }
})();
