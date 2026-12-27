# LightUp Edu — Official Website

Static single-page site for **LightUp Edu** (`www.lightupedu.org`), a non-profit academic
support network connecting student volunteers, student mentors, and young learners. One long
scrolling page — Home, Mission, Our Team, Our Model, Code of Conduct, Join Us,
Contact — with a shared header/footer and a floating "back to top" button. Sections below
the fold load one at a time, adjacency-driven by scroll position, rather than all at once
(see Structure below).

Pure HTML5 / CSS3 / vanilla JS — no build step, no framework.

## Running it locally

The page's header, footer, and every section are stitched together at load time via
`fetch()`. That means the browser needs to load the page over `http://`, not
double-click-opened as a local `file://` — `fetch()` can't read local files under `file://`.
Serve the folder with any static server, for example:

```bash
python3 -m http.server 8000
# or: npx serve
```

Then open `http://localhost:8000`. This matches how the site actually runs once deployed
(any real web host serves over http/https), so there's nothing special needed for
production — just for local preview.

**VS Code's "Live Server" extension ("Go Live") is supported**, but only because every
`sections/*.html` file is wrapped in `<body>…</body>`. Here's why that's load-bearing:
Live Server rewrites every `.html` response it serves by injecting a live-reload
`<script>` before the closing `</body>` tag. Our section files are fetched as raw data via
JavaScript (not real page navigations), and when they had no `<body>` tag at all, Live
Server fell back to injecting before *every* `</svg>` instead — and with several inline-SVG
icons per file, that repeated injection corrupted/truncated the response mid-file (verified
directly against a live instance: the footer's icon list silently cut off partway through).
Wrapping each section in `<body>…</body>` gives Live Server exactly one clean injection
point; the wrapper tag itself is then discarded automatically when the browser parses it
into the page via `outerHTML` (a normal HTML fragment-parsing behavior — confirmed no
duplicate `<body>` ends up in the live DOM, and the injected `<script>` never executes since
scripts inserted via `innerHTML`/`outerHTML` are always inert). **When adding a new file to
`sections/`, wrap its content in `<body>…</body>` the same way, or Live Server will corrupt
it again.** `python3 -m http.server` / `npx serve` remain the simplest options if you'd
rather skip Live Server entirely.

## Structure

- `index.html` — the page shell: `<head>` + `data-include` placeholders for the header,
  every content section in order, and the footer, plus a static (not fetched) back-to-top
  button
- `sections/` — one file per section, edit any of these independently:
  - `header.html` — nav bar (anchor links to every section below), logo, search dialog,
    theme dropdown, mobile menu button — loads immediately (above the fold)
  - `landingpage.html` — headline, CTAs, `<section id="home">` — loads immediately (above the fold)
  - `mission.html` — mission, philosophy, core pillars, `<section id="mission">` — loads lazily
  - `team.html` — team member cards (photo, name, role, description), `<section id="team">` — loads lazily
  - `model.html` — 3-card hub diagram (Students / Us / Tutors) plus a Save Money / Save
    Time / Gain Opportunity benefits row, `<section id="model">` — loads lazily
  - `conduct.html` — Code of Conduct summary + expandable full text, `<section id="conduct">` — loads lazily
  - `get-involved.html` — labeled "Join Us" in the nav/heading (id/filename unchanged —
    only the visible text was renamed); tabbed volunteer / mentor / school-partner panels,
    `<section id="get-involved">` — loads lazily
  - `contact.html` — contact form + info cards, `<section id="contact">` — loads lazily
  - `footer.html` — footer links (anchor links to every section above), social icons,
    copyright — loads lazily
- `css/styles.css` — styles, including 5 switchable color themes via CSS variables
- `js/include.js` — starts fetching every `sections/*.html` file immediately in parallel
  (no-cache + cache-busting `?v=`, so edits always show up on reload), so nothing is ever
  waiting on the network once it's needed. The header and hero insert into the page the
  moment they resolve (firing `lightupedu:shell-loaded`); every other section loads
  **adjacency-driven**: being "on" section N (as `main.js`'s scroll-spy determines) is what
  triggers section N+1 to load — nothing loads just because it's getting closer on a fixed
  margin, only because its immediate predecessor is actually in view. Exposes three APIs to
  `main.js`: `window.lightupeduLoadNext(id)` (load only the section after `id` — the organic
  scroll-down case), `window.lightupeduLoadNeighbors(id)` (load `id` plus its immediate
  previous *and* next section — for jumping straight there via nav/CTA/search/hash instead of
  scrolling), and `window.lightupeduFlushSections()` (load genuinely everything — used only by
  site search, which needs to cover the whole page). Home and the footer are the two ends of
  the chain: viewing Home loads only Mission (nothing precedes it), and viewing Contact Us
  loads the footer as its "next" section.
- `js/main.js` — theme switcher, mobile menu, tabs (+ deep-link so a hero CTA can open a
  specific tab), smooth scroll (loads a section's neighbors and jumps to it if it isn't
  loaded yet), scroll-spy nav highlighting (also drives adjacency loading — see above),
  in-page site search (flushes every section before building its index, so results always
  cover the whole page), scroll-reveal animations, Code of Conduct expand/print,
  hash-arrival highlight, back-to-top button, and spider-safe email handling. Listens for
  `lightupedu:shell-loaded` to wire up header/hero-dependent behavior and for
  `lightupedu:section-loaded` to wire up each section's own behavior (tabs, conduct toggle,
  contact form) the moment it actually arrives.

**Editing a file and not seeing the change?** Bump the version number in `<body
data-asset-version="N">` (in `index.html`). It's appended as a cache-busting `?v=N` to every
CSS/JS/section URL, so bumping it guarantees browsers fetch your edit instead of serving a
stale cached copy. Do this any time you touch `css/styles.css`, `js/include.js`,
`js/main.js`, or a `sections/*.html` file. (If you're on Live Server, see the warning above
first — that's a bigger problem than caching.)

## Features

- Lazy, adjacency-driven sections: only the header and hero load up front; being on one
  section loads only the next one in order (never further ahead), preloaded in the
  background so it never visibly pops in — jumping straight to a section via nav, a hero
  CTA, or search loads just that section and its immediate neighbors, not the whole page
- Theme switcher (header dropdown): Warm Wisdom (navy/gold), Growth & Vitality
  (emerald/teal), Tropical Sunset (coral/turquoise), Electric Spark (midnight/cyan),
  Playground Pop (royal-blue/orange/yellow — a playful, gender-neutral option for
  elementary/middle-school visitors) — persisted in `localStorage`
- Every theme's text contrast is WCAG-checked, not eyeballed — see
  `documents/initialPrompt.md` §2.4 for the specific ratios and what `--c-accent-ink`
  (a darkened per-theme accent used for text on light backgrounds) fixes
- In-page site search: a header icon opens a modal with live-filtered results pulled from
  this page's sections and cards (indexed client-side, no backend) — selecting a result
  smooth-scrolls to it and briefly flashes it
- Floating back-to-top button: appears after scrolling past the hero, smooth-scrolls to the
  top on click
- Spider-protected contact email: the address is assembled at runtime in JS, never
  present as plain text in the HTML source
- Contact form opens the visitor's email client via `mailto:` with the message
  pre-filled
- Fully responsive, mobile-first layout with a slide-out mobile nav
- Scroll-spy nav highlighting: the header link for whichever section is in view is
  auto-highlighted via `IntersectionObserver`
- Footer social links: LinkedIn, X, Instagram, TikTok, Facebook, Pinterest, YouTube,
  GitHub — TikTok and Pinterest included specifically for reach into student/young-learner
  and parent audiences
