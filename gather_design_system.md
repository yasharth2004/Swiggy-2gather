---
name: "Gather — Social Planning Design System"
description: "A warm, inviting, light-themed mobile design system for Gather, blending Swiggy Dineout & Scenes discovery with social group planning."
---

## Overview

Gather is a social group-planning and experience-booking mobile app integrated with Swiggy Dineout and Scenes. The design system balances energetic, food-and-experience warmth with crisp, scannable minimalism. Generous off-white breathing room, pure white cards with hairline borders, and a soft warm-peach header wash keep group decisions effortless, while vibrant orange calls to action and mint-emerald match badges guide friends from "Who's free?" to a booked night out.

## Colors

The palette pairs a clean off-white canvas (`#F6F7F9`) and pure white cards (`#FFFFFF`) with a warm peach top-header gradient (`#FFF5EE` fading into `#F6F7F9`). Vibrant Orange (`#FC8019`) anchors primary actions and active navigation, while Emerald Match (`#059669`) on Mint Pill (`#ECFDF5`) signals group compatibility and availability.

- **Vibrant Orange (`#FC8019`):** Used for primary action buttons ("Plan"), active bottom navigation, and food-intent avatar rings.
- **Emerald Match (`#059669`) & Mint Pill (`#ECFDF5`):** Used for group match percentage badges, "Down for tonight" status dot, and available-now avatar rings.
- **Surfaces & Text:** Primary text uses `#111827` and secondary metadata uses `#6B7280` over `#FFFFFF` cards bordered by `#EAECF0`.

```yaml
colors:
  vibrant-orange: "#FC8019"
  peach-tint: "#FFF5EE"
  skin-light: "#FBECE2"
  skin-mid: "#F4DAC8"
  skin-deep: "#ECC9B2"
  orange-soft: "#FFF1E6"
  orange-deep: "#984800"
  emerald-match: "#04825B"
  mint-pill: "#ECFDF5"
  amber-pill: "#FEF3C7"
  amber-text: "#B45309"
  light:
    primary: "#984800"
    on-primary: "#FFFFFF"
    surface: "#F6DFCE"
    on-surface: "#111827"
    surface-card: "#FFFFFF"
    on-surface-card: "#111827"
    on-surface-variant: "#5C4B42"
    outline: "#E2C9B8"
```

## Typography

Gather uses **Plus Jakarta Sans** across all headline, title, body, and label roles for its friendly geometric proportions, crisp legibility at small mobile sizes, and tabular numeric clarity for prices, times, and match percentages.

```yaml
typography:
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.1px
```

## Layout & Spacing

Designed for a 390x844px mobile-first viewport with 16px horizontal page margins (`page-margin`) and 12px vertical rhythm (`section-gap`) between cards and sections, built on a 4px base grid.

```yaml
spacing:
  xs: 4px
  sm: 8px
  section-gap: 12px
  page-margin: 16px
  lg: 20px
  xl: 24px
```

## Elevation & Depth

Cards sit on `#FFFFFF` with a crisp `1px` border (`#EAECF0`) and a soft ambient drop shadow (`0 2px 8px rgba(17, 24, 39, 0.04)`) to separate them gently from the `#F6F7F9` canvas without heavy visual weight. The fixed bottom navigation bar uses a clean `#FFFFFF` surface with a `1px` top border (`#EAECF0`).

## Shapes

Cards use a consistent `16px` corner radius (`rounded-card`), status toggles and badges use full pill radii (`9999px`), and compact buttons use `9999px` pills or `12px` rounded corners.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  card: 16px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel immediate and lightweight: tap feedback on cards and pill buttons settles in `120ms` with `ease-out`, while status toggles transition color and opacity smoothly without shifting layout.

```yaml
motion:
  tap-feedback:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-transition:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is warm, concise, and action-oriented in sentence case. Use dot-separated metadata (`"Sat, 7:30 PM · 1.2 km · ₹499/person"`), Indian Rupee (`₹`) formatting with tabular figures, and crisp verb-led actions (`"Start Plan"`, `"Plan"`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
