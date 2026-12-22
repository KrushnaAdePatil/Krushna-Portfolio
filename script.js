/* ==========================================================================
   Krushna Ade Patil — Portfolio interactions
   Works without GSAP/Lenis (graceful fallback) and respects reduced motion.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  var hasGSAP = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var hasLenis = typeof window.Lenis === 'function';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var motion = hasGSAP && !reduceMotion;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;
  var lenis = null;

  /* ------------------------------------------------------------------
     THEME
  ------------------------------------------------------------------ */
  var themeToggle = $('#themeToggle');
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }

  function syncThemeUI() {
    var t = currentTheme();
    if (themeToggle) themeToggle.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    if (metaTheme) metaTheme.setAttribute('content', t === 'dark' ? '#06070c' : '#f4f6fb');
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) { /* ignore */ }
      syncThemeUI();
    });
  }
  syncThemeUI();

  /* ------------------------------------------------------------------
     NAVIGATION
  ------------------------------------------------------------------ */
  var nav = $('#nav');
  var menuBtn = $('#menuBtn');
  var navLinks = $('#navLinks');

  function onNavScroll() { if (nav) nav.classList.toggle('scrolled', window.scrollY > 24); }
  window.addEventListener('scroll', onNavScroll, { passive: true });
  onNavScroll();

  function closeMenu() {
    if (!navLinks || !menuBtn) return;
    navLinks.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
  }

  if (menuBtn && navLinks) {
    menuBtn.addEventListener('click', function () {
      var open = !navLinks.classList.contains('open');
      navLinks.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
    document.addEventListener('click', function (e) {
      if (!navLinks.classList.contains('open')) return;
      if (!e.target.closest('#navLinks') && !e.target.closest('#menuBtn')) closeMenu();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* Active section highlighting */
  var navMap = { about: 'about', work: 'work', process: 'work', skills: 'skills', journey: 'journey', certifications: 'journey', achievements: 'journey', contact: 'contact' };
  var navAnchors = $$('.nav-links a:not(.btn)');
  var trackedSections = ['about', 'work', 'skills', 'journey', 'certifications', 'achievements', 'contact']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if ('IntersectionObserver' in window && trackedSections.length) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var target = navMap[entry.target.id];
        navAnchors.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + target);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
    trackedSections.forEach(function (s) { navObserver.observe(s); });
  }

  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------
     CERTIFICATIONS: filter, search, show more, preview modal
  ------------------------------------------------------------------ */
  var certGrid = $('#certGrid');
  var certModal = $('#certModal');

  function toUrl(path) {
    return String(path).split('/').map(encodeURIComponent).join('/');
  }

  if (certGrid) {
    var certCards = $$('.cert-card', certGrid);
    var certChips = $$('.chip', $('.cert-filters'));
    var certSearch = $('#certSearch');
    var certCount = $('#certCount');
    var certToggleBtn = $('#certToggle');
    var certToggleLabel = certToggleBtn ? certToggleBtn.querySelector('span') : null;
    var certEmpty = $('#certEmpty');
    var INITIAL = 9;
    var expanded = false;
    var filter = 'all';
    var query = '';

    var applyCerts = function (animate) {
      var q = query.trim().toLowerCase();
      var match = 0;
      var shown = 0;
      var visible = [];
      var limited = !expanded && !q && filter === 'all';

      certCards.forEach(function (card) {
        var okFilter = filter === 'all' || card.dataset.issuer === filter;
        var haystack = (card.dataset.title + ' ' + card.dataset.source).toLowerCase();
        var okQuery = !q || haystack.indexOf(q) !== -1;
        var ok = okFilter && okQuery;
        var show = ok && (!limited || shown < INITIAL);
        if (ok) match++;
        if (show) { shown++; visible.push(card); }
        card.hidden = !show;
      });

      var isSearching = !!q || filter !== 'all';
      if (certCount) {
        certCount.textContent = isSearching
          ? match + (match === 1 ? ' certificate matches' : ' certificates match') + ' your filter.'
          : 'Showing ' + shown + ' of ' + certCards.length + ' certificates';
      }
      if (certToggleBtn) {
        var hideToggle = isSearching || match <= INITIAL;
        certToggleBtn.hidden = hideToggle;
        certToggleBtn.setAttribute('aria-expanded', String(expanded));
        if (certToggleLabel) certToggleLabel.textContent = expanded ? 'Show fewer certificates' : 'Show all ' + match + ' certificates';
      }
      if (certEmpty) certEmpty.hidden = match !== 0;

      if (animate && motion && visible.length) {
        gsap.fromTo(visible, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .45, stagger: .025, ease: 'power2.out', overwrite: true });
      }
    };

    certChips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        filter = chip.dataset.filter || 'all';
        expanded = false;
        certChips.forEach(function (c) {
          var active = c === chip;
          c.classList.toggle('is-active', active);
          c.setAttribute('aria-pressed', String(active));
        });
        applyCerts(true);
      });
    });

    if (certSearch) {
      certSearch.addEventListener('input', function () {
        query = certSearch.value || '';
        expanded = false;
        applyCerts(true);
      });
    }

    if (certToggleBtn) {
      certToggleBtn.addEventListener('click', function () {
        expanded = !expanded;
        applyCerts(true);
      });
    }

    applyCerts(false);
  }

  /* Modal */
  if (certModal && certGrid) {
    var certFrame = $('#certFrame');
    var certImage = $('#certImage');
    var certModalTitle = $('#certModalTitle');
    var certModalIssuer = $('#certModalIssuer');
    var certOpenTab = $('#certOpenTab');
    var certModalClose = $('#certModalClose');

    var openCert = function (link) {
      var card = link.closest('.cert-card');
      if (!card) return;
      var url = toUrl(link.dataset.src || link.getAttribute('href'));
      var type = link.dataset.type || 'pdf';
      var title = card.dataset.title || 'Certificate';
      var issuer = card.dataset.source || '';

      certModalTitle.textContent = title;
      certModalIssuer.textContent = issuer;
      certOpenTab.href = url;

      if (type === 'img') {
        certFrame.hidden = true;
        certFrame.src = 'about:blank';
        certImage.hidden = false;
        certImage.src = url;
        certImage.alt = title + ' certificate';
      } else {
        certImage.hidden = true;
        certImage.removeAttribute('src');
        certFrame.hidden = false;
        certFrame.src = url;
      }

      if (typeof certModal.showModal === 'function') {
        if (certModal.open) certModal.close();
        certModal.showModal();
        document.body.classList.add('modal-open');
        if (lenis) lenis.stop();
      } else {
        window.open(url, '_blank', 'noopener');
      }
    };

    certGrid.addEventListener('click', function (e) {
      var link = e.target.closest('.cert-open');
      if (!link) return;
      if (typeof certModal.showModal !== 'function') return; /* native link fallback */
      e.preventDefault();
      openCert(link);
    });

    if (certModalClose) certModalClose.addEventListener('click', function () { certModal.close(); });
    certModal.addEventListener('click', function (e) { if (e.target === certModal) certModal.close(); });
    certModal.addEventListener('close', function () {
      document.body.classList.remove('modal-open');
      if (lenis) lenis.start();
      certFrame.src = 'about:blank';
      certImage.removeAttribute('src');
    });
  }

  /* ------------------------------------------------------------------
     COPY EMAIL
  ------------------------------------------------------------------ */
  var copyBtn = $('#copyMail');
  if (copyBtn) {
    var copyHint = copyBtn.querySelector('.copy-mail-hint');
    var copyLabel = copyHint ? copyHint.textContent : 'Copy';
    var copyTimer;
    var markCopied = function () {
      copyBtn.classList.add('copied');
      if (copyHint) copyHint.textContent = 'Copied!';
      clearTimeout(copyTimer);
      copyTimer = setTimeout(function () {
        copyBtn.classList.remove('copied');
        if (copyHint) copyHint.textContent = copyLabel;
      }, 2200);
    };
    var legacyCopy = function (text) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); markCopied(); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
    };
    copyBtn.addEventListener('click', function () {
      var mail = copyBtn.dataset.mail || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(mail).then(markCopied, function () { legacyCopy(mail); });
      } else {
        legacyCopy(mail);
      }
    });
  }

  /* ------------------------------------------------------------------
     CONTACT FORM (Google Sheets via Apps Script)
  ------------------------------------------------------------------ */
  var contactForm = $('#contactForm');
  if (contactForm) {
    var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyuNfxxD8zy0BGb4fmIt2RAk9Ch8dckkd3Hso9l9jlwrY_ga9gXk_ZFgQsOwaRaM9v8VQ/exec';
    var formMsg = $('#msg');
    var submitBtn = $('#submitBtn');
    var submitLabel = submitBtn ? submitBtn.querySelector('.btn-label') : null;
    var sending = false;

    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      if (!contactForm.checkValidity()) {
        contactForm.reportValidity();
        return;
      }

      sending = true;
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
      if (submitLabel) submitLabel.textContent = 'Sending…';
      formMsg.textContent = '';
      formMsg.removeAttribute('data-state');

      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, 20000);

      fetch(SCRIPT_URL, {
        method: 'POST',
        body: new FormData(contactForm),
        signal: controller ? controller.signal : undefined
      })
        .then(function () {
          formMsg.textContent = "Thanks! Your message is on its way — I'll get back to you soon.";
          formMsg.setAttribute('data-state', 'ok');
          contactForm.reset();
        })
        .catch(function () {
          formMsg.textContent = "Couldn't send right now. Please email me directly at adepatilkrushna@gmail.com.";
          formMsg.setAttribute('data-state', 'err');
        })
        .then(function () {
          clearTimeout(timer);
          sending = false;
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
          if (submitLabel) submitLabel.textContent = 'Send message';
        });
    });
  }

  /* ------------------------------------------------------------------
     SPOTLIGHT (achievement cards)
  ------------------------------------------------------------------ */
  $$('.win').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ------------------------------------------------------------------
     WORK CONTROLS (shared: pinned on desktop, swipe rail elsewhere)
  ------------------------------------------------------------------ */
  var workST = null;
  var workPinned = false;
  var workStops = [];

  function goWork(dir) {
    var viewport = $('#workViewport');
    var track = $('#workTrack');
    if (!viewport || !track) return;

    if (workPinned && workST && workStops.length) {
      var cur = workST.progress;
      var target = dir > 0 ? workStops[workStops.length - 1] : workStops[0];
      var i;
      if (dir > 0) {
        for (i = 0; i < workStops.length; i++) { if (workStops[i] > cur + 0.015) { target = workStops[i]; break; } }
      } else {
        for (i = workStops.length - 1; i >= 0; i--) { if (workStops[i] < cur - 0.015) { target = workStops[i]; break; } }
      }
      var y = workST.start + (workST.end - workST.start) * target + (target > 0 ? 2 : -2);
      if (lenis) lenis.scrollTo(y, { duration: 1.15, easing: function (t) { return 1 - Math.pow(1 - t, 3); } });
      else window.scrollTo({ top: y, behavior: 'smooth' });
    } else {
      var first = track.querySelector('.project');
      var step = first ? first.getBoundingClientRect().width + 20 : viewport.clientWidth * .8;
      viewport.scrollBy({ left: dir * step, behavior: 'smooth' });
    }
  }

  var workPrev = $('#workPrev');
  var workNext = $('#workNext');
  if (workPrev) workPrev.addEventListener('click', function () { goWork(-1); });
  if (workNext) workNext.addEventListener('click', function () { goWork(1); });

  /* ------------------------------------------------------------------
     SMOOTH ANCHOR SCROLLING (Lenis when available, native otherwise)
  ------------------------------------------------------------------ */
  $$('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      var hash = link.getAttribute('href');
      if (!hash || hash.length < 2) return;
      var target = document.getElementById(hash.slice(1));
      if (!target) return;
      e.preventDefault();
      closeMenu();
      if (history.replaceState) history.replaceState(null, '', hash);

      var offset = (hash === '#work' || hash === '#home') ? 0 : 76;
      var top = target.getBoundingClientRect().top + window.scrollY - offset;
      if (lenis) lenis.scrollTo(top, { duration: 1.4, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
      else window.scrollTo({ top: top, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  });

  /* ------------------------------------------------------------------
     WORK RAIL PROGRESS (non-pinned fallback; also runs without GSAP)
  ------------------------------------------------------------------ */
  var workViewport = $('#workViewport');
  var workTrack = $('#workTrack');
  var workProgress = $('#workProgress');

  function updateRailProgress() {
    if (workPinned || !workViewport) return;
    var max = workViewport.scrollWidth - workViewport.clientWidth;
    var p = max > 0 ? workViewport.scrollLeft / max : 0;
    if (workProgress) workProgress.style.transform = 'scaleX(' + p.toFixed(4) + ')';
  }
  if (workViewport) workViewport.addEventListener('scroll', updateRailProgress, { passive: true });
  updateRailProgress();

  if (!motion) return;

  /* ==================================================================
     MOTION LAYER (GSAP + ScrollTrigger + Lenis, never under reduced motion)
  ================================================================== */
  root.classList.add('motion');
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) window.scrollTo(0, 0);

  /* ---------- Lenis inertia scrolling ---------- */
  if (hasLenis) {
    lenis = new Lenis({
      duration: 1.4,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true,
      wheelMultiplier: 0.92,
      touchMultiplier: 1.5
    });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- Hero initial states (animated by the preloader hand-off) ---------- */
  gsap.set('.nav', { y: -24, opacity: 0 });
  gsap.set('.hero-hello', { opacity: 0, y: 14 });
  gsap.set('.hero-title .line-in', { yPercent: 115 });
  gsap.set('.hero-role', { opacity: 0, y: 12 });
  gsap.set('.hero-desc', { opacity: 0, y: 14 });
  gsap.set('.hero-actions > *', { opacity: 0, y: 14 });
  gsap.set('.hero-socials a', { opacity: 0, y: 10 });
  gsap.set('.hero-visual', { opacity: 0 });
  gsap.set('.float-badge', { opacity: 0, scale: .6 });
  gsap.set('.scroll-cue', { opacity: 0, y: 10 });

  var heroIntroDone = false;
  function heroIntro() {
    if (heroIntroDone) return;
    heroIntroDone = true;
    var tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.to('.nav', { y: 0, opacity: 1, duration: .7 }, 0)
      .to('.hero-hello', { opacity: 1, y: 0, duration: .6 }, .1)
      .to('.hero-title .line-in', { yPercent: 0, duration: 1.15, stagger: .1, ease: 'power4.out' }, .18)
      .to('.hero-role', { opacity: 1, y: 0, duration: .6 }, .62)
      .to('.hero-desc', { opacity: 1, y: 0, duration: .7 }, .72)
      .to('.hero-actions > *', { opacity: 1, y: 0, duration: .65, stagger: .09 }, .82)
      .to('.hero-socials a', { opacity: 1, y: 0, duration: .5, stagger: .06 }, .95)
      .to('.scroll-cue', { opacity: 1, y: 0, duration: .6 }, 1.1);

    gsap.timeline({ defaults: { ease: 'power3.out' } })
      .to('.hero-visual', { opacity: 1, duration: .9 }, .25)
      .fromTo('[data-tilt-card]', { scale: .92 }, { scale: 1, duration: 1.3, ease: 'expo.out' }, .25)
      .to('.float-badge', { opacity: 1, scale: 1, duration: .55, stagger: .11, ease: 'back.out(1.7)' }, .95);
  }

  /* ---------- Preloader ---------- */
  var preloader = $('#preloader');
  var preDone = false;

  function revealAfterPreloader() {
    if (lenis) lenis.start();
    ScrollTrigger.refresh();
  }

  if (preloader) {
    if (lenis) lenis.stop();

    var preCount = $('#preCount');
    var preObj = { v: 0 };
    var preTl = gsap.timeline();
    preTl.set('.pre-word span', { yPercent: 118 })
      .to('.pre-word span', { yPercent: 0, duration: .8, stagger: .045, ease: 'power4.out' }, 0)
      .to(preObj, {
        v: 100, duration: 1.3, ease: 'power2.inOut',
        onUpdate: function () {
          if (preCount) preCount.textContent = ('00' + Math.round(preObj.v)).slice(-3);
        }
      }, .15)
      .to('.pre-line i', { scaleX: 1, duration: 1.3, ease: 'power2.inOut' }, .15)
      .to('.pre-inner', { opacity: 0, y: -26, duration: .4, ease: 'power2.in' }, '+=0.08')
      .to(preloader, {
        yPercent: -100, duration: .85, ease: 'power4.inOut',
        onStart: function () { heroIntro(); if (lenis) lenis.start(); }
      }, '-=0.05')
      .add(function () {
        if (preDone) return;
        preDone = true;
        if (preloader.parentNode) preloader.parentNode.removeChild(preloader);
        revealAfterPreloader();
      });

    /* Safety net: never leave a visitor stuck behind the loader */
    setTimeout(function () {
      if (preDone) return;
      preDone = true;
      if (preTl) preTl.kill();
      if (preloader && preloader.parentNode) preloader.parentNode.removeChild(preloader);
      heroIntro();
      revealAfterPreloader();
    }, 6000);
  } else {
    preDone = true;
    heroIntro();
    if (lenis) lenis.start();
  }

  /* ---------- Scroll progress + Aurora hue drift + marquee skew ---------- */
  var scrollProgress = $('#scrollProgress');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: function (self) {
      root.style.setProperty('--hue', (self.progress * 60).toFixed(1));
      if (scrollProgress) scrollProgress.style.transform = 'scaleX(' + self.progress.toFixed(4) + ')';
    }
  });

  var mqTrack = $('#marqueeTrack');
  if (mqTrack) {
    var mqObj = { skew: 0 };
    var applyMqSkew = function () {
      mqTrack.style.setProperty('--mq-skew', mqObj.skew.toFixed(2) + 'deg');
    };
    ScrollTrigger.create({
      onUpdate: function (self) {
        var skew = gsap.utils.clamp(-8, 8, self.getVelocity() / -320);
        gsap.to(mqObj, { skew: skew, duration: .6, ease: 'power3.out', overwrite: true, onUpdate: applyMqSkew });
      }
    });
  }

  /* ---------- Hero parallax + about photo parallax ---------- */
  gsap.to('.hero-visual', {
    yPercent: 14, ease: 'none',
    scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.65 }
  });

  var aboutImg = $('.about-photo img');
  if (aboutImg) {
    gsap.fromTo(aboutImg, { yPercent: -6 }, {
      yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.about-photo', start: 'top bottom', end: 'bottom top', scrub: 0.65 }
    });
  }

  /* ---------- Scroll reveals ---------- */
  var revealEls = $$('[data-reveal]');
  if (revealEls.length) {
    gsap.set(revealEls, { opacity: 0, y: 22 });
    ScrollTrigger.batch(revealEls, {
      start: 'top 90%',
      once: true,
      onEnter: function (batch) {
        gsap.to(batch, {
          opacity: 1, y: 0, duration: 1, stagger: .08, ease: 'power3.out', overwrite: true,
          onComplete: function () { gsap.set(batch, { clearProps: 'transform' }); }
        });
      }
    });
    /* Elements already scrolled past (e.g. loaded with a #hash) show immediately */
    var passedReveals = revealEls.filter(function (el) { return el.getBoundingClientRect().bottom < 0; });
    if (passedReveals.length) gsap.set(passedReveals, { opacity: 1, y: 0 });
  }

  /* ---------- Animated counters ---------- */
  $$('[data-count]').forEach(function (el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var obj = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: function () {
        gsap.to(obj, {
          v: target, duration: 1.7, ease: 'power2.out',
          onUpdate: function () { el.textContent = String(Math.round(obj.v)); }
        });
      }
    });
  });

  /* ---------- Skills bars ---------- */
  var skillsGrid = $('.skills-grid');
  if (skillsGrid) {
    ScrollTrigger.create({
      trigger: skillsGrid,
      start: 'top 80%',
      once: true,
      onEnter: function () { skillsGrid.classList.add('in'); }
    });
  }

  /* ---------- Education timeline draw ---------- */
  var timeline = $('#timeline');
  if (timeline) {
    gsap.fromTo('#tlLine', { scaleY: 0 }, {
      scaleY: 1, ease: 'none',
      scrollTrigger: { trigger: timeline, start: 'top 72%', end: 'bottom 74%', scrub: 0.75 }
    });
    $$('.tl-item', timeline).forEach(function (item) {
      ScrollTrigger.create({
        trigger: item,
        start: 'top 74%',
        onEnter: function () { item.classList.add('active'); },
        onLeaveBack: function () { item.classList.remove('active'); }
      });
    });
  }

  /* ---------- Pinned horizontal work (desktop) / swipe rail (mobile, tablet) ---------- */
  function computeWorkStops() {
    workStops = [];
    if (!workTrack || !workViewport) return;
    var dist = workTrack.scrollWidth - workViewport.clientWidth;
    if (dist <= 0) return;
    var half = window.innerWidth / 2;
    Array.prototype.forEach.call(workTrack.children, function (el) {
      var center = el.offsetLeft + el.offsetWidth / 2;
      var p = gsap.utils.clamp(0, 1, (center - half) / dist);
      if (!workStops.length || Math.abs(p - workStops[workStops.length - 1]) > 0.01) workStops.push(p);
    });
  }

  var workSection = $('#work');
  var mm = gsap.matchMedia();

  mm.add('(min-width: 1025px)', function () {
    if (!workSection || !workViewport || !workTrack) return;
    if (workTrack.scrollWidth <= workViewport.clientWidth + 4) return;

    workPinned = true;

    var getDistance = function () {
      return Math.max(0, workTrack.scrollWidth - workViewport.clientWidth);
    };
    var setWorkBar = function (p) {
      if (workProgress) workProgress.style.transform = 'scaleX(' + gsap.utils.clamp(0, 1, p).toFixed(4) + ')';
    };

    var tween = gsap.to(workTrack, {
      x: function () { return -getDistance(); },
      ease: 'none',
      scrollTrigger: {
        trigger: workSection,
        start: 'top top',
        end: function () { return '+=' + (getDistance() + window.innerHeight * 0.35); },
        pin: true,
        scrub: 1.25,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        /* Refresh this pin before every other trigger so the spacer it adds is
           already in the layout when later triggers measure their start/end. */
        refreshPriority: 1,
        onRefresh: function (self) {
          workST = self;
          computeWorkStops();
        },
        onUpdate: function (self) { setWorkBar(self.progress); }
      }
    });

    workST = tween.scrollTrigger;
    computeWorkStops();
    setWorkBar(0);

    return function () {
      workPinned = false;
      workST = null;
      workStops = [];
      setWorkBar(0);
      updateRailProgress();
    };
  });

  mm.add('(max-width: 1024px)', function () {
    workPinned = false;
    workST = null;
    workStops = [];
    updateRailProgress();
  });

  /* ---------- 3D tilt on the hero portrait ---------- */
  var heroVisual = $('.hero-visual');
  var tiltCard = $('[data-tilt-card]');
  if (finePointer && heroVisual && tiltCard) {
    gsap.set(tiltCard, { transformPerspective: 1100 });
    var rotX = gsap.quickTo(tiltCard, 'rotationX', { duration: .75, ease: 'power3.out' });
    var rotY = gsap.quickTo(tiltCard, 'rotationY', { duration: .75, ease: 'power3.out' });

    var badgeDefs = [
      { el: $('.fb-1'), depth: 26 },
      { el: $('.fb-2'), depth: -32 },
      { el: $('.fb-3'), depth: 20 }
    ].filter(function (b) { return b.el; });
    badgeDefs.forEach(function (b) {
      b.xTo = gsap.quickTo(b.el, 'x', { duration: .85, ease: 'power3.out' });
      b.yTo = gsap.quickTo(b.el, 'y', { duration: .85, ease: 'power3.out' });
    });

    heroVisual.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var r = heroVisual.getBoundingClientRect();
      var nx = (e.clientX - r.left) / r.width * 2 - 1;
      var ny = (e.clientY - r.top) / r.height * 2 - 1;
      rotY(gsap.utils.clamp(-1, 1, nx) * 8);
      rotX(-gsap.utils.clamp(-1, 1, ny) * 8);
      badgeDefs.forEach(function (b) {
        b.xTo(gsap.utils.clamp(-1, 1, nx) * b.depth);
        b.yTo(gsap.utils.clamp(-1, 1, ny) * b.depth);
      });
    });
    heroVisual.addEventListener('pointerleave', function () {
      rotX(0); rotY(0);
      badgeDefs.forEach(function (b) { b.xTo(0); b.yTo(0); });
    });
  }

  /* ---------- Magnetic buttons ---------- */
  if (finePointer) {
    $$('[data-magnetic]').forEach(function (el) {
      var xTo = gsap.quickTo(el, 'x', { duration: .55, ease: 'power3.out' });
      var yTo = gsap.quickTo(el, 'y', { duration: .55, ease: 'power3.out' });
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'touch') return;
        var r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * .28);
        yTo((e.clientY - (r.top + r.height / 2)) * .28);
      });
      el.addEventListener('pointerleave', function () { xTo(0); yTo(0); });
      el.addEventListener('blur', function () { xTo(0); yTo(0); });
    });
  }

  /* ---------- Custom cursor (fine pointers only) ---------- */
  var cursorDot = $('#cursorDot');
  var cursorRing = $('#cursorRing');
  var cursorLabel = $('#cursorLabel');
  if (finePointer && cursorDot && cursorRing) {
    var curActive = false;
    var dotX = gsap.quickSetter(cursorDot, 'x', 'px');
    var dotY = gsap.quickSetter(cursorDot, 'y', 'px');
    var ringX = gsap.quickTo(cursorRing, 'x', { duration: .45, ease: 'power3.out' });
    var ringY = gsap.quickTo(cursorRing, 'y', { duration: .45, ease: 'power3.out' });

    window.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      if (!curActive) {
        curActive = true;
        gsap.set([cursorDot, cursorRing], { x: e.clientX, y: e.clientY });
        root.classList.add('has-cursor');
        return;
      }
      dotX(e.clientX); dotY(e.clientY);
      ringX(e.clientX); ringY(e.clientY);
    }, { passive: true });

    document.addEventListener('pointerover', function (e) {
      var t = e.target;
      if (!(t instanceof Element)) return;
      var view = t.closest('[data-cursor]');
      if (view) {
        cursorRing.classList.add('is-view');
        cursorRing.classList.remove('is-hover');
        if (cursorLabel) cursorLabel.textContent = view.getAttribute('data-cursor') || '';
        return;
      }
      if (cursorRing.classList.contains('is-view')) {
        cursorRing.classList.remove('is-view');
        if (cursorLabel) cursorLabel.textContent = '';
      }
      var hover = t.closest('a, button, input, textarea, .chip, .cert-card, .win');
      cursorRing.classList.toggle('is-hover', !!hover);
    });

    document.addEventListener('mouseleave', function () { cursorRing.classList.add('is-hidden'); });
    document.addEventListener('mouseenter', function () { cursorRing.classList.remove('is-hidden'); });
    window.addEventListener('blur', function () { cursorRing.classList.add('is-hidden'); });
  }

  /* ---------- Refresh once fonts/images settle (keeps pins + ends accurate) ---------- */
  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  }
})();
