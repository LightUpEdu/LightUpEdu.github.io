/* =========================================================
   LightUp Edu — Site Script
   Theme switcher, mobile menu, tabs, smooth scroll, site search,
   reveal animations, code-of-conduct toggle, and spider-safe email.
   ========================================================= */

(function () {
  "use strict";

  /* ---------------- Email Obfuscation ---------------- */
  // Built at runtime from parts so the address never appears
  // as plain text in the HTML source.
  var EMAIL_USER = String.fromCharCode(105, 110, 102, 111); // "info"
  var EMAIL_DOMAIN = ["lightupedu", "org"].join(".");

  function getContactEmail() {
    return EMAIL_USER + "@" + EMAIL_DOMAIN;
  }

  function paintEmailLinks() {
    var email = getContactEmail();
    document.querySelectorAll(".js-email-link").forEach(function (link) {
      link.textContent = email;
      link.setAttribute("href", "mailto:" + email);
    });
  }

  // Sections load lazily (see js/include.js) and this runs again each time
  // one does, so re-scanning the whole document could re-wire the same
  // buttons repeatedly — the WeakSet keeps each one wired exactly once.
  var mailtoWired = new WeakSet();
  function wireMailtoCtas() {
    document.querySelectorAll(".js-mailto-cta").forEach(function (link) {
      if (mailtoWired.has(link)) return;
      mailtoWired.add(link);
      link.addEventListener("click", function () {
        var role = link.getAttribute("data-role") || "";
        var subjectLabel = link.getAttribute("data-subject") || "Inquiry";
        var subject = encodeURIComponent(subjectLabel + " — LightUp Edu (" + role + ")");
        var body = encodeURIComponent("Role: " + role + "\n\nHello LightUp Edu team,\n\n");
        link.setAttribute("href", "mailto:" + getContactEmail() + "?subject=" + subject + "&body=" + body);
      });
    });
  }

  /* ---------------- Contact Form ---------------- */
  function handleContactSubmit(event) {
    event.preventDefault();
    var name = document.getElementById("contact-name").value.trim();
    var role = document.getElementById("contact-role").value;
    var subjectField = document.getElementById("contact-subject").value.trim();
    var message = document.getElementById("contact-message").value.trim();
    var hint = document.getElementById("form-hint");

    if (!name || !role || !subjectField || !message) {
      if (hint) hint.textContent = "Please fill in every field before sending.";
      return;
    }

    var recipient = getContactEmail();
    var subject = encodeURIComponent(subjectField + " — LightUp Edu Website [" + role + "]");
    var body = encodeURIComponent("Name: " + name + "\nRole: " + role + "\n\nMessage:\n" + message);

    window.location.href = "mailto:" + recipient + "?subject=" + subject + "&body=" + body;
    if (hint) hint.textContent = "Opening your email client…";
  }

  /* ---------------- Theme Switcher ---------------- */
  var THEME_KEY = "lightupedu-theme";
  var VALID_THEMES = ["navy-gold", "emerald-teal", "tropical-sunset", "midnight-spark", "playground-pop"];

  function applyTheme(theme) {
    if (VALID_THEMES.indexOf(theme) === -1) theme = VALID_THEMES[0];
    document.documentElement.setAttribute("data-theme", theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* storage unavailable */ }
    var select = document.getElementById("theme-select");
    if (select) select.value = theme;
  }

  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) { /* storage unavailable */ }
    applyTheme(saved || VALID_THEMES[0]);
    var select = document.getElementById("theme-select");
    if (select) {
      select.addEventListener("change", function () { applyTheme(select.value); });
    }
  }

  /* ---------------- Mobile Menu ---------------- */
  function initMobileMenu() {
    var toggle = document.getElementById("menu-toggle");
    var nav = document.getElementById("nav-links");
    var header = document.getElementById("site-header");
    if (!toggle || !nav || !header) return;

    function closeMenu() {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    }
    function openMenu() {
      toggle.setAttribute("aria-expanded", "true");
      nav.classList.add("is-open");
    }
    function updateNavigationMode() {
      var container = nav.parentElement;
      var shouldCollapse = window.innerWidth <= 1380 ||
        (container && nav.scrollWidth > container.clientWidth + 8);
      header.classList.toggle("nav-collapsed", shouldCollapse);
      if (!shouldCollapse) closeMenu();
    }

    toggle.addEventListener("click", function () {
      var isOpen = toggle.getAttribute("aria-expanded") === "true";
      if (!header.classList.contains("nav-collapsed")) return;
      isOpen ? closeMenu() : openMenu();
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMenu();
    });

    updateNavigationMode();
    window.addEventListener("resize", updateNavigationMode, { passive: true });
  }

  /* ---------------- Sticky Header Shadow ---------------- */
  function initHeaderScroll() {
    var header = document.getElementById("site-header");
    if (!header) return;
    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 12);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  /* ---------------- Smooth Scroll with Header Offset ---------------- */
  // Sections load lazily (see js/include.js), so a same-page #anchor link
  // — a header/footer nav link, a hero CTA, a search result — might point
  // at a section that hasn't been scrolled to naturally yet and so doesn't
  // exist in the DOM. Rather than silently doing nothing, force just that
  // section plus its immediate neighbors to load right now
  // (window.lightupeduLoadNeighbors, exposed by include.js — not every
  // remaining section, since jumping to Mission shouldn't also load
  // Contact) and jump once it's there. Delegated on document instead of
  // bound per-link so it still works for links inside sections (e.g. the
  // footer's quick links) that load in after this runs.
  function initSmoothScroll() {
    var header = document.getElementById("site-header");

    function jumpTo(id, tabName) {
      var target = document.querySelector(id);
      if (!target) return;
      var offset = header ? header.offsetHeight : 0;
      var top = target.getBoundingClientRect().top + window.pageYOffset - offset + 1;
      window.scrollTo({ top: top, behavior: "smooth" });
      history.pushState(null, "", id);
      // Hero CTAs tag themselves with data-tab-target (e.g. "students")
      // so landing on the Get Involved section can open straight to the
      // right tab instead of always defaulting to the first one.
      if (tabName) activateTab(tabName);
    }

    document.addEventListener("click", function (event) {
      var link = event.target.closest && event.target.closest('a[href^="#"]');
      if (!link) return;
      var id = link.getAttribute("href");
      if (!id || id.length < 2) return;
      event.preventDefault();
      var tabName = link.getAttribute("data-tab-target");
      if (document.querySelector(id)) {
        jumpTo(id, tabName);
      } else if (window.lightupeduLoadNeighbors) {
        window.lightupeduLoadNeighbors(id.slice(1)).then(function () { jumpTo(id, tabName); });
      }
    });
  }

  /* ---------------- Scroll Spy (highlight current section) ---------------- */
  // One long scrolling page, one nav link per <section id="…">'s matching
  // #anchor — "current" is whichever section is in view, tracked live via
  // IntersectionObserver rather than set once per page load. Sections load
  // lazily, so scrollSpyObserveNew() gets called again each time a new one
  // is inserted, rather than assuming they're all present from the start.
  var scrollSpyObserver = null;
  var scrollSpyObservedIds = {};
  var scrollSpyActiveId = "";

  function scrollSpySetActive(id) {
    if (id === scrollSpyActiveId) return;
    scrollSpyActiveId = id;
    document.querySelectorAll('#nav-links a[href^="#"]').forEach(function (link) {
      link.classList.toggle("is-current", link.getAttribute("href") === "#" + id);
    });
    // Being "on" this section is the trigger for preloading the next one
    // in document order (window.lightupeduLoadNeighbors handles jumping
    // straight to a section; this is the organic scroll-down path) — see
    // js/include.js. Sections before this one are never touched here;
    // they either loaded already on the way down, or were forced in by a
    // direct jump.
    if (window.lightupeduLoadNext) window.lightupeduLoadNext(id);
  }

  function scrollSpyUpdate() {
    var header = document.getElementById("site-header");
    var marker = (header ? header.offsetHeight : 0) + 10;
    var current = null;
    document.querySelectorAll("main > section[id]").forEach(function (section) {
      if (section.getBoundingClientRect().top <= marker) current = section;
    });
    if (current) scrollSpySetActive(current.id);
  }

  function initScrollSpy() {
    var header = document.getElementById("site-header");
    var headerH = header ? header.offsetHeight : 0;
    scrollSpySetActive("home");
    scrollSpyUpdate();
    window.addEventListener("scroll", scrollSpyUpdate, { passive: true });
    window.addEventListener("resize", scrollSpyUpdate, { passive: true });
    if (!("IntersectionObserver" in window)) return;
    scrollSpyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) scrollSpyUpdate();
      });
    }, { rootMargin: "-" + (headerH + 10) + "px 0px -70% 0px", threshold: 0 });
    scrollSpyObserveNew();
  }

  function scrollSpyObserveNew() {
    if (!scrollSpyObserver) return;
    document.querySelectorAll("main > section[id]").forEach(function (section) {
      if (scrollSpyObservedIds[section.id]) return;
      scrollSpyObservedIds[section.id] = true;
      scrollSpyObserver.observe(section);
    });
  }

  /* ---------------- Site Search ---------------- */
  // Client-side search — no backend, no external index. A button in the
  // header opens a modal dialog; typing filters an in-memory index of
  // this page's sections + content cards and lists live results below
  // the input.
  function initSiteSearch() {
    var toggle = document.getElementById("search-toggle");
    var overlay = document.getElementById("search-overlay");
    var input = document.getElementById("search-dialog-input");
    var resultsList = document.getElementById("search-results");
    var closeBtn = document.getElementById("search-dialog-close");
    if (!toggle || !overlay || !input || !resultsList || !closeBtn) return;

    var MAX_RESULTS = 6;
    var SNIPPET_RADIUS = 45;
    var entries = [];
    var activeIndex = -1;

    // Pulls section + card entries out of the live DOM so a match can
    // smooth-scroll straight to it.
    function extractEntries() {
      var list = [];
      document.querySelectorAll("main section[id]").forEach(function (section) {
        var heading = section.querySelector("h1, h2");
        var lead = section.querySelector(".section-lead, .hero-lead");
        list.push({
          title: heading ? heading.textContent.trim() : section.id,
          snippet: lead ? lead.textContent.trim() : "",
          anchorId: section.id, targetEl: section
        });
      });
      document.querySelectorAll(".pillar-card, .team-card, .model-card, .conduct-item, .info-card").forEach(function (card) {
        var heading = card.querySelector("h3");
        if (!heading) return;
        var para = card.querySelector("p");
        var parentSection = card.closest("section[id]");
        list.push({
          title: heading.textContent.trim(),
          snippet: para ? para.textContent.trim() : "",
          anchorId: parentSection ? parentSection.id : null, targetEl: card
        });
      });
      return list;
    }

    function escapeHtml(str) {
      return str.replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
      });
    }

    function markMatch(text, q) {
      var idx = text.toLowerCase().indexOf(q);
      if (idx === -1) return escapeHtml(text);
      return escapeHtml(text.slice(0, idx)) + "<mark>" + escapeHtml(text.slice(idx, idx + q.length)) + "</mark>" + escapeHtml(text.slice(idx + q.length));
    }

    // Trims a long snippet down to a window around the match so results
    // stay a consistent, scannable size regardless of source paragraph length.
    function excerpt(text, q) {
      var idx = text.toLowerCase().indexOf(q);
      if (idx === -1 || text.length <= SNIPPET_RADIUS * 2) return text;
      var start = Math.max(0, idx - SNIPPET_RADIUS);
      var end = Math.min(text.length, idx + q.length + SNIPPET_RADIUS);
      return (start > 0 ? "…" : "") + text.slice(start, end) + (end < text.length ? "…" : "");
    }

    function currentMatches() {
      var q = input.value.trim().toLowerCase();
      if (!q) return [];
      return entries.filter(function (e) {
        return e.title.toLowerCase().indexOf(q) !== -1 || e.snippet.toLowerCase().indexOf(q) !== -1;
      }).slice(0, MAX_RESULTS);
    }

    function setActive(index) {
      var items = resultsList.querySelectorAll("li[role='option']");
      items.forEach(function (li, i) { li.classList.toggle("is-active", i === index); });
      if (items[index]) items[index].scrollIntoView({ block: "nearest" });
      activeIndex = index;
    }

    function renderResults() {
      var q = input.value.trim().toLowerCase();
      resultsList.innerHTML = "";
      activeIndex = -1;

      if (!q) {
        resultsList.hidden = true;
        return;
      }
      resultsList.hidden = false;

      var matches = currentMatches();
      if (!matches.length) {
        var empty = document.createElement("li");
        empty.className = "search-empty";
        empty.textContent = "No matches found.";
        resultsList.appendChild(empty);
        return;
      }

      matches.forEach(function (entry) {
        var li = document.createElement("li");
        li.setAttribute("role", "option");
        var snippetText = entry.snippet ? excerpt(entry.snippet, q) : "";
        li.innerHTML =
          '<span class="search-result-title">' + markMatch(entry.title, q) + "</span>" +
          (snippetText ? '<span class="search-result-snippet">' + markMatch(snippetText, q) + "</span>" : "");
        li.addEventListener("click", function () { selectEntry(entry); });
        resultsList.appendChild(li);
      });
    }

    // Smooth-scrolls to the matched element and briefly flashes it.
    function selectEntry(entry) {
      closeDialog();
      if (!entry.targetEl) return;
      var header = document.getElementById("site-header");
      var offset = header ? header.offsetHeight : 0;
      var top = entry.targetEl.getBoundingClientRect().top + window.pageYOffset - offset + 1;
      window.scrollTo({ top: top, behavior: "smooth" });
      if (entry.anchorId) history.pushState(null, "", "#" + entry.anchorId);
      entry.targetEl.classList.add("search-highlight");
      window.setTimeout(function () { entry.targetEl.classList.remove("search-highlight"); }, 1600);
    }

    function onKeydown(event) {
      if (event.key === "Escape") { closeDialog(); return; }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        var down = currentMatches();
        if (down.length) setActive((activeIndex + 1) % down.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        var up = currentMatches();
        if (up.length) setActive((activeIndex - 1 + up.length) % up.length);
      } else if (event.key === "Enter") {
        event.preventDefault();
        var matches = currentMatches();
        if (matches.length) selectEntry(matches[activeIndex >= 0 ? activeIndex : 0]);
      }
    }

    function openDialog() {
      overlay.hidden = false;
      document.body.classList.add("search-open");
      toggle.setAttribute("aria-expanded", "true");
      input.value = "";
      resultsList.hidden = true;
      resultsList.innerHTML = "";
      window.setTimeout(function () { input.focus(); }, 0);
      document.addEventListener("keydown", onKeydown);

      entries = extractEntries();
      // Search should cover the whole page regardless of how far the
      // visitor has scrolled — force any not-yet-loaded sections in now,
      // then rebuild the index once they're actually in the DOM.
      if (window.lightupeduFlushSections) {
        window.lightupeduFlushSections().then(function () {
          entries = extractEntries();
          renderResults();
        });
      }
    }

    function closeDialog() {
      overlay.hidden = true;
      document.body.classList.remove("search-open");
      toggle.setAttribute("aria-expanded", "false");
      document.removeEventListener("keydown", onKeydown);
      toggle.focus();
    }

    toggle.addEventListener("click", openDialog);
    closeBtn.addEventListener("click", closeDialog);
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) closeDialog();
    });
    input.addEventListener("input", renderResults);
  }

  /* ---------------- Get Involved Tabs ---------------- */
  function activateTab(tabName) {
    var tabs = document.querySelectorAll(".tab-btn");
    var panels = document.querySelectorAll(".tab-panel");
    tabs.forEach(function (tab) {
      var isMatch = tab.getAttribute("data-tab") === tabName;
      tab.classList.toggle("is-active", isMatch);
      tab.setAttribute("aria-selected", isMatch ? "true" : "false");
      tab.setAttribute("tabindex", isMatch ? "0" : "-1");
    });
    panels.forEach(function (panel) {
      var isMatch = panel.id === "panel-" + tabName;
      panel.classList.toggle("is-active", isMatch);
      if (isMatch) panel.removeAttribute("hidden"); else panel.setAttribute("hidden", "");
    });
  }

  function initTabs() {
    var tabList = document.querySelector(".tab-list");
    if (!tabList) return;

    tabList.querySelectorAll(".tab-btn").forEach(function (tab) {
      tab.addEventListener("click", function () { activateTab(tab.getAttribute("data-tab")); });
    });

    tabList.addEventListener("keydown", function (event) {
      var tabs = Array.from(tabList.querySelectorAll(".tab-btn"));
      var index = tabs.indexOf(document.activeElement);
      if (index === -1) return;
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        var next = event.key === "ArrowRight" ? (index + 1) % tabs.length : (index - 1 + tabs.length) % tabs.length;
        tabs[next].focus();
        activateTab(tabs[next].getAttribute("data-tab"));
      }
    });
  }

  /* ---------------- Code of Conduct Expand / Print ---------------- */
  function initConduct() {
    var toggle = document.getElementById("conduct-toggle");
    var panel = document.getElementById("conduct-full");
    if (toggle && panel) {
      toggle.addEventListener("click", function () {
        var expanded = toggle.getAttribute("aria-expanded") === "true";
        toggle.setAttribute("aria-expanded", String(!expanded));
        if (expanded) {
          panel.setAttribute("hidden", "");
          toggle.textContent = "Read Full Code of Conduct & Agreement";
        } else {
          panel.removeAttribute("hidden");
          toggle.textContent = "Hide Full Code of Conduct & Agreement";
        }
      });
    }
    // Printing via this button should only output the Code of Conduct,
    // not the whole page — a "print-conduct-only" class on <body> scopes
    // the @media print rules in styles.css. A plain browser Ctrl+P (no
    // click on this button) never gets the class, so it still prints
    // the full page as normal.
    var printBtn = document.getElementById("conduct-print");
    if (printBtn) {
      printBtn.addEventListener("click", function () {
        if (panel) panel.removeAttribute("hidden");
        document.body.classList.add("print-conduct-only");
        window.print();
      });
    }
    window.addEventListener("afterprint", function () {
      document.body.classList.remove("print-conduct-only");
    });
  }

  /* ---------------- Reveal on Scroll ---------------- */
  // Sections load lazily, so this gets called again each time one is
  // inserted — the WeakSet keeps already-observed elements from being
  // handed to the observer a second time.
  var revealObserver = null;
  var revealSeen = new WeakSet();
  function revealObserveNew() {
    var items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in-view"); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
    }
    items.forEach(function (el) {
      if (revealSeen.has(el)) return;
      revealSeen.add(el);
      revealObserver.observe(el);
    });
  }

  /* ---------------- Footer Year ---------------- */
  function initFooterYear() {
    var el = document.getElementById("footer-year");
    if (el) el.textContent = String(new Date().getFullYear());
  }

  /* ---------------- Hash Highlight ---------------- */
  // Landing on the page via a direct link with a hash (e.g. a bookmarked
  // section, or a search result) flashes the matching element, the same
  // way an in-page search jump does — see .search-highlight in
  // css/styles.css.
  function initHashHighlight() {
    if (!location.hash) return;
    var target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    target.classList.add("search-highlight");
    window.setTimeout(function () { target.classList.remove("search-highlight"); }, 1600);
  }

  /* ---------------- Back to Top ---------------- */
  function initBackToTop() {
    var btn = document.getElementById("back-to-top");
    if (!btn) return;
    function update() {
      btn.classList.toggle("is-visible", window.scrollY > 480);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------------- Init ---------------- */
  // js/include.js loads the header + hero immediately and fires
  // "shell-loaded" once they're in the DOM — that's everything above the
  // fold, so wiring here can happen right away. Every other section loads
  // lazily as the visitor scrolls near it and fires "section-loaded" each
  // time one lands; per-section behavior (tabs, conduct expand, the
  // contact form) is wired the moment its own section actually arrives,
  // rather than assuming every section is already present from the start.
  document.addEventListener("lightupedu:shell-loaded", function () {
    initTheme();
    initMobileMenu();
    initHeaderScroll();
    initSmoothScroll();
    initScrollSpy();
    initSiteSearch();
    initBackToTop();
    revealObserveNew();
    paintEmailLinks();
    wireMailtoCtas();

    // A direct link with a hash (e.g. a bookmark to #contact) can't rely
    // on the browser's native fragment scroll on load — the target
    // section may not exist yet, since it hasn't lazy-loaded. Force just
    // that section plus its neighbors in immediately, then jump.
    if (location.hash) {
      var jumpToHash = function () {
        var target = document.querySelector(location.hash);
        if (!target) return;
        var header = document.getElementById("site-header");
        var offset = header ? header.offsetHeight : 0;
        var top = target.getBoundingClientRect().top + window.pageYOffset - offset + 1;
        window.scrollTo({ top: top, behavior: "auto" });
        initHashHighlight();
      };
      if (document.querySelector(location.hash)) {
        jumpToHash();
      } else if (window.lightupeduLoadNeighbors) {
        window.lightupeduLoadNeighbors(location.hash.slice(1)).then(jumpToHash);
      }
    }
  });

  document.addEventListener("lightupedu:section-loaded", function (event) {
    var include = event.detail && event.detail.include;
    scrollSpyObserveNew();
    revealObserveNew();
    paintEmailLinks();
    wireMailtoCtas();

    if (include === "sections/get-involved.html") initTabs();
    if (include === "sections/conduct.html") initConduct();
    if (include === "sections/contact.html") {
      var form = document.getElementById("contact-form");
      if (form) form.addEventListener("submit", handleContactSubmit);
    }
    if (include === "sections/footer.html") initFooterYear();
  });
})();
