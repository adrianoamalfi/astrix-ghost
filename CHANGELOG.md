# Changelog

All notable changes to Astrix. Downloadable theme packages live on the
[releases page](https://github.com/adrianoamalfi/astrix-ghost/releases).

## 0.7.0 — Photos (unreleased)

Posts tagged `#photos` get their own index and photo reader. See
`routes.example.yaml` for the optional collection setup; without it the theme
renders as before.

### New

- **Photos index.** `photos.hbs` shows photo posts as an uncropped grid with
  gallery counts, infinite scroll and classic pagination as the no-JS fallback.
  Returning from a story restores the loaded batches and the scroll position.
- **Photo reader.** A dedicated viewer with swipe, arrow-key navigation, a
  filmstrip, a single position indicator and previous/next gallery links.
- **Zoom.** The lightbox zooms photographs 2× (button, click or `+` / `-` / `0`),
  pans by drag and returns to the selected slide on close.
- **Translations.** New strings in all seven locales.

### Notes

- Camera data (EXIF) display is not part of this release.
- On a live site, merge the `/photos/` collection from `routes.example.yaml` into your
  existing `routes.yaml`, using your current permalink in both collections.

### Maintenance

- Updated the Astryx CLI, core and neutral theme packages to 0.7.29 and rebuilt
  the vendored tokens and CSS assets.
- Updated the build and test toolchain: Vitest 5, Puppeteer 26, concurrently 10,
  postcss-cli 12, postcss-import 17 and cssnano 10.2, plus compatible
  transitive dependencies.
- Kept jsdom on 29: version 31 requires Node 22.22.2, above the theme's 22.17
  minimum.

## 0.6.1 — Build maintenance

- Migrate the CSS build to cssnano 10 while preserving the theme's color, font and calculation settings.
- Update Vite, esbuild, cross-spawn and source-map-js. The new CSS toolchain removes css-what from the dependency tree.

## 0.6.0 — Pulse collection and maintenance

Adds an image-led Pulse collection index with the latest digest featured above
the earlier entries. Updates the Astryx design-system packages to 0.7.11 and
refreshes the build, lint, and accessibility toolchain.

### New

- **Pulse collection template.** `custom-pulse.hbs` gives the latest post a
  prominent responsive image, excerpt, date and reading time; older posts use
  Astrix's existing list-card partial. Add the `/pulse/` collection mapping in
  Ghost's `content/settings/routes.yaml` to activate it. The README includes
  the production route snippet.

### Maintenance

- Updated Astryx CLI, core and neutral theme packages to 0.7.11; rebuilt the
  vendored tokens and CSS assets.
- Updated compatible lint, accessibility, Ghost scan, PostCSS, and formatting
  dependencies. Pinned `minimatch` to the patched 11.x line for ESLint and
  Ghost scan transitive dependencies.
- Kept the contributor Node minimum at 22.17 by using the current jsdom stable
  line, which supports the project's existing runtime range.
- Improved contrast for accent fills and kicker text across light and dark
  schemes; the rendered accessibility check now covers the Pulse route.

## 0.5.0 — External link icons

The first feature release since 0.4.1. Post and page bodies now make it clear
when a link leaves the publication: external links carry a small icon, the
service's own mark when it is recognized, and open in a new tab. Internal
links, anchors and non-web schemes keep the reading experience unchanged.

### New

- **External links in post and page bodies show an icon.** `external-links.js`
  classifies every link inside `.gh-content` after Ghost renders the content.
  A link to another host gets a 0.85em icon after its text: the service icon
  for a recognized brand, the generic Feather `external-link` mark otherwise.
  The icon inherits `currentColor`, sits at reduced opacity at rest, reaches
  full opacity on hover and keyboard focus, and is hidden in print. The brand
  icon replaces the generic mark; there is never more than one.
- **External links open in a new tab.** The module sets `target="_blank"` and
  adds `noopener` and `noreferrer` to `rel`, preserving existing `nofollow`,
  `sponsored` and `ugc` tokens without duplicates. `href` and link text are
  not modified.
- **Recognized services.** The footer's social set (GitHub, LinkedIn,
  Instagram, Facebook, X, YouTube, Threads, Bluesky, TikTok) plus Google,
  Anthropic, OpenAI, Microsoft, Apple, Amazon, Hugging Face, Kaggle, GitLab,
  npm, Medium, Substack, Reddit, Discord, Telegram, WhatsApp, Spotify, Figma,
  Notion, Wikipedia and arXiv. Matching accepts the exact domain and its
  subdomains, and the most specific domain wins, so `open.spotify.com`,
  `aws.amazon.com` and `it.wikipedia.org` resolve correctly. Everything else
  gets the generic icon. Mastodon is federated and deliberately generic.
- **Internal links are left alone.** Relative links, absolute links to the
  same host and its `www.` variant get no icon, no new tab and no extra text.
  Subdomains of the publication are treated as external. `mailto:`, `tel:`,
  in-page anchors, `javascript:`, malformed URLs, image-only links and links
  inside Koenig cards or embeds are not touched.

### Accessibility

- **The icon is decorative and the new tab is announced.** The icon is
  `aria-hidden`; a visually hidden "Opens in a new tab" after the link text
  uses the existing translated string in all seven locales. The link keeps its
  normal focus ring and hit area — the icon adds no separate target.

### Internals

- Icons live in `partials/external-link-icons.hbs` as a `<template>` and are
  cloned by the module, so the SVGs have one source of truth. New brand icons
  are Simple Icons (CC0) in `partials/icons/brands/`; the generic mark is in
  the Feather style. The template is included only on the `post` and `page`
  contexts, and the module is part of `post.js`, so the homepage and archives
  do not pay for it.
- Unit tests cover host normalization, service matching, internal/external
  classification, `rel` merging, image-only and card exclusions, and the
  one-time decoration. `scripts/check-rendered.mjs` checks the real DOM on a
  post or page: external links must be decorated with the new tab and hidden
  text, internal links must not. If the demo content has no external body
  link, that check reports a skip instead of passing silently.
- **The showcase documents the feature and ships a demo.** The docs site gains
  an External links section with an embedded light/dark demo, and
  `docs/external-link-icons/` is a standalone page generated from the real
  module, component CSS and SVG partials by
  `scripts/build-external-link-demo.mjs`. The page checks its own output against
  the rules and reports the result; `npm run check:demo` keeps the generated copy
  in sync with the theme sources.

## 0.4.1 — Accessibility and performance refinements

A quiet release: no new features, just the small fixes that make the existing
ones feel more correct. The lightbox and the mobile drawer now behave like
native modal UI, the header stops blurring the page on phones, a couple of
deprecated or over-eager code paths are cleaned up, and the footer's secondary
menu and recommended-sites cards are brought fully in line with the design
system.

### Accessibility

- **The lightbox is now a native `<dialog>`.** It was a hand-rolled `div` with
  `role="dialog"`, `aria-modal`, a manual `Tab` focus trap, and a manual
  `Escape` handler — all of which the `<dialog>` element provides for free,
  and all of which had to be kept in sync by hand. `lightbox.js` now creates a
  `<dialog>`, opens it with `showModal()`, and closes it with `close()`; the
  browser owns the focus trap, the `Escape` key, and returning focus to the
  trigger (the `close` event re-focuses the thumbnail that opened it). The
  arrow-key navigation and the touch-swipe gesture are unchanged. The CSS
  drops the `position: fixed; inset: 0` overlay in favour of the dialog's
  native full-viewport sizing and a transparent `::backdrop`. Two details
  needed care: the flex layout only applies under `:open`, so a dismissed
  lightbox is `display: none` instead of leaving a full-viewport dark box at
  the end of the page; and `Escape` closes through an explicit branch as well
  as the native one, so the behaviour is identical in every environment.
- **The mobile drawer now makes the rest of the page inert.** Opening the
  navigation on a phone moved focus into the drawer, but the page behind it
  stayed in the tab order — a keyboard or screen-reader user could still reach
  the links underneath. `nav.js` now sets `inert` on every body child except
  the header while the drawer is open and clears it on close, so the drawer is
  genuinely modal.
- **The colour-scheme toggle shows a distinct icon for the system mode.** The
  button cycled light → dark → system, but the icon only ever showed the sun or
  the moon, so the system state looked identical to one of the other two. A
  new half-filled `system` icon is shown when the reader has chosen *system*,
  keyed off a new `data-scheme-choice` attribute (the chosen mode) that is
  separate from `data-scheme` (the effective scheme, still used for embeds).
  The new string is translated in all seven locales.

### Performance

- **The header no longer blurs the page on mobile.** The sticky header's
  `backdrop-filter` was a per-frame cost on phones, where the page scrolls
  under it constantly. On the mobile breakpoint the blur is dropped and the
  header falls back to a near-opaque background, so the text stays legible
  without the filter.
- **Infinite scroll prefetches a little less.** The sentinel's `rootMargin`
  drops from `900px` to `500px`, so the next page of posts is fetched just
  before it scrolls into view rather than well ahead of it — fewer requests
  for readers who stop early, with no visible change for those who scroll on.

### Fixes

- **The search hint no longer reads the deprecated `navigator.platform`.**
  `search-shortcut.js` decided between `⌘K` and `Ctrl K` from
  `navigator.platform`, which is deprecated and slated for removal. It now
  reads the user agent (still universally present) for the Apple check.
- **The empty state names the tag or author.** An empty tag or author archive
  showed the generic "no posts" line, which read oddly on a page that was
  clearly about a specific topic or person. `tag.hbs` and `author.hbs` now
  pass their name to the `empty-state` partial, which renders a contextual
  "There are no posts for {name} right now." The new string is translated in
  all seven locales.

### Design

- **The footer's recommended-sites cards now follow the design system.** The
  "Recommended sites" heading was an ALL-CAPS eyebrow — a pattern the theme
  explicitly rejects — and the cards were a bordered SaaS-style grid whose
  hover turned the border navy (a Two-Voices category error: interaction
  feedback must answer in gold). The heading is now the signature section
  title (headline-weight text with the flex-grown navy-to-transparent
  gradient rule), the cards drop their borders in favour of the Canvas fill
  sitting on the Surface footer, and the hover draws a 2px gold rule in along
  the top edge while the title turns gold — flat, no lift. The favicon sits in
  a neutral ring so each site's own icon colour is the accent instead of a
  repeated navy blob, and the grid settles on two columns (one on mobile) for
  more air.
- **The footer's secondary menu reads with more confidence.** The links were
  set at app size and sat flat against the page. They now use the UI body
  size, carry the header nav's pill shape, and answer a hover with the same
  neutral brighten-to-Ink-plus-overlay treatment as the header — no accent,
  since accent hovers are reserved for the brand.

### Developer experience

- **New unit tests.** The refinements above are covered in
  `test/templates.test.js`: the lightbox is a native `<dialog>` with the manual
  trap and `Escape` handler gone, the drawer sets `inert` on the page, the
  search hint no longer reads `navigator.platform`, the infinite-scroll margin
  is `500px`, the header drops the blur on mobile, the toggle carries the
  system icon and `data-scheme-choice`, the empty state renders the
  contextual name, and the closed lightbox dialog is `display: none`. The
  suite grows from 165 to 174 tests.

## 0.4.0 — Reader conveniences, three new templates, and owned element defaults

### New features

- **A global search shortcut.** Ghost's native search (sodo-search) was
  reachable only by clicking the header button. Now **⌘K / Ctrl+K** opens it
  from anywhere, and **`/`** does the same when you are not typing in a field
  — the same muscle memory as the search boxes on most sites. The shortcut
  clicks the existing `[data-ghost-search]` button, so the overlay opens
  exactly as a click would and nothing is duplicated. A small `kbd` hint sits
  beside the button on desktop and rewrites itself to **CtrlK** on
  non-Apple platforms; it is `aria-hidden` because the button already carries
  the *Search* label. Without JavaScript the button still works as before.
- **A native Web Share button on posts.** Where the browser supports the Web
  Share API (mobile Safari, Chrome on Android, …), the post share row now
  leads with a system share sheet — the same one the OS uses for links —
  ahead of the X / Facebook / LinkedIn / copy anchors. The button is in the
  markup but `hidden` by default, so the row is byte-for-byte identical
  without JavaScript and on browsers without the API; `share.js` unhides it
  only when `navigator.share` exists and swallows the reader's dismissal.
- **A language badge on code blocks.** Koenig tags each code block with a
  `language-*` class, but the theme never showed it. `code-copy.js` now reads
  that class and drops a quiet uppercase badge (e.g. `TS`, `Python`) into the
  top-left corner of the block, in the code font and the secondary text
  colour; the code text is pushed down to make room. Blocks without a
  language class get no badge, and the copy button is unchanged.
- **Styled footnotes.** Koenig renders Markdown footnotes as a
  `<sup class="footnote-ref">` in the text and a `<section class="footnotes">`
  list at the end of the content, but the theme shipped no styles for them —
  they rendered as unstyled browser defaults. The reference is now a small
  superscript in the accent text colour; the list sits under a hairline in the
  secondary text colour; the back-reference is quiet and lights up on
  hover/focus; and the referenced note flashes a brief accent tint when you
  jump to it (`:target`), with the animation skipped under
  `prefers-reduced-motion`.
- **Three new templates.** Beyond the existing Archive, Newsletter and
  Membership pages, Astrix now ships:
  - **Portfolio** (page) — the page content, then a uniform responsive grid
    (3 / 2 / 1 columns) of project posts tagged `#portfolio` or `#project`,
    newest first. No billboard first card, so a wall of projects reads evenly.
  - **Landing** (page) — the page content built entirely from Koenig cards,
    with no title, breadcrumbs, or article chrome. For product pages and event
    announcements that are 100% editor cards.
  - **Note** (post) — a compact reading column that keeps the title, image and
    text but drops the table-of-contents rail, for short-form writing where the
    poster display size would be overkill. Selected per-post in the post
    editor, not by page name.

  The page templates are assigned by **page name** in Ghost Admin
  (**Settings → Pages → edit → Template**); the Note template is a **post**
  template. An optional `routes.example.yaml` at the repository root shows how
  to serve a static home with the blog under `/writing/`; without it the post
  feed lives at `/` (what the four demo publications run).

### Developer experience

- **The theme owns its element defaults.** The Astryx neutral theme ships an
  `@layer reset` block of app-scale element defaults (h1–h6 / p / small /
  code / pre / hr) that the editorial theme had to fight for on the one axis
  that matters most — prose typography. That block is now stripped from the
  vendored `astryx-theme-neutral.css` (the two `@layer astryx-theme` blocks
  that carry the token values the theme reads are kept), and the theme
  re-declares the same defaults itself in `assets/css/theme/base.css` using
  `:where()` so they stay at zero specificity and the component / prose layers
  win exactly as before. There is now a single typographic system to reason
  about instead of a vendor reset the theme had to reclaim rule by rule.
  `scripts/extract-tokens.mjs` strips the reset block by brace depth (it nests
  an `@scope`, so a non-greedy regex would leave a dangling brace).
- **New unit tests.** The reader conveniences and the three templates are
  covered in `test/templates.test.js`: the share row ships a hidden native
  button ahead of the social anchors, the header renders the `aria-hidden`
  search hint, the prose styles carry the code-badge and footnote hooks, and
  each new template renders its expected chrome (Portfolio's project grid
  binding, Landing's absence of title/breadcrumbs, Note's absence of the TOC
  rail). The suite grows from 157 to 163 tests.

### Documentation

- `README.md` gains a **Page & post templates** section (a table of all six
  non-default templates and how each is assigned) and a *Reader conveniences*
  feature bullet; the showcase page (`docs/index.html`) picks up the same
  features. The new `Projects` string is translated in all seven locales.

## 0.3.2 — Fixed recommendation links, scrollable content tables, release notes from the changelog

### Fixes

- **Footer recommendation links now open the sites they name.** As shipped in
  0.3.1, the loop read `{{url}}` for each recommendation — which Ghost
  resolved as its own `url` helper rather than the item's address — so every
  link pointed at the publication's homepage (`href="/"`) while displaying the
  correct external domain beside it. Each item is now bound as `rec` and read
  explicitly (`rec.url`, `rec.title`, …); favicon, four-item limit, click
  tracking, `target`/`rel` and the screen-reader notice are unchanged. A
  template test registers the real `url` helper so the collision cannot come
  back unnoticed, and the new `npm run smoke:recommendations` verifies the
  rendered DOM against a live Ghost at 1280 and 390 px, in light and dark,
  with a populated and with an empty list.

### Accessibility

- **Footer links that open a new tab now say so.** The recommendations and the
  two credit links (*Theme Astrix*, *Published with Ghost*) all use
  `target="_blank"`, but assistive tech announced only the destination, so the
  new tab came as a surprise. Each of them now carries a visually hidden
  `Opens in a new tab` notice inside the link, through the existing
  `u-visually-hidden` utility — nothing changes on screen. In the credit links
  the notice is separated from the visible text by a real space, so the
  accessible name is no longer read as `AstrixOpens in a new tab`. The new
  string is translated in all seven locales, not just the maintained `en` /
  `it` pair.
- **Wide tables scroll on their own instead of stretching the page.** A
  comparison table in post content widened the whole document — a 570 px page
  on a 320 px viewport — forcing every reader to scroll sideways. Tables in
  post and page content now sit in a local scroll region: the table stays a
  native table, all of its columns remain reachable, and the document itself
  no longer overflows. The wrapper joins the tab order and becomes a labelled
  region only while it actually overflows, taking its accessible name from
  the table caption when there is one and from the new `Scrollable table`
  string — translated in all seven locales — otherwise; a `ResizeObserver`
  keeps that in step with viewport, font and content changes. Koenig
  wide/full breakouts keep their bleed, print styles let the columns flow
  instead of clipping them, and without JavaScript long words wrap rather
  than widening the canvas. `npm run check:tables` reproduces the whole
  matrix — viewports, schemes, keyboard, no-JS fallback, print — in a
  standalone browser fixture and now also runs in the `rendered` CI job.

### Developer experience

- **The demo seeds left the repository.** The four demo publications' SQLite
  databases (~5 MiB) are no longer committed: a fresh clone could not start
  the demo without them, and recreating populated volumes tried to download
  them again. The seed now ships as a dedicated `demo-seed-v1` release
  artifact, verified against a pinned SHA-256 checksum, and is fetched only
  for empty volumes without a local database. Seed tooling is installed at
  image build time, so an already-populated demo restarts fully offline, and
  `demo/update.sh --offline` reuses the current checkout and the cached
  images. `demo/README.md` walks through the online and the offline start and
  the packaging flow. The tracked checkout drops from 16.3 MiB to 11.1 MiB;
  Git history is deliberately left untouched.

### Release & CI

- **The GitHub release body comes from this file.** A new
  `scripts/extract-release-notes.mjs` pulls the `## X.Y.Z — …` section that
  matches the tag being published and fails with a clear message when the
  entry is missing or empty; the `package` job hands it to the release action
  through `body_path`, ahead of GitHub's generated notes. A tag can no longer
  be published without the changelog entry it points at. Locally:
  `node scripts/extract-release-notes.mjs vX.Y.Z <output-file>`.
- The extractor's failure paths are under test as well: an entry that is
  present but has no content — the case that would publish a blank release
  body — fails with `CHANGELOG entry for X.Y.Z is empty`, asserted in
  `test/extract-release-notes.test.js` so the guard cannot regress silently.
- **`.git` can no longer ride along in the theme zip.** Inside a git worktree
  `.git` is a plain file rather than a directory, so the existing `".git/*"`
  exclusion missed it. Both the `zip` recipe and the `release-summary`
  forbidden-file check now reject either form.
- `gscan` 6.6.1 (patch) and the `@tryghost/*` packages it unpins, refreshed in
  the lockfile — no downgrade of `gscan`, `postcss-cli` or `browser-sync`, and
  the audit picture is unchanged at 9 `high` findings, all dev-only.
- `softprops/action-gh-release` moves from v2 to v3, which runs on Node 24
  instead of the deprecated Node 20 runtime. The `package` job runs only on
  `v*` tags, so PR CI does not cover it: the new runtime is exercised at the
  first tagged release.

### Documentation

- `README.md` and the showcase page now list the three features 0.3.1 added —
  footer recommendations, Tips & donations entrypoints, SEO breadcrumbs —
  which until now were described only in this changelog. The README's command
  list also picks up the new `check:tables` script.
- The showcase page writes the *Support this site* label with `<em>`, the same
  emphasis the README and this changelog already used, replacing the page's
  only `<i>`; nothing styles either element, so the rendering is unchanged.
- `CONTRIBUTING.md` names the 9 remaining `high` audit findings one by one:
  the package, the dependency chain that keeps it stuck, and why the only
  "fix" npm offers would be a downgrade. All of them are dev-only —
  `npm audit --omit=dev` is clean — and the notes say when the
  `brace-expansion` and `engine.io` overrides can be dropped.

## 0.3.1 — Recommendations, donations and SEO breadcrumbs

### New features

- **Ghost recommendations in the footer.** A publication that configures
  recommendations under **Settings → Growth → Recommendations** now shows up
  to four of them above the footer meta row — favicon, title, readable URL
  and description, each opening in a new tab. The section renders only when
  there are recommendations, so a site without any keeps the footer it had.
- **Tips & donations entrypoints.** With donations enabled in Ghost Admin, a
  *Support this site* button opens Portal's support flow from the site footer
  and from the post share row. Both are gated on `@site.donations_enabled`, so
  nothing renders — and no space is reserved — when donations are off.
- **SEO breadcrumbs.** Posts join pages, tags, authors and the archive /
  newsletter templates in rendering the breadcrumb trail, and the visible
  `nav` now carries `BreadcrumbList` microdata on all of them: each crumb is
  an `itemListElement` with its `item`, `name` and `position`. The last crumb
  is the current page — `aria-current="page"`, described through a `WebPage`
  `itemid` instead of a link to itself, and labelled with its real title or
  name rather than the generic *Page* / *Tag* / *Author* placeholder (the
  now-unused `Page` string is dropped from every locale). The post-only
  JSON-LD mirror is gone: the markup readers see *is* the structured data, so
  there is no second copy to keep in sync and no title to escape into a JSON
  string — backslashes in post, tag and author names produced invalid
  JSON-LD, and quotes and apostrophes were emitted as HTML entities. Google
  accepts microdata, though JSON-LD remains its recommended format; validate
  with the Rich Results Test once deployed.

### Developer experience

- Declare Node.js 22.17.0 or newer as the supported development engine for the
  theme tooling, matching the current Ghost 6 checks used by `gscan` and
  rendered-page validation. Node builds the theme; what ships is compiled CSS,
  bundled JS and Handlebars templates.
- Document the Node 22 requirement in the development setup notes.
- Pin patched transitive dev dependencies with npm `overrides`
  (`brace-expansion` 1.x and 5.x, `engine.io`, `immutable`), taking the high
  severity advisories from 11 to 9 without downgrading `gscan`, `postcss-cli`
  or `browser-sync`. Every remaining finding is dev-only — `npm audit
  --omit=dev` is clean — and is blocked by an upstream package with no fixed
  release. `CONTRIBUTING.md` gains a *Dependency audit notes* section with the
  override policy and why `npm audit fix --force` must not be applied blindly
  here.
- Refresh the npm lockfile after the 0.3.0 release so package metadata and
  engine constraints stay aligned for reproducible installs.
- The two new UI strings (`Recommended sites`, `Support this site`) are
  translated in all seven locales, not just the maintained `en` / `it` pair.

## 0.3.0 — Rendered-DOM checks in CI, five new languages, settings that explain themselves

### Upgrade note

**Show author meta** changed from an on/off toggle to a three-way choice —
*Name and avatar* / *Name only* / *Hidden*. Ghost resets a custom setting to
its default when its type changes, so if you had author meta turned **off**,
re-select *Hidden* under **Design → homepage** after upgrading.

### Accessibility

- A feature image with no alt text no longer falls back to the post title. A
  screen reader was announcing the title twice — once from the heading, once
  from the image beside it. Author avatars next to a linked name are now
  `alt=""` for the same reason. `npm run check:a11y` now fails if an `alt` is
  set to `{{title}}` or `{{name}}`.
- The redundant image link in the Editorial and Split heroes — same
  destination as the title right above it — is hidden from assistive tech and
  removed from the tab order.

### Performance

- The post and page feature image now reserves a fixed 3:2 box. It had no CSS
  aspect ratio, so the browser sized it 16:9 from the fixed `width`/`height`
  and then reflowed on load — a layout shift on the LCP element for every
  non-16:9 image. Non-3:2 images are now cropped, like the hero and card media
  already are.
- Post-only JavaScript (table of contents, reading progress, lightbox, code
  copy, heading anchors, share) moved to a separate `post.js`, loaded only on
  posts and pages. The home, tag and author pages ship ~2.5 KB less gzipped
  JS, mirroring the existing `post.css` split.
- Showcase screenshots are WebP instead of PNG (~8× smaller).

### Internationalisation

- New locales: **German, Spanish, French, Portuguese (Brazil), Dutch**.
  English and Italian stay the maintained pair; the five new ones are
  community translations and never block the build.

### Theme settings

- Every setting now carries a description in Ghost Admin.
- **Show author meta** gains a *Name only* mode — keep the linked byline, drop
  the avatar — alongside the new *Hidden* mode.
- The README documents which Admin control paints which part of the page:
  **Brand color** drives the navy identity voice, **Secondary accent** the
  gold interaction-and-value voice, and the derived accent tokens
  (`--gh-accent-fill` / `-text` / `-line`) are computed, not separate knobs.
- Two accent uses that could disappear under a dark Admin colour on the dark
  scheme — the ghost-button hover border and the reading-progress bar — now go
  through the scheme-safe derived tokens.

### Quality & CI

- A new CI job renders the theme in a real Ghost and runs **axe-core** on
  home / post / page / tag / author / 404 in **light and dark**, plus the
  route smoke test (finally in CI) and a CLS budget. Every other check is
  static analysis of the `.hbs` sources; nothing saw what Ghost actually
  painted — the class of regression that shipped in 0.2.2 and 0.2.4.
- `partials/head-preload.hbs` gains a parity test: every LCP preload must
  mirror a rendered image candidate exactly, or the build fails. The tag
  archive now preloads its cover image, like the author archive.
- `custom-archive.hbs` bounds its `{{#get}}` queries at 100 instead of
  `"all"` — the last gscan warning is gone. A publication past 100 posts sees
  a note pointing to the topic list for older entries.
- Removed six inert `data-astryx-*` attributes that no rule ever selected; a
  test keeps them from returning.

## 0.2.5 — Author page

- The author masthead now uses the author's `cover_image`: a full-bleed poster
  band with the same backdrop/scrim mechanics as the tag archive, forced dark,
  with the cover preloaded from `<head>` as the LCP. Without a cover — Ghost's
  default — the band sits on the page surface with a faint accent wash instead
  of dissolving into the canvas. Every text layer over a cover was measured
  against the brightest image on the site rather than eyeballed: kicker, title,
  bio and meta all clear WCAG AA at the worst pixel, on mobile and desktop.
- Fix the author avatar, which never received its base styles. They lived in
  `prose.css`, which only `post.css` imports and which `default.hbs` loads on
  `post, page` alone — so on the author page the avatar rendered as an
  unclipped square with `object-fit: fill`, stretching any non-square photo.
  They now live in `components/avatar.css`, loaded by `screen.css` everywhere.
  The avatar is also fluid (88→128px), served with a `srcset`, and eagerly
  fetched, since it is the LCP on a coverless author page.
- Fix the no-photo fallback avatar in both the author masthead and post
  bylines. `::first-letter` never applies to a flex box, so `font-size: 0` hid
  the name and nothing replaced it: the circle painted empty. In cards the
  circle collapsed entirely, because the name-truncation rule also caught the
  avatar and `28ch` at `font-size: 0` resolves to `max-width: 0`.
- The author header shows the author's own accounts only. It used to repeat
  the publication's full social row — the same icons the footer already
  carries on every page — under a person's name, which read as theirs.
- Add the post count (and location, when set) to the author masthead, and stop
  reserving space for a links row that has no links.
- The kicker over a photo band (author and tag alike) goes to primary ink. In
  `--gh-accent-text` on a real cover it measured 2.25:1 at 12px: the admin
  accent has no contrast contract with an arbitrary image, which is exactly
  what the Derived Accent Rule is about.

## 0.2.4 — Correct LCP preload, clean audit

- Fix the homepage preload for the Personal header style. When a hero portrait
  is set it renders above the feed and *is* the LCP, but 0.2.3 preloaded the
  first featured card instead — the wrong image, which cost an extra download
  rather than saving one. The portrait now gets the preload, and the featured
  card only when no portrait is set. Verified against a running Ghost: the LCP
  image and the font are each fetched exactly once.
- Patch three high-severity advisories in the build toolchain (`immutable`,
  `brace-expansion`) via npm `overrides`. `npm audit fix --force` would have
  downgraded browser-sync to 1.9.2, so the overrides are pinned instead and
  browser-sync was smoke-tested on the newer immutable. Dev-only: no runtime
  dependency ships with the theme. `npm audit` is now clean.
- `npm run smoke` asserts that every LCP preload matches the image the page
  actually renders. A mismatch is invisible to gscan and to the unit tests but
  silently doubles a download, so it needs a live render to catch.

## 0.2.3 — Hotfix: 0.2.2 broke every page

0.2.2 shipped a helper call written inside a CSS comment in the `<style>`
block of `default.hbs`. Handlebars parses templates in full and knows nothing
about CSS comments, so `{{asset}}` was evaluated with no argument and Ghost
threw `assetPath.match is not a function` while rendering any page. Upgrade
straight past 0.2.2.

- Reword the comment so no helper call is left in a CSS context.
- Emit the inline @font-face URL with a triple-stache: inside `<style>` HTML
  entities are not decoded, so an escaped `=` would corrupt the `?v=` query.
- Add template tests covering both failure modes. gscan compiles templates but
  never invokes helpers, so nothing in the quality gate caught this.

## 0.2.2 — Critical-path fixes (withdrawn)

Withdrawn: this release could not render any page (see 0.2.3). It was pulled
from the releases page and its tag deleted. Everything below shipped in 0.2.3
instead — kept here so the history stays readable.

- Preload the homepage LCP feature image. It was already preloaded on posts
  and pages, but never on the home page, where the hero image was discovered
  mid-body. The `srcset`/`sizes` mirror the variant each `header_style`
  actually renders, so the browser preloads the exact candidate it paints.
- Stop downloading the Figtree Latin subset twice. The preload used the
  version-hashed `{{asset}}` URL while the `@font-face` used a bare relative
  `url()`; the two never matched, so the preloaded font was discarded and
  fetched again. The primary Latin face now lives inline in `default.hbs` and
  shares one URL with the preload.
- Preconnect to `cdn.jsdelivr.net`, which serves Ghost Portal and sodo-search.

## 0.2.1 — Small fixes

- Point the footer theme credit to `https://adrianoamalfi.com/astrix/`.
- Make the inline-code chip clearly visible in both light and dark (the old
  `--color-background-muted` was ~5% opacity and read as unstyled).

## 0.2.0 — Hardening, i18n, performance & new features

A broad quality pass closing 31 tracked issues (five more were closed as
invalid or already-mitigated after verification).

### Security & robustness
- Block AI crawlers from `/p/` (preview) and `/r/` (share) paths in `robots.txt`.
- Add `rel=noreferrer` to external `target=_blank` links.
- Guard the TOC scrollspy against malformed heading ids (no more `URIError`).
- Explain the infinite-scroll fallback to readers on a failed fetch.
- Harden the cssnano config (disable `colormin`) so modern color syntax survives.
- Document the admin-only URL-setting threat model in `SECURITY.md`.

### Accessibility
- Announce subscribe-form feedback (`role="status"` / `role="alert"`).
- Announce the heading-anchor and share "Copied" confirmations to screen readers.
- Add an `<h1>` to the 404 page; fall back to the post title for empty card alt text.
- Fix focus outlines on circular controls; block a second subscribe click while loading.

### Internationalization
- Route the last hardcoded strings (social labels, author links) through `{{t}}`.
- Support community locales beyond `en`/`it`: the i18n check now validates every
  `locales/*.json` (extra locales are reported, never blocking). See CONTRIBUTING.

### Performance
- Serve **AVIF** with a WebP fallback via `<picture>` on feature/hero/card images.
- Add **print styles**; strip ~4.7 KB of unused `.astryx-*` CSS from every page.
- Keep the homepage feed out of the LCP preload race.

### New features
- **Share row** on posts (X, Facebook, LinkedIn, copy link).
- **Back-to-top** button on long pages.
- **Swipe** navigation in the image lightbox.
- Custom social icons on author pages.
- **Newsletter archive** page template (`custom-newsletter.hbs`).

### Developer experience
- Centralise breakpoints as `@custom-media` (postcss-custom-media).
- Add **ESLint + Prettier** and **Vitest** unit tests, all enforced by `npm run check` / CI.
- De-duplicate the shared `slugify`/`safeDecode` utilities.

## 0.1.0 — Initial public release

First open-source release of Astrix, a bold, image-led Ghost theme built on
the Astryx design tokens.

- **Four homepage hero styles** (Poster / Editorial / Split / Personal) and
  three feed layouts (Bold grid / Mosaic / List), selectable in Ghost Admin.
- **Native dark / light / system** color scheme via `light-dark()`, with a
  zero-flash persisted toggle.
- **Scheme-safe accent system**: the Ghost Admin accent is derived into fill,
  ink and line tokens so it stays readable on both schemes.
- **Reading experience**: sticky table of contents with a reading-line
  scrollspy, reading progress bar, related posts, native comments, and a
  reading-scale prose measure.
- **Membership-ready**: subscribe forms, Portal integration, a single
  tier-aware gated-content CTA, and a pricing-grid membership page.
- **Native Ghost search** and fully styled Koenig cards.
- **Internationalization**: English and Italian locales; every UI string
  goes through `{{t}}`.
- Self-hosted [Figtree](assets/fonts/OFL.txt) with a zero-CLS fallback, and
  Ghost custom-font support.

The visual system is documented in [DESIGN.md](DESIGN.md).
