# Prompt Specification for AI Web Developer: LightUp Edu Official Website

> **This file is the living source of truth for the site.** It should always describe
> what's actually built, closely enough that regenerating the site from this file alone
> would reproduce it. Whenever a significant change is made to the site (new section,
> restructured architecture, changed behavior, new deliverable), update this file
> in the same change.

You are an expert front-end web developer and UI/UX designer. Your task is to build a complete, professional, highly polished, modern **single-page** static website for **LightUp Edu** (`www.lightupedu.org`), a non-profit academic network — one long scrolling page with a section per topic (Home, Mission, Our Team, Our Model, Code of Conduct, Join Us, Contact), tied together by a shared header/footer. The header nav links jump straight to each section by anchor, and the header link for whichever section is currently in view is auto-highlighted as the visitor scrolls. A floating "back to top" button appears once the visitor has scrolled past the hero, for quickly returning to the top of the page without hunting for the header.

The website must be built using pure **HTML5**, **CSS3**, and modern vanilla **JavaScript** (ES6+, wrapped in IIFEs). No backend/server code and no build framework or bundler — but the page loads its header/footer and every section at runtime via `fetch()` (see Architecture below), which means it must be **served over http(s)**, not opened as a bare `file://` document. This matches how it actually runs once deployed.

> **VS Code's "Live Server" extension ("Go Live") works with this project, but only
> because every `sections/*.html` file is wrapped in `<body>…</body>`** — see §2.3's
> Modular file-per-section architecture bullet for why that wrapper is load-bearing, not
> decorative. `python3 -m http.server` / `npx serve` remain fine alternatives if you'd
> rather not use an editor extension at all.

---

## 1. Project Overview & Brand Identity

* **Organization Name:** LightUp Edu
* **Tagline:** Igniting Potential. Multiplying Success. / One Spark, A Network of Wisdom.
* **Domain:** `www.lightupedu.org`
* **Contact Email:** `info@lightupedu.org` — never present as plain text in any HTML source; assembled at runtime in JS (see §5).
* **Core Vision:** A structured non-profit academic support network connecting motivated high school student volunteers with younger learners, guided and overseen by student mentors. Built on the "pay-it-forward" model — one spark lights many others.
* **Tone & Perception:** Serious, professional, inspiring, trustworthy, highly organized, and youth-empowered.

---

## 2. Technical Requirements & Architecture

1. **Stack:** Pure HTML5, CSS3 (CSS variables for theming), vanilla JavaScript. No npm dependencies; two Google Fonts loaded via CDN `<link>` tags (Outfit for headings, Inter for body). No icon-font CDN — all icons (logo flame, pillar/model icons, checklist marks, social icons, back-to-top arrow) are inline SVG, so the page has zero icon-library dependency.
2. **Responsive Design:** Mobile-first, fully responsive across mobile / tablet / laptop / wide desktop. Breakpoints at `980px` and `760px` (plus tweaks at `480px` and `420px` for the header). The header nav collapses to the hamburger menu at `1380px` rather than `760px`: `.site-header` has a fixed height (`--header-h`) and `.hero`'s `padding-top` is a `calc()` off that same value, so the nav-links row can't merely avoid *horizontal* overflow the way a normal flex row could — if it wraps to a second line at all, that extra line has nowhere to go and visually overlaps the hero underneath. `1380px` is the measured point below which 7 nav links + the search/theme/CTA controls stop fitting on one line.
3. **Single-page, file-per-section architecture, loaded lazily:**
   * The site is **one root-level shell**, `index.html`: a `<head>` with the page's `<title>`/meta description, plus `data-include` placeholders in document order — `sections/header.html`, then every content section, then `sections/footer.html`. Content sections load in the same order the header nav lists them: `sections/landingpage.html` (Home), `sections/mission.html`, `sections/team.html`, `sections/model.html`, `sections/conduct.html`, `sections/get-involved.html`, `sections/contact.html`.
   * Each content section is a `<section id="…">` (`home`, `mission`, `team`, `model`, `conduct`, `get-involved`, `contact`) — that id is what header/footer nav links point at (`href="#mission"`, etc.) and what scroll-spy and search-result jumps target. Note `get-involved` is the section's internal id/filename — its visible nav label and heading eyebrow both read "Join Us" (renamed from "Get Involved" for a punchier CTA-style label); id and filename were deliberately left alone since they're invisible to visitors, mirroring how `team`/`conduct`/`contact` already differ from their own visible labels ("Our Team"/"Code of Conduct"/"Contact Us").
   * Each section file lives under `sections/` and contains only that section's markup wrapped in `<body>…</body>` (no `<html>`/`<head>` — just `<body>`). **The `<body>` wrapper is required, not stylistic:** when a fetched fragment has no `<body>` tag at all, VS Code's "Live Server" extension (which rewrites every `.html` response it serves to inject a live-reload `<script>`, targeting the closing `</body>`) falls back to injecting before *every* `</svg>` it finds instead — and repeated injection into a file with several inline-SVG icons was confirmed (by inspecting the raw served bytes directly) to corrupt/truncate the response mid-file. Wrapping in `<body>` gives it exactly one clean injection point. This is safe on the receiving end: when `include.js` assigns the fetched text to a placeholder's `outerHTML`, the browser's HTML fragment-parsing algorithm discards `<body>` start/end tags and keeps only their contents (confirmed empirically: no duplicate `<body>` ends up in the live DOM), and any script Live Server injected is inert anyway — script tags inserted via `innerHTML`/`outerHTML` never execute. **Any new file added to `sections/` must follow the same `<body>…</body>` wrapper convention.**
   * `js/include.js` runs first on page load and starts `fetch()`ing **every** `[data-include]` target immediately, in parallel, with `{ cache: "no-cache" }` (forces revalidation so an edited section file is never masked by a browser's heuristically-cached copy of the old one) — this is the "preload" half, so nothing is ever waiting on the network once a section is actually needed. Whether/when each one is *inserted* is a separate, deliberately narrow decision: the header and hero (above the fold) swap in the instant they resolve and `include.js` fires `lightupedu:shell-loaded`. Every other section loads **adjacency-driven** rather than via a generic "N px below the viewport" margin: `include.js` keeps `ORDER_IDS`, the document order of every section id from `home` through `footer`, and exposes `window.lightupeduLoadNext(id)`, which loads only the section immediately *after* `id` in that order. `js/main.js`'s scroll-spy calls this every time the "current" section (the one the visitor is actually on) changes — so being on section N is what loads N+1, and nothing further ahead ever loads just because it's getting closer. Because an empty placeholder `<div>` has zero height, `include.js` gives each not-yet-loaded placeholder a `min-height` so the page's scroll room doesn't collapse to nothing right at a section boundary while its neighbor is (briefly) still loading. If a fetch fails (e.g. the page was opened as `file://`), that section's slot shows an inline error message telling the developer to serve the folder over http instead.
   * **Edge cases:** `home` (index 0 in `ORDER_IDS`) has no previous section, and `footer` (the last index) has no next — `loadByOrderIndex()` treats any out-of-range index as a no-op, so both ends resolve harmlessly without needing special-casing at the call site. Concretely: viewing Home loads only Mission (there's nothing before Home to also load); viewing Contact Us loads the footer as its "next" (the footer is the true last item in `ORDER_IDS`, one slot past Contact Us, so it arrives right on schedule instead of requiring a separate rule); nothing ever tries to load past the footer.
   * `include.js` also exposes two more targeted APIs, both returning a `Promise` that resolves once their DOM insertion is actually done:
     * `window.lightupeduLoadNeighbors(id)` — loads `id` plus its immediate previous *and* next section (not everything remaining). Used whenever something jumps straight to a section instead of scrolling to it naturally: a header/footer nav link, a hero CTA, a site-search result, or landing on the page via a direct link with a hash (e.g. a bookmark to `#contact`). Loading just the target's neighbors — rather than flushing the whole remaining page — means clicking "Mission" doesn't also load Contact Us; nudging slightly up or down from wherever the visitor landed just never hits a blank section.
     * `window.lightupeduFlushSections()` — forces genuinely everything not-yet-inserted to load. This one **is** used for "the whole page, regardless of scroll position" cases: only the search dialog, since a visitor searching expects results across the whole site, not just whatever they've scrolled past so far.
   * **Cache-busting:** `index.html`'s `<body data-asset-version="N">` holds a version token that's also appended as `?v=N` to `css/styles.css`, `js/include.js`, `js/main.js` `<link>`/`<script>` tags and to every `sections/*.html` fetch (`include.js` reads the same `data-asset-version` attribute and appends it). This guards against a real failure mode hit during development: a browser's HTTP heuristic cache silently serving a stale/edited-away version of a section or script with no visible error — `cache: "no-cache"` alone doesn't help if the *already-loaded* `include.js` itself is the stale copy. **Bump this version number whenever you edit `css/styles.css`, `js/include.js`, `js/main.js`, or any `sections/*.html` file.**
   * `js/main.js` does **not** initialize on `DOMContentLoaded`. It listens for `lightupedu:shell-loaded` to wire up everything that only depends on the header/hero (theme, mobile menu, smooth scroll, scroll-spy, search, back-to-top), and separately for `lightupedu:section-loaded` to wire up behavior that depends on one specific section once it actually arrives (Join Us's tabs, the Code of Conduct expand/print toggle, the contact form's submit handler) — rather than assuming every section is already in the DOM from the start. Scroll-spy and the reveal-on-scroll `IntersectionObserver` re-scan for newly-added targets on every `section-loaded` event too, since sections they need to observe keep arriving over time instead of all being present at once.
   * Editing any one file under `sections/` (or `css/styles.css`, or a single function in `js/main.js`) should never require touching the others. This is the point of the split — keep it true when adding new sections.
4. **Theme / Color Scheme Selector:**
   * Fixed header `<select id="theme-select">` (in `sections/header.html`) switches between 5 themes live, no reload. Selection is persisted to `localStorage` under the key `lightupedu-theme` and re-applied on load.
   * Implemented as CSS custom properties on `:root[data-theme="…"]` in `css/styles.css`. The `data-theme` attribute values (used in code) and their dropdown labels (shown to visitors) are:

     | `data-theme` value | Dropdown label | Primary (dark) | Accent | Light bg |
     |---|---|---|---|---|
     | `navy-gold` (default) | Warm Wisdom | `#0f172a` | `#f59e0b` | `#f8fafc` |
     | `emerald-teal` | Growth & Vitality | `#064e3b` | `#12c8b7` | `#f0fdf4` |
     | `tropical-sunset` | Tropical Sunset | `#0d3b4f` | `#ff7a59` (+ `#2dd4bf` as `--c-accent-2`) | `#fff8f2` |
     | `midnight-spark` | Electric Spark | `#090d16` | `#38bdf8` (+ `#fbbf24` as `--c-accent-2`) | `#ffffff` |
     | `playground-pop` | Playground Pop | `#1e3a8a` | `#fb923c` (+ `#facc15` as `--c-accent-2`) | `#eff6ff` |

     `tropical-sunset` replaced an earlier "Classic Authority" slate/crimson theme — it read
     as too formal/corporate for a youth-energy org and overlapped tonally with nothing else,
     while also not feeling distinct from `midnight-spark`'s cyber energy. Tropical Sunset
     (Hawaii-inspired: coral/orange sunset + turquoise ocean over a deep dusk-teal primary)
     gives a fourth theme that reads as youthful/energetic without duplicating the electric/
     cyber territory `midnight-spark` already covers.

     `playground-pop` is a fifth theme added specifically for the site's youngest visitors —
     elementary/middle-school students, not just the high-school-age volunteers the other
     themes speak to. An earlier version of this theme ("Bubblegum Pop": grape purple + hot
     pink) was replaced after user feedback that it read as feminine-coded rather than
     broadly kid-appealing — `playground-pop` instead uses a gender-neutral royal-blue +
     orange + sunshine-yellow triad (playground-equipment/toy-primary-colors territory, not
     tied to either gender), while keeping the same "distinctly playful/candy-colored rather
     than professional-with-energy" goal. It's purely a CSS variable swap like the other
     themes — no separate animation/layout system — added as an opt-in dropdown option, not
     the default (`navy-gold` stays index 0 / first-load default: the org's baseline tone
     toward donors/schools/parents stays professional; a visitor — a student, most likely —
     chooses this one themselves).

   * Each theme also defines `--c-bg-alt`, `--c-surface`, `--c-text`, `--c-text-soft`, `--c-on-primary`, `--c-border`, and **`--c-accent-ink`** — see the top of `css/styles.css` for exact values.

   * **Contrast is computed, not eyeballed.** An early pass across all themes (WCAG relative-luminance contrast ratios, computed with a script, not judged visually) found several systemic failures as low as ~1.9:1 against a 4.5:1 (normal text) / 3:1 (large text/UI) AA bar:
     * `--c-accent` used as literal text color directly on a **light** background (`.section-eyebrow`, outline-button text, `.model-step-number`, `.team-caption`, `.form-hint`, `.email-link`, icon glyphs on tinted-accent chips) failed on **every** theme — an accent hue picked to "pop" is not automatically dark/saturated enough to read as small text on a light surface. Fix: **`--c-accent-ink`**, a darkened variant of the same hue (computed to clear 4.5:1 against both `--c-bg` and the harder-to-clear `--c-bg-alt`), used in those specific selectors instead of raw `--c-accent`. `--c-accent` itself is unchanged and still used wherever it sits on `--c-primary` (logo, hero eyebrow/heading span, hero stats, footer link hover) or as a button/badge *background* (`.btn-primary`, `.model-icon-hub`, conduct step-number badges) — those measured fine.
     * Two themes' `--c-primary`-on-`--c-accent` (button text) and `--c-accent`-on-`--c-primary` (logo/eyebrow) both measured as low as ~2.3–2.6:1: Emerald & Teal's original accent (`#0d9488`) and the theme that's now `playground-pop`. Fix: picked/brightened each theme's base `--c-accent` (not a separate variable) until *both* directions clear ≥4.5:1 — Emerald & Teal's accent moved from `#0d9488` to `#12c8b7`; `playground-pop`'s accent (`#fb923c`) was chosen to satisfy this from the start.
     * Header/footer text sits on `--c-primary` at reduced opacity (`rgba(255,255,255,N)`) rather than a per-theme color, so a lighter `--c-primary` narrows the margin fastest there — this was the concrete failure in the original Bubblegum Pop theme (footer copyright text measured ~2.85:1). Fix: bumped the three lowest global opacities — `.footer-brand p` / `.footer-links a` `0.65→0.75`, `.footer-bottom` (copyright) `0.5→0.65` — which cleared every theme's primary with margin to spare (`navy-gold`/`midnight-spark`'s very dark primaries measure north of 8:1 even at the old opacities; the bump specifically protects the lighter primaries like `playground-pop`'s royal blue).
     * `.check-list` bullet checkmarks (an SVG mask, rendered in `--c-accent`) had the same on-light-background problem as `.section-eyebrow` — moved to `--c-accent-ink` too.
5. **Spider-Protected Email Link (Antispam JS):**
   * `info@lightupedu.org` never appears as literal text in any `.html` file — every email-displaying element in the markup uses a placeholder (`Loading…`) and the class `js-email-link`.
   * `js/main.js` builds the address at runtime from parts (`String.fromCharCode` for the user part, an array `.join()` for the domain) and, on init, paints every `.js-email-link` element's `textContent` and `href="mailto:…"` from that constructed value.
   * The contact form (§3, Contact section) and the three Join Us tab CTA buttons (class `js-mailto-cta`, `data-role` + `data-subject` attributes) build a full `mailto:` URL with an encoded subject/body on click/submit, using the same runtime-constructed address. See §5 for the exact reference implementation.

---

## 3. Navigation & Site Structure

Single fixed nav bar in `sections/header.html`: LightUp Edu logo (→ `#home`), nav links — Home, Mission, Our Team, Our Model, Code of Conduct, Join Us, Contact Us, in that order — a search icon button, theme dropdown, and a "Join as Volunteer / Tutor" CTA (→ `#get-involved`). A hamburger `#menu-toggle` reveals a slide-down mobile nav under `1380px` (see §2.2 for why the threshold is that high). Every nav link is a same-page `<a href="#…">` anchor matching one of the section ids listed in §2.3.

**Scroll-spy nav highlighting:** `initScrollSpy()` in `js/main.js` uses an `IntersectionObserver` over every `main > section[id]` to track which section is currently in view, and toggles the `is-current` class (white text + persistent underline, in `css/styles.css`) onto whichever `#nav-links a[href="#…"]` matches it. This is what makes the single scrolling page still show "where you are" at a glance, the same way the old page-based `data-page` highlighting did for separate pages.

**Back to top:** a floating circular button (`#back-to-top`, fixed-position via `.back-to-top` in `css/styles.css`) fades in once the visitor scrolls past `480px` and smooth-scrolls back to the top on click — see `initBackToTop()` in `js/main.js`. It's static markup in `index.html` itself rather than a `data-include`d section: `sections/footer.html` loads lazily along with the rest of the page's content, but this button needs to be usable long before a visitor scrolls that far down. This is the one navigation affordance the page needed after moving away from a "Previous / Next" page-flow bar: a fast way back up on a long page, without adding a second scroll-direction control (no floating "down" button — the page's own content is the "next" affordance).

**Site search:** `#search-toggle` is a plain icon button (fixed size at every width — it never has to compete with an expanding input for header space). Clicking it opens `#search-overlay`, a centered modal dialog (`#search-dialog`) with a text input and a live results list below it — no backend, no external search index. `initSiteSearch()` in `js/main.js`:
  * On init, builds an in-memory index straight from the live DOM: every `section[id]` (title from its `h1`/`h2`, snippet from `.section-lead`/`.hero-lead`) plus every `.pillar-card` / `.team-card` / `.model-card` / `.conduct-item` / `.info-card` (title from its `h3`, snippet from its `p`) — so a result can point at one specific card, not just its whole parent section.
  * On each keystroke, filters that index (case-insensitive substring match against title + snippet), renders up to 6 `<li role="option">` results with the matched text wrapped in `<mark>`, and shows "No matches found." for zero results.
  * Supports `ArrowUp`/`ArrowDown` to move an `.is-active` result and `Enter` to select it (or the first result if none is highlighted), plus `Escape`, backdrop click, and the `✕` button to close.
  * Selecting a result closes the dialog, smooth-scrolls to that element (reusing the header-offset math from `initSmoothScroll`), updates the URL hash, and briefly flashes it via `.search-highlight` / `@keyframes searchFlash` in `css/styles.css`.
  * Content inside `[hidden]` panels (the collapsed Code of Conduct full text, inactive Join Us tabs) is intentionally not indexed, to avoid jumping to something not currently visible or rendered.

**Join Us tab deep-links:** the three Join Us tabs (`data-tab="students|mentors|schools"`) are switched by `activateTab()` in `js/main.js`, called either by clicking a tab directly or by a same-page CTA. The hero's *Become a Volunteer* / *Partner with Us* buttons carry both `href="#get-involved"` (so `initSmoothScroll` scrolls there) and `data-tab-target="students"` / `data-tab-target="schools"` — `initSmoothScroll`'s click handler checks for that attribute after scrolling and calls `activateTab()` directly, since it's a same-page click handler and doesn't need a hash round-trip to do it.

### Sections (each its own file under `sections/`, injected into `index.html`'s `<main>` in this order):

1. **Home** (`sections/landingpage.html`, `<section id="home">`). Animated flame-orange radial glow + 5 floating "spark" dots (pure CSS `@keyframes`, `prefers-reduced-motion` disables them). Eyebrow *"Igniting Potential. Multiplying Success."*, headline *"Light up **Equal Opportunity in the AI Era.**"* (the `<span class="accent-text">` wraps everything from "Equal" on), sub-headline framing the org's core AI-era argument — AI has made raw information nearly free, but academic achievement still needs consistency/accountability/mentorship, which is what LightUp Edu actually provides — 3 CTAs (*Become a Volunteer* → Join Us's Students tab, *Partner with Us* → Join Us's Schools tab, *Learn Our Model* → Our Model), and a 3-stat `<dl>` (1 / 3 / ∞).

2. **Mission** (`sections/mission.html`, `<section id="mission">`). Pay-it-forward philosophy intro under the eyebrow "Our Mission" and heading "One Candle Lights Many Others" — its lead paragraph deliberately continues the Home hero's AI-era argument rather than repeating a generic "students need mentorship" pitch: AI has made facts/explanations nearly free, but that was never really the bottleneck — consistency, accountability, and a mentor noticing when something isn't clicking is what a generic AI tool can't provide, and what LightUp Edu's near-peer mentors do instead. The Academic Excellence pillar card echoes the same point in miniature ("not just AI-generated answers or short-term homework help"). Below that: a 2-panel "Who We Are" / "Our Philosophy" grid, then 3 pillar cards with inline-SVG icons: Academic Excellence, Leadership Development, Community Impact.

3. **Our Team** (`sections/team.html`, `<section id="team">`). "Meet the Team" — a centered 2-card `.team-grid` (`.team-card`), each with a circular `.team-photo` (placeholder inline-SVG person icon; swap for `<img src="assets/imgs/team/…">` per person), name, role caption, and a short description. The two founders: **Karen Jia** (Co-Founder) and **Kalie Jia** (Co-Founder & CTO).

4. **Our Model** (`sections/model.html`, `<section id="model">`, eyebrow "Our Operating Model", heading "How It Works" — deliberately warmer/more human than an earlier "Our System", which read as software-product-y for a nonprofit). Lead paragraph leads with "As a nonprofit" and previews three benefits (save money / save time / gain opportunity — see below) in plain, non-salesy language. A 3-card hub diagram (dotted connector line between them, stacks vertically under `980px`): **Students** (free small-group lessons) — **Us — LightUp Edu** (`.model-card-hub`/`.model-icon-hub`, visually emphasized as the connecting "hub" card: `rgba(accent,.08)` background, `1.05` scale; copy explicitly says "We're the nonprofit behind it all") — **Tutors** (high schoolers, grades 9–12, leading sessions). Below that, a second 3-card `.pillars` row (reusing the same generic component Mission uses for its pillar cards — not section-scoped) makes the lead paragraph's preview concrete: **Save Money**, **Save Time** (specifically *communication* time — scheduling/coordinating, not time in session), **Gain Opportunity** (opportunity-cost framing, plus — echoing Home/Mission's AI-era argument — the network itself surfaces opportunities a family wouldn't otherwise find). `.model-steps` got a `margin-bottom` added specifically to give this second row proper spacing, mirroring how `.grid-2` already spaces itself from Mission's pillar row.

   **Copy tone for this section specifically:** went through two rounds of user feedback worth preserving as constraints for future edits here. (1) The Save Time benefit originally named "after-school center" directly as a point of comparison — flagged as reading like an attack on a competitor's business model rather than a benefit of ours, so it was rewritten to describe only what LightUp Edu *is* (simple, direct, online scheduling), never what an alternative isn't. (2) A full copy pass afterward was explicitly asked to sound like "a professional marketing person" while remembering **this is a nonprofit, not a profit-oriented business** — attractive and warm, not aggressive. Concretely that meant cutting sales-slogan phrasing ("100% free, always — no tuition, no hidden fees" → "LightUp Edu is completely free, and always will be — because a caring mentor shouldn't be out of reach for any student or family") and corporate jargon ("logistics," "reinvested" → "what matters most"). Keep new copy in this section closer to how a nonprofit talks about its own mission than how a SaaS product markets itself — genuine and specific beats punchy and generic here.

5. **Code of Conduct** (`sections/conduct.html`, `<section id="conduct">`). 3 summary cards (Safety First / Respect & Integrity / Accountability), then a `#conduct-toggle` button that expands `#conduct-full` (a 9-point numbered Code of Conduct & Agreement) in place, plus a "Print / Save as PDF" button (`#conduct-print`, `window.print()`) inside the expanded panel — this is the "downloadable" mechanism; there is no separate PDF asset. Clicking that button first adds a `print-conduct-only` class to `<body>` (removed again on the `afterprint` event), which a `@media print` block in `css/styles.css` uses to hide everything except `#conduct-full` (including the header, footer, and back-to-top button) — so the print/PDF output is just the Code of Conduct text, not the whole page. A plain browser print (Ctrl+P, no click on this button) never gets that class and still prints the full page as normal.

6. **Join Us** (`sections/get-involved.html`, `<section id="get-involved">` — label reads "Join Us"; id/filename kept as `get-involved` since it's not visitor-facing, see §2.3). ARIA tablist (`role="tablist"`, arrow-key navigation) with 3 tabs — *For Students / Tutors*, *For Student Tutors / Mentors*, *For School Partners* — each panel has a description, a checklist, and a `js-mailto-cta` button pre-tagged with its role/subject. Opens directly to a specific tab when arrived at via a hero CTA (see the tab deep-link note above). This section moved from position 5 (right after Our Model) to position 6 (right after Code of Conduct, right before Contact) — the CTA to join now comes only after a visitor has seen the safety/standards expectations, immediately before the ask to reach out.

7. **Contact** (`sections/contact.html`, `<section id="contact">`). Form fields: Full Name, Role (`<select>`: Student / Parent / School Official / Prospective Tutor / Other), Subject, Message. Submit builds and navigates to a `mailto:` URL (see §5) and shows a status line (`aria-live="polite"`) rather than actually submitting anywhere — there is no backend. Info cards: Location, Operating Hours, Response Time, Email (also a `js-email-link`).

`sections/footer.html` — Brand blurb + obfuscated email link, quick-link nav (mirrors the header nav, same `#anchor` links), inline-SVG social icons bar under a "Follow Us" heading (LinkedIn, X, Instagram, TikTok, Facebook, Pinterest, YouTube, GitHub — currently linking to each platform's homepage as placeholders). TikTok and Pinterest were added deliberately alongside Instagram/Facebook because they're the platforms with the strongest reach into this org's two core audiences: TikTok for student volunteers/young learners, Pinterest for parents. Copyright line's year (`#footer-year`) is set from `new Date().getFullYear()` at runtime, not hardcoded. (The floating `#back-to-top` button lives in `index.html` itself, not here — see the Back to Top note above.)

---

## 4. Design & Styling Guidelines

* **Typography:** `Outfit` (headings, weights 400–800) / `Inter` (body, weights 400–700), both via Google Fonts CDN `<link>` in the `<head>`.
* **UI Components:** Glassmorphism header (`backdrop-filter: blur`), pill-shaped buttons (3 variants: `btn-primary`, `btn-outline`, `btn-ghost`, each themed via CSS vars), card drop-shadows (`--shadow-sm/md/lg`), `12px`–`20px` radii (`--radius-sm/md/lg`), a floating `.back-to-top` circular button.
* **Visual Polish:** Hero glow pulse + floating spark keyframe animations; hover lift on cards/buttons; underline-sweep on nav links; sticky header gains a shadow past `12px` scroll (`initHeaderScroll` in `main.js`); scroll-reveal fade/slide-up on most content blocks via `.reveal` + `IntersectionObserver` (`initReveal`), with a `prefers-reduced-motion` fallback that shows everything immediately.
* **Accessibility:** Skip-to-content link (`#main` anchor), `:focus-visible` outline in the accent color, ARIA roles/states on the tablist and mobile menu toggle, `aria-live` status text on the contact form, keyboard arrow-key tab navigation. Contrast has been spot-checked across all 4 themes.

---

## 5. Reference Implementation: Email Obfuscation & Handlers

This is the actual pattern used in `js/main.js` — keep new email-touching code consistent with it rather than re-deriving a different obfuscation scheme.

```javascript
// Built at runtime so the address never appears as plain text in HTML.
var EMAIL_USER = String.fromCharCode(105, 110, 102, 111); // "info"
var EMAIL_DOMAIN = ["lightupedu", "org"].join(".");

function getContactEmail() {
  return EMAIL_USER + "@" + EMAIL_DOMAIN;
}

// Paints every element with class "js-email-link" (placeholder text
// "Loading…" in the HTML) with the real address + mailto href.
function paintEmailLinks() {
  var email = getContactEmail();
  document.querySelectorAll(".js-email-link").forEach(function (link) {
    link.textContent = email;
    link.setAttribute("href", "mailto:" + email);
  });
}

// Contact form submit handler.
function handleContactSubmit(event) {
  event.preventDefault();
  var name = document.getElementById("contact-name").value.trim();
  var role = document.getElementById("contact-role").value;
  var subjectField = document.getElementById("contact-subject").value.trim();
  var message = document.getElementById("contact-message").value.trim();
  if (!name || !role || !subjectField || !message) { /* show inline hint, return */ return; }

  var subject = encodeURIComponent(subjectField + " — LightUp Edu Website [" + role + "]");
  var body = encodeURIComponent("Name: " + name + "\nRole: " + role + "\n\nMessage:\n" + message);
  window.location.href = "mailto:" + getContactEmail() + "?subject=" + subject + "&body=" + body;
}
```

All of the above only runs after the relevant section has actually loaded — `lightupedu:shell-loaded` for header/hero-dependent setup, `lightupedu:section-loaded` per lazy section — see §2.3.

---

## 6. Deliverables / File Layout

```
index.html                    Page shell — <head> + header/hero/mission/team/model/
                               conduct/get-involved/contact/footer includes + the static
                               back-to-top button
css/styles.css                all styling: reset, theme vars (×5), components, back-to-top,
                               animations, print (conduct-only), responsive
js/include.js                 fetches every sections/*.html immediately (preload); inserts
                               header+hero right away (lightupedu:shell-loaded) and every
                               other section only once scrolled near (lightupedu:section-
                               loaded per section); exposes window.lightupeduFlushSections()
                               to force-load the rest on demand
js/main.js                    theme switcher, mobile menu, tabs (+ hero CTA tab deep-link),
                               smooth scroll (flushes + jumps to not-yet-loaded sections),
                               scroll-spy nav highlighting, in-page site search (flushes
                               before building its index), reveal-on-scroll, conduct
                               expand/print (scoped to just the conduct text), hash-arrival
                               highlight, back-to-top button, email obfuscation + mailto
                               handlers, footer year
sections/header.html          nav bar (#anchor links + search icon/dialog)
sections/landingpage.html       hero (Home section)
sections/mission.html         mission / pillars
sections/team.html            team member cards (photo, name, role, description)
sections/model.html           3-card hub diagram (Students / Us / Tutors) + a Save Money /
                               Save Time / Gain Opportunity benefits row
sections/conduct.html         code of conduct summary + expandable full text
sections/get-involved.html    "Join Us" — tabbed volunteer/tutor/school panels (id/filename
                               kept as get-involved; only the visible label changed)
sections/contact.html         contact form + info cards
sections/footer.html          footer (#anchor links)
README.md                     structure + local-dev instructions (needs an http server; see §2.3)
```

Running locally requires a static file server (e.g. `python3 -m http.server`) rather than opening the page directly — see the README.
