---
name: Nocturne Editorial
colors:
  surface: '#0f141c'
  surface-dim: '#0f141c'
  surface-bright: '#343943'
  surface-container-lowest: '#090e16'
  surface-container-low: '#171c24'
  surface-container: '#1b2028'
  surface-container-high: '#252a33'
  surface-container-highest: '#30353e'
  on-surface: '#dee2ee'
  on-surface-variant: '#e2bdc4'
  inverse-surface: '#dee2ee'
  inverse-on-surface: '#2c313a'
  outline: '#a9888f'
  outline-variant: '#5a4045'
  surface-tint: '#ffb1c3'
  primary: '#ffb1c3'
  on-primary: '#66002d'
  primary-container: '#ff4b8a'
  on-primary-container: '#590026'
  inverse-primary: '#bb0058'
  secondary: '#bcc6e1'
  on-secondary: '#263045'
  secondary-container: '#3f495f'
  on-secondary-container: '#aeb8d3'
  tertiary: '#b9c8de'
  on-tertiary: '#233143'
  tertiary-container: '#8392a6'
  on-tertiary-container: '#1c2b3c'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#ffd9e0'
  primary-fixed-dim: '#ffb1c3'
  on-primary-fixed: '#3f0019'
  on-primary-fixed-variant: '#8f0042'
  secondary-fixed: '#d8e2fe'
  secondary-fixed-dim: '#bcc6e1'
  on-secondary-fixed: '#111b2f'
  on-secondary-fixed-variant: '#3d475d'
  tertiary-fixed: '#d4e4fa'
  tertiary-fixed-dim: '#b9c8de'
  on-tertiary-fixed: '#0d1c2d'
  on-tertiary-fixed-variant: '#39485a'
  background: '#0f141c'
  on-background: '#dee2ee'
  surface-variant: '#30353e'
typography:
  display-hero:
    fontFamily: Playfair Display
    fontSize: 64px
    fontWeight: '600'
    lineHeight: 76px
    letterSpacing: -0.02em
  display-hero-mobile:
    fontFamily: Playfair Display
    fontSize: 38px
    fontWeight: '600'
    lineHeight: 46px
    letterSpacing: -0.01em
  headline-xl:
    fontFamily: Playfair Display
    fontSize: 48px
    fontWeight: '600'
    lineHeight: 58px
    letterSpacing: -0.015em
  headline-xl-mobile:
    fontFamily: Playfair Display
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg:
    fontFamily: Playfair Display
    fontSize: 36px
    fontWeight: '500'
    lineHeight: 46px
  headline-md:
    fontFamily: Playfair Display
    fontSize: 26px
    fontWeight: '500'
    lineHeight: 34px
  title-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 26px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 13px
    fontWeight: '600'
    lineHeight: 18px
    letterSpacing: 0.04em
  label-caps:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.14em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-mobile: 1rem
  margin: 2rem
  margin-mobile: 1.25rem
  space-xs: 0.5rem
  space-sm: 0.75rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

This design system expresses a refined cinematic editorial aesthetic tailored for high-end photography and videography. The visual narrative balances the reverence of milestone events—weddings, cultural ceremonies, and executive galas—with contemporary craftsmanship and visual precision.

The emotional tone evokes exclusivity, quiet prestige, and deep sentimental resonance. Rich midnight depths juxtaposed against crisp white space, high-contrast imagery, and vivid magenta-rose accents project an elevated studio identity. The design rejects sterile SaaS flatness in favor of dramatic editorial tension: generous negative space, sophisticated serif typography, tactile layered surfaces, and micro-deliberate framing evocative of fine-art photography monographs.

## Colors

The palette operates in a cinematic dark-mode default, immersing clients in rich visual presentation where media takes precedence.

- **Canvas & Foundation:** `#0A0F17` anchors the deepest canvas tone.
- **Surface Elevation Steps:** `#111726` (base cards/containers), `#182032` (elevated cards/hover states), `#232D42` (interactive controls, chips, and dividers).
- **Primary Brand Accent:** `#E82A75` serves as the focused focal driver for primary CTAs, active pagination, status badges, and conversion milestones.
- **Border & Rules:** `rgba(255, 255, 255, 0.08)` provides subtle dimensional separation without visual clutter.
- **Typography Scale:** `#FFFFFF` exclusively for headings and primary titles, `#E2E8F0` for primary narrative text, and `#94A3B8` for secondary labels, dates, and metadata.

## Typography

The typographic hierarchy juxtaposes the poetic, classical grace of **Playfair Display** with the sharp, geometric clarity of **Plus Jakarta Sans**.

- **Editorial Headings (Playfair Display):** Reserved for dramatic narrative anchor points, section thematic openers, and high-impact hero statements. It delivers authentic studio craftsmanship and timeless luxury.
- **Interface & Narrative (Plus Jakarta Sans):** Governs all body narratives, form fields, pricing matrices, and functional system metadata. The baseline body size remains strictly at `16px` (`body-md`) and `18px` (`body-lg`) to maintain effortless legibility against dark backdrops.
- **Eyebrow & Sub-headers:** Utilize `label-caps` styled with tracking (`0.14em`) and uppercase transformation to introduce sections, package tiers, and regional coverage tags.

## Layout & Spacing

A strictly regimented 8pt spatial baseline maintains rhythm across viewport transformations.

- **Grid Architecture:** 12-column fluid grid system pinned to a maximum container width of `1280px` for desktop layouts, shifting to 6 columns on tablet, and a single-column flow on mobile.
- **Section Rhythm:** Desktop layouts employ deep vertical breathing room (`py-24` / `6rem` / `96px`), contracting gracefully on mobile (`py-16` / `4rem` / `64px`).
- **Gutter & Margins:** Desktop guttering sits at `1.5rem` (`24px`) with `2rem` (`32px`) canvas offsets. Mobile gutters contract to `1rem` (`16px`) with `1.25rem` (`20px`) margins.
- **Visual Staggering:** Editorial showcase layouts employ asymmetrical column offsets (e.g., alternating 7-column media and 5-column descriptive text cards) to reinforce fine-art portfolio composition.

## Elevation & Depth

Visual hierarchy leverages a tonal surface stacking methodology augmented with ultra-subtle, deep midnight blue ambient shadows.

- **Stacking Architecture:**
  - **Level 0 (Canvas):** `#0A0F17` base floor.
  - **Level 1 (Subsurface Cards):** `#111726` bounded by a 1px border of `rgba(255, 255, 255, 0.08)`.
  - **Level 2 (Interactive Floating Surfaces & Hover States):** `#182032` supported by a soft midnight shadow: `box-shadow: 0 16px 36px -8px rgba(6, 10, 18, 0.65), 0 0 0 1px rgba(255, 255, 255, 0.1)`.
  - **Level 3 (Sticky Navigation & Overlays):** `#0A0F17` at 85% opacity paired with `backdrop-filter: blur(16px)` and a subtle baseline stroke `rgba(255, 255, 255, 0.06)`.
- **Primary Accent Illumination:** High-value focal points (primary CTA buttons, active states) cast a localized radiant glow: `0 8px 24px -4px rgba(232, 42, 117, 0.35)`.

## Shapes

The geometric approach embraces soft architectural contours that bridge classic print framing and sleek modern interface design.

- **Core Radius (`rounded-xl` / 12px):** Standard foundation applied to input fields, service feature blocks, interactive controls, and nested gallery frames.
- **Container Radius (`rounded-2xl` / 16px):** Dedicated to high-level cards, pricing packages, testimonial wrappers, and modal windows.
- **Pill Radius (`rounded-full`):** Reserved exclusively for status indicators, regional coverage tags ("Solo Raya"), and compact CTA controls to create rapid optical differentiation from rectangular content cards.

## Components

### Buttons
- **Primary Action:** Solid `#E82A75` fill, `#FFFFFF` text, `title-sm` weight, `rounded-xl` border radius. Vertical padding `14px`, horizontal padding `28px`. Hover invokes subtle brightness acceleration with an ambient glow (`box-shadow: 0 8px 24px -4px rgba(232, 42, 117, 0.4)`).
- **Secondary Action:** Ghost styling with `1px solid rgba(255, 255, 255, 0.16)`, background `rgba(255, 255, 255, 0.03)`, text `#FFFFFF`. Hover transitions background to `rgba(255, 255, 255, 0.08)` and border color to `rgba(255, 255, 255, 0.3)`.

### Header & Floating Navigation
- **Sticky Header:** Positioned sticky top, desktop height `80px` (`68px` mobile), backdrop blur `16px`, background `rgba(10, 15, 23, 0.85)`, bottom border `rgba(255, 255, 255, 0.08)`. Contains studio wordmark, navigation links in `body-sm` (`#94A3B8` default, `#FFFFFF` active/hover), and quick booking CTA.
- **Floating WhatsApp CTA:** Anchored to bottom right (`right-6`, `bottom-6`). Circular button (`56px` diameter), `#25D366` green or `#E82A75` brand variant with chat icon, elevated with `shadow-2xl` (`rgba(0, 0, 0, 0.5)`).

### Service & Pricing Cards
- **Base Service Card:** Background `#111726`, 1px border `rgba(255, 255, 255, 0.08)`, `rounded-2xl`, internal padding `32px`. Media containers inside adopt `rounded-xl` and 16:9 or 4:5 editorial aspect ratios with subtle zoom on hover.
- **Pricing Cards:** Three-tier matrix. Featured package ("Populer") utilizes an elevated background (`#182032`), a prominent border highlighted with a subtle gradient stroke ending in `#E82A75`, and a pinned pill badge (`label-caps`) at top center with `#E82A75` solid fill.

### Filterable Gallery Grid
- **Category Filter Bar:** Centered pill container with background `#111726` and border `rgba(255, 255, 255, 0.08)`. Individual filter pills use `label-md`; active pill adopts `#E82A75` text and subtle `rgba(232, 42, 117, 0.12)` background.
- **Image/Video Tiles:** Masonry or balanced 3-column grid. Dynamic overlay triggers on hover revealing Playfair Display title, shoot location ("Surakarta"), and delivery category.

### 4-Step Booking Workflow
- Horizontal sequence on desktop (collapsing to vertical stepper on mobile).
- Step numbers rendered in oversized muted `Playfair Display` (`headline-lg`, `rgba(255, 255, 255, 0.2)`). Active step number transitions to `#E82A75`. Cards feature 1px top border indicating current progress state.

### Area Coverage Chips (Solo Raya)
- Tag array displaying local operational regions (Surakarta, Karanganyar, Sukoharjo, Klaten, Boyolali, Wonogiri, Sragen).
- Styled as compact pill chips (`px-4`, `py-2`), background `#182032`, border `rgba(255, 255, 255, 0.08)`, text `#E2E8F0`, typography `label-md`.

### Form Controls & Inputs
- Height `52px`, background `#111726`, border `1px solid rgba(255, 255, 255, 0.12)`, `rounded-xl`, padding `0 16px`. Text color `#FFFFFF`, placeholder `#94A3B8`. Focus state transitions border to `#E82A75` with `0 0 0 3px rgba(232, 42, 117, 0.15)`.

### Testimonial Cards & FAQ Accordions
- **Testimonial Cards:** Background `#111726`, `rounded-2xl`, `p-8`. Includes small editorial quotation mark in `#E82A75`, client couple/individual portrait (`48px` circle), and date/event tag.
- **FAQ Accordion:** Border-bottom only `1px solid rgba(255, 255, 255, 0.08)`. Title in `title-lg`, animated chevron rotating 180 degrees, expandable answer section rendered in `body-md` (`#94A3B8`).