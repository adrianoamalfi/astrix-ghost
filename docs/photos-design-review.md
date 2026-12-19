# Photos 0.7.0 — reader design review and implementation plan

Status — implemented in 0.7.0 on `dev/astryx-0.7.0`; EXIF display was deferred to a later release and removed from 0.7.0; EXIF items below are kept as design notes only. Scope covers Ghost posts tagged `#photos`. Preserve the dedicated URL, uncropped photographs, archive scroll restoration, swipe, keyboard navigation, optional zoom inside the browser window and access checks.

## What makes the reader feel unfinished

The photograph, controls and editorial information use different alignment rules. Give them one reading order and a common frame. Keep the visible image intact and the page stable when adjacent shots have different orientations.

| Local reference | Observed on Ghost | Design consequence |
|---|---|---|
| [Colosseo](http://localhost:8085/photos/street-photography-rome-colosseo/) at 1440 × 900 | A 4:3 image fits at 864 × 648 inside a 1152 × 648 stage. The title starts at x=144 and the visible image at x=288. The 88 px filmstrip ends at y=845. | The eye has to jump 144 px sideways to find the title. The stage corners do not coincide with the visible image. |
| Colosseo at 390 × 844 | The toolbar, slide status and ten thumbnails all convey position or total count. Controls and strip occupy about 136 px below the picture. | Three navigation signals compete with the photograph. Preserve the finger targets and remove redundant text. |
| [Canon single shot](http://localhost:8085/photos/il-tempo-passa-la-storia-resta/) | Camera data precedes the title. A single neighbouring series can occupy only the right half of the layout. | The exposure receives more prominence than the story. The single link looks like a missing tile. |
| [Nikon and Ente](http://localhost:8085/photos/street-photography-non-una-di-meno-2026-1/) | At 390 px the EXIF block starts at y=390 and the title at y=444. The embedded album pushes neighbouring links to y=1147. | Keep embeds in the authored content. Never count the external album as a native slide collection. |
| EXIF and series labels | Both render at 12 px. The camera gets special styling through `:first-child`. | Missing camera data promotes the next value accidentally. Give fields semantic roles and a legible secondary style. |

## Proposed visual direction

1. **Photograph.** Keep the compact back link and a single current/total indicator for multi-image series. Establish the desktop frame from the cover ratio, with a height budget and a minimum width for the text block on portraits. Keep it fixed while browsing a mixed series. Center narrower images with `object-fit: contain`. Apply the existing media ring and radius to the visible photograph. Keep mobile full width within the theme gutters.
2. **Filmstrip.** Keep the current position directly below the photograph. Use a single selection ring with an inset gap and a separate keyboard focus treatment. Keep touch targets at least 44 CSS pixels. On narrow screens retain swipe and visible previous/next controls. Trial one compact control row around the strip. Reject it if fewer than three thumbnails remain accessible at 320 px. Avoid motion on reduced-motion devices.
3. **Caption.** One left edge for title, byline and technical data. Title first, followed by author and date, then camera and settings. Use a 14–16 px secondary token for settings and tabular digits. Group camera separately from exposure. Use natural wrapping with no orphan separators. Keep the caption free of badges, decorative icons and boxed fields. Hide missing data and omit an empty row.
4. **Adjacent series.** Use a quiet divider and two linked previews, each with a direction label, real cover thumbnail and title. Keep direction arrows attached to their labels. For a single result use the full row. Preserve compact two-column previews on mobile where titles fit. Stack for narrow or enlarged text. Keep thumbnails visually distinct from the current series strip.

## Reuse and consolidation

The integration contract in [README](../README.md) and [DESIGN](../DESIGN.md) is Ghost Handlebars and CSS with Astryx tokens extracted at build time. The React components are interaction and visual references. Adding React would introduce another component runtime. Check the installed CLI before implementing each primitive.

| Area | Existing implementation | Change |
|---|---|---|
| Image and thumbnail | Astryx Thumbnail, `--gh-radius-media`, `--gh-media-ring`, post hero and cards | Share the crop, ring, radius and focus rules for preview images. Reserve contain for the main picture. Avoid importing attachment-specific behaviour. |
| Back and arrows | Astryx IconButton, `.gh-icon-button`, `partials/icons/arrow-right.hbs`, `partials/photo-slider.hbs` | Extract shared sizing, focus and disabled states. Keep an overlay variant for contrast. Replace the radial gradient that draws a smaller circle with a separate visual surface inside the target. |
| Technical data | Astryx MetadataList and MetadataListItem, `.gh-article-meta`, `data-astryx-metadata-list` | Reuse spacing and wrapping. Provide real field names through a definition list or accessible labels. Use locale-aware numbers. Verify fractional seconds, ISO-only and missing camera. |
| Neighbours | `partials/post-nav.hbs`, `components/post-nav.css`, `.gh-series-link` | Extract one shared link partial with an optional thumbnail. Keep Ghost queries separate. Editorial previous means older, photo previous follows archive order and means newer. Test both directions. |
| Carousel and dialog | Astryx Carousel and Dialog, native scroll snap and `lightbox.js` | Keep native behaviour. Have one selected index drive controls, strip, EXIF and zoom return. Re-render metadata only when the index changes. Center the selected thumbnail within its own scroller. |

## Technical risks to address

- `assets/css/theme/components/photos.css` still defines reader headings subsequently overridden in `photo-reader.css`. Consolidate reader styles in the latter. Keep grid and shared slider styles separate. Remove redundant rules only after checking cascade order against `prose.css`.
- `assets/js/modules/photos.js` mixes extraction, EXIF, controls, filmstrip, grid sizing and history. Separate pure formatting and image selection from DOM updates. Avoid duplicating native scroll state. Move Wikipedia-specific exclusions into a documented image eligibility predicate with fixtures.
- `setupExif` currently fetches one shared JSON file and builds spans on every update. The checked-in file is empty. The two verified records are local to the demo. Define an explicit build/import step and a public-field allowlist. A public asset can expose paths from restricted posts. Exclude them and never ship source file names from local storage, GPS or serial numbers. Do not infer settings for missing images.
- `photo-slider.hbs` embeds post content in a template for cover counts. Profile HTML size before optimizing. Preserve Ghost access checks. Test the actual cover-only markup in addition to the older slider fixture in `scripts/check-photos.mjs`.
- Verify page restoration after opening a story from the second or third batch, including a failed fetch. Keep working pagination without JavaScript. Avoid eager reloading of every previous image if measurements show a significant cost.

## Delivery order

| Stage | Deliverable | Acceptance |
|---|---|---|
| 1 — visual proof | Prototype only Colosseo and the Canon single shot. Compare original and proposed views at 390 and 1440. | No jump between slides, one count, legible caption, consistent edges. Review before changing shared code. |
| 2 — controls and series links | Shared button and thumbnail styling, optional preview link partial, scoped reader stylesheet. | First, middle, last and isolated series all work. No change to ordinary post links, home cards or archive covers. |
| 3 — data and behaviour | Central slide update, EXIF formatting, missing-field handling, regression fixtures. | Tap, swipe, arrow keys, Home, End and closing zoom select the same image and metadata. No stale fields. |
| 4 — QA | Compare light and dark screenshots for 320, 390, 768 and 1440 widths, plus enlarged text and a portrait fixture. | No page overflow or crop. Verify visible focus, contrast, reduced motion, Ente, restricted content, 30 unique series and scroll return. Run npm run check, npm run check:photos and rendered Ghost checks. |

Keep the first iteration focused on the reading experience. Defer archive filters, map views, social actions and additional metadata until the hierarchy works with the existing photographs.
