/* =========================================================
   LightUp Edu — HTML Partial Loader
   Every [data-include] section starts fetching immediately, in
   parallel — so nothing is waiting on the network once it's
   needed — but only the header and hero (above the fold) are
   inserted into the page right away. Every other section loads
   adjacency-driven: being "on" section N is what triggers N+1
   to load (see js/main.js's scroll-spy, which calls
   lightupeduLoadNext() each time the current section changes),
   so a section is only ever loaded once its immediate
   predecessor is actually in view — never sections further
   ahead that haven't been reached yet.
   Requires the site be served over http(s) — fetch() can't
   read local files under the file:// protocol.
   ========================================================= */

(function () {
  "use strict";

  var placeholders = Array.prototype.slice.call(document.querySelectorAll("[data-include]"));
  // Mirrors the version stamped on <body data-asset-version> in index.html,
  // bumped on every significant change — see documents/initialPrompt.md §2.3.
  var ASSET_VERSION = document.body.getAttribute("data-asset-version") || "0";
  // Header + hero are above the fold on every load — insert them the
  // instant they resolve rather than waiting on scroll position.
  var EAGER_COUNT = 2;
  // Document order of every section id, "home" (eager) through the
  // footer — mirrors index.html's data-include order exactly. Used to
  // find a section's immediate neighbors by position by index.
  var ORDER_IDS = ["home", "mission", "team", "model", "get-involved", "contact", "footer"];

  function fetchInclude(el) {
    var url = el.getAttribute("data-include") + "?v=" + ASSET_VERSION;
    // no-cache forces revalidation on every load so an edited section
    // file is never masked by a browser's heuristically-cached copy.
    return fetch(url, { cache: "no-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error(response.status + " " + response.statusText);
        return response.text();
      })
      .catch(function (err) {
        console.error("LightUp Edu: failed to load " + url, err);
        return '<div style="padding:2rem;text-align:center;color:#b91c1c;font-family:sans-serif">' +
          "Unable to load section: " + url + ". If you opened this file directly from disk, " +
          "serve the folder with a local web server instead (e.g. <code>python3 -m http.server</code>) " +
          "and reload." +
          "</div>";
      });
  }

  // Kick off every fetch now, regardless of insertion timing — this is the
  // "preload" half: by the time a section is actually due to load, its
  // markup is already sitting in memory, so swapping it in is instant.
  var fetches = placeholders.map(fetchInclude);

  var eager = placeholders.slice(0, EAGER_COUNT);
  // lazy[i] corresponds to ORDER_IDS[i + 1] — "home" (ORDER_IDS[0]) is
  // eager and isn't in this array at all.
  var lazy = placeholders.slice(EAGER_COUNT).map(function (el, i) {
    // An empty placeholder <div> has zero height; reserving a rough one
    // keeps the not-yet-loaded section from collapsing the page's scroll
    // room to nothing right at its boundary, in case loading it takes a
    // moment. It's discarded the instant the real section replaces it.
    el.style.minHeight = "480px";
    return { el: el, promise: fetches[EAGER_COUNT + i], include: el.getAttribute("data-include") };
  });

  // Inserts a lazy section once (memoizes the in-flight/insertion promise
  // so repeat calls — e.g. scroll-spy re-triggering on the same section —
  // are no-ops), and resolves once its markup is actually in the DOM.
  function insertLazy(entry) {
    if (!entry.insertPromise) {
      entry.insertPromise = entry.promise.then(function (html) {
        entry.el.outerHTML = html;
        document.dispatchEvent(new CustomEvent("lightupedu:section-loaded", { detail: { include: entry.include } }));
      });
    }
    return entry.insertPromise;
  }

  // orderIndex is a position in ORDER_IDS; 0 ("home") is already eager and
  // out-of-range indices (before home or past the footer) are no-ops —
  // this is what makes the home/Contact Us edge cases (no previous /
  // no next section) resolve harmlessly instead of needing special-casing
  // at every call site.
  function loadByOrderIndex(orderIndex) {
    if (orderIndex <= 0 || orderIndex >= ORDER_IDS.length) return Promise.resolve();
    return insertLazy(lazy[orderIndex - 1]);
  }

  if (!("IntersectionObserver" in window)) {
    // No IO support to drive scroll-spy's adjacency loading — simplest
    // correct fallback is to just load everything up front.
    lazy.forEach(insertLazy);
  }

  // Called by scroll-spy each time a new section becomes the current one:
  // preloads just the next section in document order, so it's already
  // there by the time the visitor scrolls to it naturally. Sections
  // before the current one are never touched here — they either loaded
  // already on the way down, or were loaded explicitly (see below).
  window.lightupeduLoadNext = function (id) {
    var oi = ORDER_IDS.indexOf(id);
    if (oi === -1) return Promise.resolve();
    return loadByOrderIndex(oi + 1);
  };

  // Called when jumping straight to a section — a header/footer nav link,
  // a hero CTA, a search result, or a direct #hash link — rather than
  // scrolling to it naturally. Loads the target plus its immediate
  // neighbors, so arriving there (and nudging slightly up or down right
  // after) never lands on a still-empty section.
  window.lightupeduLoadNeighbors = function (id) {
    var oi = ORDER_IDS.indexOf(id);
    if (oi === -1) return Promise.resolve();
    return Promise.all([
      loadByOrderIndex(oi - 1),
      loadByOrderIndex(oi),
      loadByOrderIndex(oi + 1)
    ]);
  };

  // Forces every not-yet-inserted section to load right now — used only
  // by site search, which needs to search the whole page regardless of
  // how far the visitor has actually scrolled.
  window.lightupeduFlushSections = function () {
    return Promise.all(lazy.map(insertLazy));
  };

  Promise.all(fetches.slice(0, EAGER_COUNT)).then(function (htmls) {
    eager.forEach(function (el, i) { el.outerHTML = htmls[i]; });
    document.dispatchEvent(new CustomEvent("lightupedu:shell-loaded"));
  });
})();
