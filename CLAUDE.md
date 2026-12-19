# Figlab website — build rules

Static site: plain HTML, CSS and vanilla JavaScript. No frameworks, no build
step, no CDN dependencies. Everything in this folder (except README.md,
CLAUDE.md and .git) is uploaded to the hosting server as-is.

## Source of truth

- Figma file `Bsjv9nnL8vzP0sjN1bJtDV` ("Figlab – Adaptive").
- Homepage design: frame `1182:879` ("Homepage / 1920 — Process C2").
- Rules for breakpoints, type, images and interactions: page
  **"03 — Interactions & developer handoff"** (`5:462`). Follow it.
- Components can have variants holding content for other states (for
  example "Services (full screen)" has three). Always check the main
  component and its variants, not only the instance on the page.
- Tablet/mobile frames live on "02 — Homepage / All adaptive versions"
  (`5:459`), but some are from an older design; confirm they match the
  current section before using them.

## Reuse what exists — never re-derive per section

All shared styles are in `assets/css/main.css`.

| Need | Use |
|---|---|
| Any Figma measurement (1920 frame) | `calc(N * var(--px))` |
| Text style "Display XL" | `.text-display-xl` |
| Text style "Display" | `.text-display` |
| Unstyled 64px sentence headline | `.text-statement` |
| Unstyled 48px section title | `.text-display-sm` |
| Text style "H2" | `.text-h2` |
| Unstyled 26px names (index lists) | `.text-h4` |
| Unstyled 32px names (team strip) | `.text-list` |
| Unstyled 72px sentence-case quote (founder letter) | `.text-quote` |
| Text style "Nav" (16, uppercase; footer labels) | `.text-nav` |
| Text style "H3" | `.text-h3` |
| Text style "Body large" | `.text-body-lg` |
| Text style "Body" | `.text-body` |
| Text style "Body small" | `.text-body-sm` |
| Unstyled 18px medium (picture captions) | `.text-label` |
| Text style "Caption" | `.text-caption` |
| Secondary text color | `.text-secondary` |
| Colors | `--color-*` tokens (named after Figma variables) |
| Spacing | `--space-*` tokens (Figma `--space-N`) |
| Side margins | `var(--gutter)` or `.container` |
| Full-screen height | `var(--viewport-h)` (100dvh, 100vh fallback) as `min-height`, never a fixed `height`, so content can grow on short screens |
| Section top/bottom spacing | `.section` |
| Full-viewport section (process, selected work, technology, team, Laravel team) | `.section--screen`; size pictures inside with `--viewport-h-steady` |
| Big title + side paragraph | `.section-head` (`.section-head--wide` for a 1000-wide title) |
| List with tick icons | `.tick-list` |
| Pill toggles with a count (Figma "Filter chip") | `.filter-chips` > `.filter-chip` with `aria-pressed` |
| Photos | `<picture>` with AVIF + WebP at 640/1024/1536/2048w (`cwebp`, `avifenc`), `object-fit: cover` with the Figma crop as `object-position` |
| Buttons | `.button.button--primary` / `--secondary` with `.button__label` (+ `.button__icon`) |
| Round play/pause button | `.play-toggle` with `.play-toggle__pause` + `.play-toggle__play` icons; the section gets `.is-paused` |
| Bordered labels ("Chip" in Figma) | `.tag` (`.tag--inverse` on dark green), inside `.tag-list` |

- Do not set `font-size` inside a section. If Figma uses a text style that
  has no class yet, add it to section 4 of main.css (Typography), not to
  the section.
- Exception: if Figma's 1280/1440 frames show a text scaling with the
  layout instead of following the type table, set
  `font-size: calc(N * var(--px))` for that element inside the desktop
  media query, with a comment saying so (example: `.clients__title`).
- Unstyled Figma text (no text style) gets a shared class scaled from the
  nearest style (as the handoff page says), e.g. `.text-statement`.
- New colors or spacing values go into the tokens (section 2) first.
- Section-specific CSS goes in section 7 (Page sections) and should only
  contain that section's layout.

## Approved changes from Figma

- Process section: "the stage" (one picture that changes over five steps)
  replaces Figma's "Process shelf" (`1186:806`). Do not change it back to
  match Figma.
- Team section: the portrait strip replaces Figma's "Team index"
  (`1223:3138`). Do not change it back to match Figma.
- Hero: "From co-founders of Klasio" and the Klasio sentence replace "One of
  the best" and Figma's intro. Footer: GitHub replaces Instagram.
- Claims about people or clients need a public source or the owner's word;
  never invent quotes, results or credentials.
- Go and Rust appear in the copy and technology grid; Figma still has the
  older text.

## Developer HTML handoffs

Some sections come with a demo file in `Figlab UI_Animation/` (hero
animation, engagements, team index, Laravel team story, founder letter). Treat them as the behaviour spec, but:
port GSAP timelines to plain JavaScript in `animations.js`; replace
embedded base64 photos with real AVIF/WebP files; use the shared type
classes for text that Figma styles (Figma wins on type, spacing and
positions; the demo wins on motion and states Figma doesn't show).

Demos on a fixed artboard (e.g. the 1440 × 800 Laravel team story): keep
the demo's coordinates and convert them with a section unit
(`--u: calc(var(--px) * 1760 / 1440)` on desktop), and give tablets and
phones a stacked layout instead of shrinking the artboard.

Photos with a Figma blend mode (e.g. the footer's overlay at 70%): bake
the blend into the image files with Python/PIL instead of CSS
`mix-blend-mode`, so every browser shows the same colours.

Icons drawn with CSS `mask` must be data URIs (see the button arrow), because
browsers block mask images loaded from files on `file://` pages.

## Breakpoints (from the handoff page)

| Range | `--px` | Margins | Notes |
|---|---|---|---|
| Desktop ≥1280 | scales: `100vw / 1920` | 80 (scaled) | whole 1920 composition scales, incl. 2560/3840 |
| Tablet 768–1279 | 1px | 32 | hamburger + Let's Talk in header; content stacks |
| Mobile 320–767 | 1px | 20 (16 at ≤359) | single column |

Use only these media queries: `(max-width: 1279px)`, `(max-width: 767px)`,
`(max-width: 359px)` (and `min-width: 1921px` for the large type range).

## Code rules

- CSS only in `assets/css/main.css` (no inline styles, no `<style>`).
- General behavior in `assets/js/main.js`; animation logic in
  `assets/js/animations.js`. No inline scripts or `onclick`
  (the JSON-LD data block in the head is the one exception).
- Scripts load with `defer`. Respect `prefers-reduced-motion`. Content must
  stay visible and usable if JavaScript fails.
- Images from Figma go in `assets/images/` (download them; never link to
  Figma's temporary URLs). Use relative paths.
- Interactive pieces use real buttons/links with ARIA state
  (`aria-expanded`, `aria-checked`…), visible focus, touch targets ≥44px.

## Version number on CSS and JS links

`index.html` and `privacy.html` link `main.css`, `main.js` and
`animations.js` with `?v=YYYY-MM-DD-N`. Browsers keep these files, so before
every commit that changes any of them, set a new value (the same one on
every link, in both pages). Otherwise returning visitors get the new page
with the old styles and scripts.

## Checking work

Preview with `python3 -m http.server 8000` in this folder. Compare against
Figma at 1920 × 980 by measuring element positions, then check 1440, 1280,
1024, 768, 390 and 320 for overflow, and the console for errors.
