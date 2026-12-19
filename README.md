# Astrix Ghost Theme

A free, open-source Ghost CMS theme for **Ghost ≥ 6.0**. Astrix is a bold,
image-led editorial theme built on the
[Astryx design system](https://www.npmjs.com/package/@astryxdesign/core) design tokens.

Astryx components are React-only, so the theme consumes Astryx as a
**tokens-only foundation**: the 184 design tokens (colors, spacing, radius,
elevation, motion, semantic typography) are extracted from
`@astryxdesign/core` at build time and every theme component is hand-written
CSS on top of that vocabulary. All color tokens use `light-dark()`, which is
what makes the dark mode implementation a one-liner.

One theme, many voices. The same Ghost theme dresses up as a travel journal, a
design magazine, a food publication, or a personal blog — just by changing the
hero style, feed layout, and accent in Ghost Admin.

**Live demos:** [Meridian](https://adrianoamalfi.github.io/astrix-ghost/demos/meridian/) ·
[Vellum](https://adrianoamalfi.github.io/astrix-ghost/demos/vellum/) ·
[The Proof](https://adrianoamalfi.github.io/astrix-ghost/demos/proof/) ·
[Field Notes](https://adrianoamalfi.github.io/astrix-ghost/demos/fieldnotes/)

|  |  |
|---|---|
| [**Meridian**](https://adrianoamalfi.github.io/astrix-ghost/demos/meridian/) — travel & photography · *Poster hero, Mosaic feed* | [**Vellum**](https://adrianoamalfi.github.io/astrix-ghost/demos/vellum/) — design & type · *Editorial hero, Bold grid* |
| ![Meridian homepage](docs/screenshots/meridian/home-desktop-light.webp) | ![Vellum homepage](docs/screenshots/vellum/home-desktop-light.webp) |
| [**The Proof**](https://adrianoamalfi.github.io/astrix-ghost/demos/proof/) — food & membership · *Split hero, List feed* | [**Field Notes**](https://adrianoamalfi.github.io/astrix-ghost/demos/fieldnotes/) — personal blog · *Personal hero* |
| ![The Proof homepage](docs/screenshots/proof/home-desktop-light.webp) | ![Field Notes homepage](docs/screenshots/fieldnotes/home-desktop-light.webp) |

The live demos are static exports of the four Ghost publications: every page,
image and style renders, while backend-only features (search, comments,
membership sign-up) are omitted.

> **[Browse the full showcase & documentation →](https://adrianoamalfi.github.io/astrix-ghost/)**
> Every hero style, feed layout, dark mode, the reading experience, membership, and mobile — with screenshots.

Prefer local demo sites? Run all four Ghost publications in one command:

```bash
cd demo && docker compose up -d meridian vellum proof fieldnotes
# → localhost:8081 · 8082 · 8083 · 8084
```

All four publications ship as ready-made content, and the same stack publishes
them through a Cloudflare Tunnel — see [demo/README.md](demo/README.md).

## Installation

1. Download `astrix.zip` from the [latest release](https://github.com/adrianoamalfi/astrix-ghost/releases/latest).
2. In Ghost Admin go to **Settings → Design & branding → Change theme → Upload theme**.
3. Activate it, then explore **Design** for the theme settings listed below.

## Features

- **Bold, image-first design** — poster-sized fluid typography, full-bleed hero, four homepage hero styles (Poster / Editorial / Split / Personal) and three feed layouts (Bold grid / Mosaic / List), all selectable in Ghost Admin → Design.
- **Personal branding mode** — the Personal hero puts the author front and center (headline, bio, optional portrait, social links, subscribe CTA), with an optional author-meta toggle to declutter cards on single-author blogs.
- **Dark / light / system color scheme** — persisted toggle, zero-flash on load, driven natively by `color-scheme` + `light-dark()`.
- **Membership-ready** — subscribe forms, Portal integration, tier-aware gated-content CTAs, `custom-membership` page template with a pricing grid.
- **Tips & donations** — with donations enabled in Ghost Admin, a *Support this site* button opens Portal's support flow from the site footer and the post share row; nothing renders when donations are off.
- **Reading experience** — sticky table of contents with scrollspy, reading progress bar, related posts, native Ghost comments, ~68ch measure with fluid prose scale.
- **Reader conveniences** — a global search shortcut (⌘K / Ctrl+K anywhere, `/` when not typing) that opens Ghost's native search, a native Web Share button on posts (where the browser supports it), a language badge on code blocks, and styled footnotes with a back-reference and a target flash.
- **Page & post templates** — six ready-made page/post templates plus the **Pulse** collection index: **Portfolio** (a responsive grid of project posts), **Landing** (a page built entirely from Koenig cards, no article chrome), **Note** (a compact post without the TOC rail, for short-form writing), plus **Archive**, **Newsletter** and **Membership**. See [Page & post templates](#page--post-templates).
- **Photos** — posts tagged `#photos` get an uncropped photo index at `/photos/` and a reader with swipe, keyboard navigation, filmstrip, 2× zoom and previous/next galleries. Add the collection from `routes.example.yaml` to activate it; photo posts are listed in `/photos/` and hidden from the other feeds.
- **SEO breadcrumbs** — posts, pages, tags and authors render a breadcrumb trail carrying `BreadcrumbList` microdata; the last crumb is the current page, marked `aria-current="page"`.
- **Ghost recommendations** — up to four of the publication's recommendations (favicon, title, readable URL, description) above the footer meta row, rendered only when the site configures them.
- **External link icons** — links in a post or page body that leave the site get a small service icon (GitHub, Google, Anthropic, OpenAI, Wikipedia…) or a generic external-link mark, open in a new tab, and tell screen readers so. Internal links, anchors, `mailto:` and `tel:` stay as they are.
- **Native Ghost search** (sodo-search) and styled Koenig cards (callouts, bookmarks, galleries, toggles, signup, product, audio/video/file…).
- **i18n** — English and Italian (maintained) plus German, Spanish, French,
  Portuguese and Dutch; every UI string goes through `{{t}}`.
- Ghost **custom fonts** supported (`--gh-font-heading` / `--gh-font-body`).

## External link icons

Links in the body of a post or page are classified after Ghost renders the
content. A link that points to another host gets a small icon after its text,
`target="_blank"`, `rel="noopener noreferrer"` (merged with any existing
`nofollow` / `sponsored` / `ugc` tokens) and a visually hidden "Opens in a new
tab" for screen readers. A link that stays on the same host — normalized so
`www.` does not matter — gets nothing: no icon, no new tab, no extra text.

Recognized services use their own icon; every other external host gets the
generic Feather `external-link` mark. The set covers the footer's social
accounts plus Google, Anthropic, OpenAI, Microsoft, Apple, Amazon, Hugging
Face, Kaggle, GitLab, npm, Medium, Substack, Reddit, Discord, Telegram,
WhatsApp, Spotify, Figma, Notion, Wikipedia and arXiv. Service icons live in
`partials/icons/social/` and `partials/icons/brands/`; the domain map is in
`assets/js/modules/external-links.js`.

`mailto:`, `tel:`, in-page anchors, image-only links and links inside Koenig
cards are not touched. The enhancement is client-side, so with JavaScript
disabled every link still works, but there is no icon and no new tab.

See it live in the [external-link demo](https://adrianoamalfi.github.io/astrix-ghost/external-link-icons/),
also embedded in the [showcase](https://adrianoamalfi.github.io/astrix-ghost/#external-links).
The demo loads the real module, component CSS and SVG partials from this
repository, and its self-check reports whether every example matches the rules.
It is generated by `npm run build:demo` from the theme sources.

## Browser support

The theme relies on modern CSS (`light-dark()`, `@scope`, `color-mix()`,
cascade layers): Chrome/Edge 123+, Safari 17.5+, Firefox 137+.

## Development

Astrix development requires Node.js 22.17.0 or newer, matching the current
Ghost tooling used by `gscan` and the rendered-page checks.

```bash
npm install
npm run build     # extract Astryx tokens + bundle CSS/JS into assets/built/
npm run dev       # watch + browser-sync proxy against http://localhost:2368
npm test          # gscan validation
npm run check:i18n # verifies template translation keys exist in locales
npm run check:a11y # verifies common template accessibility invariants
npm run build:demo # regenerate the docs external-link demo from the theme sources
npm run check:demo # fail if the generated docs demo is out of date
npm run check     # build + gscan + demo sync, recommended before commits/releases
npm run smoke     # route smoke test against a running Ghost (GHOST_URL, default :2368)
npm run check:rendered # axe-core + CLS budget against a running Ghost (GHOST_URL)
npm run check:tables # standalone Chromium table fixture; evidence in dist/table-check/
npm run smoke:recommendations # footer recommendations DOM check against a running Ghost (GHOST_URL)
npm run zip       # check + dist/astrix.zip, ready to upload to Ghost Admin
npm run release   # zip + package summary
```

For local development, symlink this folder into a local Ghost install and
restart Ghost:

```bash
ghost install local            # in a separate folder, e.g. ~/ghost-dev
ln -s /path/to/astrix-ghost ~/ghost-dev/content/themes/astrix
ghost restart
```

Locale changes and `package.json` changes require a Ghost restart; template
changes only need a browser refresh in development mode.

### Vendor CSS and the `@astryxdesign` dependency

The Astryx design system is a **build-time** dependency, not a runtime one.
`npm run tokens` (part of `npm run build`) reads `@astryxdesign/core` and
`@astryxdesign/theme-neutral` and writes the token / reset / theme CSS into
`assets/css/vendor/`. `astryx-reset.css` is still copied from
`@astryxdesign/core`, but the element-defaults `@layer reset` block is stripped
from `astryx-theme-neutral.css`; the theme declares its own element defaults in
`assets/css/theme/base.css`. **Those generated files are committed to the repo**, so
the shippable theme (the `assets/built/` bundle and the upload zip) never
depends on the packages being available — a checkout can be styled and zipped
from the committed vendor CSS alone. You only need `npm run tokens` (and the
`@astryxdesign` packages installed) when you deliberately bump the upstream
design system. If the packages were ever unavailable on npm, editing theme CSS
in `assets/css/theme/` and running `build:css` / `build:js` still works.

Run `npm run check` before publishing changes. `npm run zip` runs the same
validation before creating the upload package. The generated zip contains
runtime assets only; source CSS/JS stays in the repository.

`npm run smoke` checks the main local Ghost routes respond. Set `GHOST_URL`
to test a different local URL.

## Contributing

Bug reports, translations and focused PRs are welcome — see
[CONTRIBUTING.md](CONTRIBUTING.md). The visual system (tokens, color
grammar, named rules) is documented in [DESIGN.md](DESIGN.md).

## Theme settings (Ghost Admin → Design)

| Setting | Options | Default |
|---|---|---|
| Navigation layout | Logo on the left / Logo in the middle | left |
| Color scheme default | System / Light / Dark | System |
| Secondary accent | color | `#f5b301` |
| Header style | Editorial / Poster / Split / Personal | Poster |
| Personal hero headline | free text (empty = site title) | empty |
| Personal hero text | free text (empty = site description) | empty |
| Personal hero portrait | image (empty = text-only hero) | empty |
| Show author meta | Name and avatar / Name only / Hidden | Name and avatar |
| GitHub username | text (icon shown with the social accounts) | empty |
| Hugging Face username | text (icon shown with the social accounts) | empty |
| Public contact email | text (mail icon) | empty |
| Extra profile URL | any URL — Kaggle, Medium, Telegram… (globe icon) | empty |
| Feed layout | Bold grid / Mosaic / List | Bold grid |
| Featured slider | on / off | on |
| CTA headline / text | free text | built-in copy |
| Table of contents | on / off | on |
| Reading progress | on / off | on |
| Related posts | on / off | on |

### How the two accent colours map to the page

Astrix speaks in **two colour voices with separate jobs** (the full rationale
is in [DESIGN.md](DESIGN.md) §2). Two different Admin controls drive them, which
is why changing one colour doesn't repaint everything:

| Admin control | Drives | Paints |
|---|---|---|
| **Design → Brand color** | `--gh-accent` (the *navy* voice — identity & wayfinding) | primary buttons, active nav item, logo/brand, list markers, kickers & tag labels, link underlines, the section-title rule, the 404 code |
| **Design → theme settings → Secondary accent** | `--gh-accent-2` (the *gold* voice — reader response & value) | hover states, focus rings, text selection, the subscribe button, premium / members badges, the upgrade CTA wash |

The Brand color is used *derived*, never raw: the theme mixes it into
`--gh-accent-fill` (solid fills), `--gh-accent-text` (text, icons, markers) and
`--gh-accent-line` (underlines, thin borders, rules) so that whatever colour is
set in Admin stays legible on **both** the light and dark scheme. Those derived
tokens are computed — they are not separate Admin controls. To override any of
them, or `--gh-accent-2`, directly, add CSS in Ghost's **code injection** or a
child theme; a plain Admin colour change won't reach them individually.

## Page & post templates

Beyond the default `page` and `post` templates, Astrix ships six ready-made
templates. The page templates are assigned by **page name** in Ghost Admin
(**Settings → Pages → edit → Template**); the Note template is a **post**
template, selected per-post in the post editor.

| Template | Type | What it does |
|---|---|---|
| **Portfolio** | page | The page content, then a responsive grid of project posts tagged `#portfolio` or `#project`, newest first. |
| **Landing** | page | The page content built entirely from Koenig cards, with no title, breadcrumbs, or article chrome — for product pages and event announcements. |
| **Note** | post | A compact reading column that keeps the title, image and text but drops the table-of-contents rail — for updates, observations, quick thoughts. |
| **Archive** | page | The page content, every public tag with its post count, then the full post index (grouped by year with JS). |
| **Newsletter** | page | The page content, a prominent subscribe form, then past editions (posts tagged with the internal `#newsletter` tag). |
| **Membership** | page | A pricing grid built from the publication's tiers, with a tier-aware CTA. |
| **Pulse** | collection | The newest digest gets a large image and excerpt; earlier digests use the theme's existing list cards. |

An optional `routes.example.yaml` at the repository root shows how to serve a
static home with the blog under `/writing/`; without it the post feed lives at
`/` (what the four demo publications run).

To serve Pulse at `/pulse/`, merge this collection into the existing
`content/settings/routes.yaml`. Tag Pulse posts with the internal `#pulse` tag;
exclude them from the root collection to prevent duplicate routes, and keep
the site's current routes and taxonomies in the same file:

```yaml
collections:
  /pulse/:
    permalink: /pulse/{slug}/
    template: custom-pulse
    filter: tag:pulse
  /:
    permalink: /{slug}/
    template: index
    filter: tag:-pulse
```

## License & credits

Code is released under the [MIT License](LICENSE).

- [Figtree](https://github.com/erikdkennedy/figtree) by Erik Kennedy, self-hosted
  under the [SIL Open Font License 1.1](assets/fonts/OFL.txt).
- Social and brand icons based on [Simple Icons](https://simpleicons.org) (CC0);
  utility icons in the style of [Feather](https://feathericons.com) (MIT).
- Design tokens from [@astryxdesign/core](https://www.npmjs.com/package/@astryxdesign/core) (MIT),
  vendored at build time.
