---
name: SyntaxPress Design System
description: Mythical brutalist letterpress — tactile print craft fused with sacred geometry, dark surfaces, and extreme typographic scale. Esoteric, not playful.
colors:
  ink-50:      "#f7f6f3"
  ink-100:     "#eae8e1"
  ink-200:     "#d5d0c3"
  ink-300:     "#b8b09e"
  ink-400:     "#9a8f79"
  ink-500:     "#7d7260"
  ink-600:     "#635a4d"
  ink-700:     "#504840"
  ink-800:     "#3d3733"
  ink-900:     "#2a2522"
  ink-950:     "#1a1715"
  press:       "#6b1a1a"
  press-light: "#8b2e2e"
  press-dark:  "#3d0a0a"
  press-muted: "#9b5050"
  paper:       "#faf8f5"
  paper-warm:  "#f5f0e8"
  paper-cream: "#f0ebe0"
typography:
  headline-hero:
    fontFamily: Cormorant Garamond
    fontSize: 120px
    fontWeight: "700"
    lineHeight: 0.9
    letterSpacing: 0.05em
  headline-xl:
    fontFamily: Cormorant Garamond
    fontSize: 72px
    fontWeight: "700"
    lineHeight: 0.95
    letterSpacing: 0.05em
  headline-lg:
    fontFamily: Cormorant Garamond
    fontSize: 48px
    fontWeight: "600"
    lineHeight: 1.05
    letterSpacing: 0.05em
  headline-md:
    fontFamily: Cormorant Garamond
    fontSize: 30px
    fontWeight: "600"
    lineHeight: 1.15
    letterSpacing: 0.05em
  headline-sm:
    fontFamily: Cormorant Garamond
    fontSize: 20px
    fontWeight: "500"
    lineHeight: 1.25
    letterSpacing: 0.05em
  headline-xs:
    fontFamily: Cormorant Garamond
    fontSize: 16px
    fontWeight: "500"
    lineHeight: 1.35
    letterSpacing: 0.05em
  body-md:
    fontFamily: DM Sans
    fontSize: 16px
    fontWeight: "400"
    lineHeight: 1.625
    letterSpacing: 0em
  body-sm:
    fontFamily: DM Sans
    fontSize: 14px
    fontWeight: "400"
    lineHeight: 1.5
    letterSpacing: 0em
  label:
    fontFamily: JetBrains Mono
    fontSize: 12px
    fontWeight: "400"
    lineHeight: 16px
    letterSpacing: 0.2em
  label-xs:
    fontFamily: JetBrains Mono
    fontSize: 10.4px
    fontWeight: "400"
    lineHeight: 16px
    letterSpacing: 0.2em
spacing:
  unit: 4px
  container-max: 1280px
  gutter: 24px
  section-gap: 80px
components:
  btn-press:
    backgroundColor: "{colors.ink-950}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "12px 24px"
  btn-press-hover:
    backgroundColor: "{colors.press}"
  btn-outline:
    backgroundColor: transparent
    textColor: "{colors.ink-800}"
    typography: "{typography.label}"
    padding: "12px 24px"
  btn-outline-hover:
    backgroundColor: "{colors.ink-950}"
    textColor: "{colors.paper}"
  btn-press-inverted:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-950}"
    typography: "{typography.label}"
    padding: "12px 24px"
  btn-press-inverted-hover:
    backgroundColor: "{colors.press}"
    textColor: "{colors.paper}"
  mono-label:
    textColor: "{colors.ink-500}"
    typography: "{typography.label-xs}"
  mono-label-inverted:
    textColor: "{colors.ink-400}"
    typography: "{typography.label-xs}"
  status-badge:
    typography: "{typography.label-xs}"
    padding: "4px 8px"
  status-badge-intake:
    backgroundColor: "#e0f2fe"
    textColor: "#0369a1"
  status-badge-assets:
    backgroundColor: "#ffedd5"
    textColor: "#c2410c"
  status-badge-copy:
    backgroundColor: "#fef9c3"
    textColor: "#a16207"
  status-badge-stage:
    backgroundColor: "#fef3c7"
    textColor: "#b45309"
  status-badge-complete:
    backgroundColor: "#d1fae5"
    textColor: "#065f46"
  status-badge-discarded:
    backgroundColor: "{colors.ink-100}"
    textColor: "{colors.ink-400}"
---

## Overview

SyntaxPress is a print-on-demand brand built around typeset phrases that function as recognitions, not declarations. "Solvitur Ambulando." "All Rockets Are Unstable." "Meditate & Create." These are not slogans — they are words the buyer has already been thinking. The brand surfaces them.

The design language is **mythical brutalist letterpress**: the mechanical skeleton of extreme-contrast print craft fused with the weight and gravity of the esoteric. Industrial structure. Sacred geometry underneath. Dark surfaces where warranted. Type so large it bleeds off the viewport.

This is not a playful brand. It is a serious one. The aesthetic is for the person who already knows — it does not explain itself and does not try to be accessible to everyone. The buyer is a creative professional, a spiritual practitioner, a philosophical maker in their late 20s to mid-40s who spends money on things that carry meaning and almost nothing on things that don't.

**Two surfaces, one language:**
- **Storefront** — dark hero, enormous type, oppressive negative space. The product is a relief from the pressure of the design, not a competition with it.
- **Admin pipeline** — functional, data-dense, same tokens at reduced scale. Monospace everywhere. No decoration beyond what the system provides.

## Colors

The palette is three families. No additional hues are introduced — the constraint is load-bearing.

**Ink** is a warm neutral scale with a slight brown undertone. Not cool gray — warm, like aged paper and dried ink. The depth of ink-950 (`#1a1715`) is the backbone of every dark surface. Use it for text, backgrounds on dark sections, and borders that need to recede. The warm undertone keeps dark sections from feeling sterile.

**Press** is oxblood — a deep, dried-blood red. Not bright, not orange, not alarming. It is the color of oxidized metal, deep red clay, the darkest letterpress ink pulled from a well-used press. This is the sole chromatic accent in the system.

- `press` (`#6b1a1a`) — the standard accent; used for hover states on primary buttons, active states, selected indicators
- `press-light` (`#8b2e2e`) — for secondary hover states on dark surfaces
- `press-dark` (`#3d0a0a`) — near-black red; used for depth on very dark sections
- `press-muted` (`#9b5050`) — dusty, muted; for supporting ornamental uses

Use press sparingly. On dark surfaces (ink-950 background), even a thin rule in press reads at full intensity. The system earns its impact through restraint.

**Paper** is the light surface family. `paper` (`#faf8f5`) is the default background for all light sections. `paper-warm` is for inset panels and cards. `paper-cream` is for hover fills only. These values have warmth — they are not white.

**Status colors** are the only non-press hues in the system. They appear exclusively in the admin pipeline on status badges. Never use them in storefront UI.

## Typography

Three fonts. Three roles. No exceptions.

**Cormorant Garamond** (display) — the voice of the brand. A high-contrast old-style serif that at large scales reads as chiseled stone, at small scales as fine print. Always rendered with `tracking-display` (0.05em). The scale is pushed to extremes in this system: `headline-hero` at 120px with `line-height: 0.9` creates the sensation of type pressed into the surface at maximum pressure. This is intentional. The type should feel physically heavy.

Cormorant can be used in italic for pull quotes and empty states. At the hero scale, roman weight only. Weights 400, 500, 600, 700 are loaded.

**DM Sans** (body) — used for paragraph text, product descriptions, form field input, and prose. Never for labels, navigation, or UI chrome. Invisible when doing its job.

**JetBrains Mono** (mono) — ALL labels, navigation, CTAs, price tags, badge text, category slugs, status indicators, and micro-copy. Always uppercase. Always `tracking-widest` (0.2em). The extreme tracking applied to monospace is the system's signature: it reads as type set in a catalog, printed once, permanent.

**Scale contrast is the primary design move.** The tension between 120px Cormorant and 10.4px JetBrains Mono — with nothing in between at intermediate display sizes on the hero — is what gives the system its character. Do not fill the space between them with intermediate sizes on hero sections. Let the contrast be extreme.

**The two tracking values — non-negotiable:**
- `tracking-display` (0.05em) — all Cormorant Garamond, always
- `tracking-widest` (0.2em) — all JetBrains Mono, always, in uppercase

The custom `text-2xs` size (0.65rem / ~10.4px) is the floor. Do not go smaller.

## Layout

The storefront uses a max-width of 1280px centered. The admin uses a fixed sidebar + main content area.

**Dark sections** use ink-950 as the background with paper or ink-300 text. The homepage hero is always a dark section. On dark sections: paper/light text for body, ink-400 for mono labels, press-light for interactive hover states. The inverted button (`btn-press-inverted`) is available for dark section CTAs.

**Scale and overflow.** On hero sections, the `headline-hero` type is permitted to overflow its container or bleed toward the viewport edge on mobile. This is not a responsive failure — it is the intended behavior. The crop is the design.

**Asymmetric moments.** One intentional grid break per major page is correct. A headline that overflows its column, a rule that terminates at 60% of the page width, a section number set outside the margin. More than one break per page reads as chaos. One reads as deliberate.

**Vertical rhythm** follows a 4px base unit. Section gaps on the storefront are a minimum of 80px. The admin is tighter.

The grain texture (SVG fractal noise, 3% opacity, `position: fixed`) is applied globally via `.grain` on `<body>`. It reads across both light and dark surfaces. Do not remove it.

## Elevation & Depth

The system is flat. No decorative drop shadows. Depth is achieved through:

- **Color contrast** — paper surfaces with ink-200 borders on light; ink-900 surfaces with ink-700 borders on dark
- **Type scale** — the enormous headline creates visual weight that needs no shadow
- **Whitespace** — space above an element signals hierarchy
- **The product card lift** — `-translate-y-1` on hover, subtle shadow at 6% opacity. The only motion-based depth cue in the storefront.

Rule lines (`.rule-line`, `.rule-line-thick`) are the primary horizontal dividers. They fade at both edges — a reference to the ink fade at the margins of a letterpress impression. On dark sections, use `ink-700` for rule lines instead of the default `ink-300`.

## Shapes

All corners are square. No border-radius on any interactive element, card, input, badge, or button. This is the hardest constraint in the system and the most visible one. The rectangle is the type block. The type block does not have rounded corners.

**Exceptions under consideration:** None. The constraint is currently total.

## Components

### Buttons — Light Surface

**btn-press** — primary action on light surfaces. ink-950 background, paper text, mono label, uppercase, 0.2em tracking. Hover: oxblood (`press`). Active: scale 98%. Square corners.

**btn-outline** — secondary action on light surfaces. Transparent background, ink-300 border, ink-800 text. Hover: fills to ink-950 / paper — becomes visually identical to `btn-press`. No intermediate state.

### Buttons — Dark Surface

**btn-press-inverted** — primary action on ink-950 sections. paper background, ink-950 text. Hover: fills to oxblood with paper text. Maintains the same scale and typography as `btn-press`.

### Labels

**mono-label** — `font-mono text-2xs uppercase tracking-widest text-ink-500`. On dark surfaces, use `mono-label-inverted` with `text-ink-400`. Every label in the system uses one of these two variants. No exceptions.

Form labels use the same mono treatment with ink-700 (light surface) or ink-300 (dark surface) for readable contrast.

### Status Badges

Admin pipeline only. Six fixed states with fixed colors. Color meanings do not transfer to any storefront context.

| Status | Color |
|--------|-------|
| intake | sky |
| assets | orange |
| copy | yellow |
| stage | amber |
| complete | emerald |
| discarded | ink/gray |

### Rule Lines

`.rule-line` (1px) — standard separator. `.rule-line-thick` (2px) — major section break. Both use center-fade gradient. On dark surfaces, adjust to `via-ink-700` instead of `via-ink-300`.

### Product Card

`.product-card` — hover: `-translate-y-1` with subtle shadow, 300ms ease-out. Square corners. Image area uses `paper-cream` as background when no image is present.

## Do's and Don'ts

**Do:**
- Use the ink scale for all neutrals — the warm undertone is structural
- Render all UI chrome in JetBrains Mono, uppercase, tracking-widest
- Apply tracking-display (0.05em) to every instance of Cormorant Garamond
- Push the display scale to extremes — the tension between 120px serif and 10.4px mono is the design
- Keep all corners square on every interactive element
- Use dark sections (ink-950 background) for hero and high-gravity brand moments
- Apply `.grain` globally on body — it reads on both light and dark surfaces
- Allow hero type to overflow or bleed toward the viewport edge on mobile

**Don't:**
- Do not add border-radius anywhere
- Do not use press/oxblood for status semantics — it is reserved for brand hover states and active indicators
- Do not use DM Sans for labels or navigation
- Do not introduce hues outside ink / press / paper and the six pipeline status colors
- Do not reduce the 0.2em tracking on mono elements
- Do not use Cormorant Garamond without tracking-display
- Do not use JetBrains Mono in sentence case — always uppercase
- Do not make the hero approachable — the oppressive negative space and extreme type scale are intentional
- Do not use playful copy, exclamation points, or colloquial language in UI text or brand moments
