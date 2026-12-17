# Design System: YippeeWish

This is the single source of truth for how YippeeWish looks and moves.
It follows the Stitch "design taste" format, so it can be pasted into
Google Stitch or used as a brief by anyone building a new screen.

## 1. Visual Theme & Atmosphere

A calm, gallery-airy workspace that hands the spotlight to the card itself.
The chrome is quiet zinc and frosted glass; colour and motion live on the
canvas, where the celebration happens. Think of a well-lit stationery studio
with one bright ribbon on the desk.

- **Density:** 4 of 10, "Daily App Balanced". The studio is dense where it must
  be (panels, sliders) and airy everywhere else.
- **Variance:** 7 of 10, "Offset Asymmetric". Split hero, zig-zag sections,
  no centred hero, no three equal cards.
- **Motion:** 6 of 10, "Fluid spring". Panels and menus arrive on a spring;
  the card itself may be cinematic, the interface never is.

## 2. Color Palette & Roles

All neutrals come from one zinc ramp. Light and dark themes are declared
together with `light-dark()`, so the app follows the system setting.

| Token | Light | Dark | Role |
|---|---|---|---|
| **Paper** `--bg` | #F4F4F5 | #0D0D10 | Page background |
| **Shelf** `--bg2` | #ECECEF | #141418 | Alternate sections, strip behind templates |
| **Surface** `--surface` | #FFFFFF | #18181B | Solid panels, inputs |
| **Ink** `--ink` | #18181B | #F4F4F5 | Primary text (never pure black) |
| **Muted Steel** `--mut` | #71717A | #A1A1AA | Secondary text, captions, metadata |
| **Hairline** `--line` | rgba(24,24,27,.09) | rgba(255,255,255,.09) | 1px dividers and borders |
| **Ribbon Coral** `--accent` | #E8615A | #E8615A | The single accent: primary buttons, focus rings, active tool, selection frame |
| **Coral Pressed** `--accent-2` | #D04F48 | #F07A73 | Hover and pressed state of the accent |
| **Coral Tint** `--tint` | rgba(232,97,90,.11) | rgba(232,97,90,.18) | Selected chips, active rail button background |
| **Glass** `--glass` | rgba(255,255,255,.66) | rgba(30,30,35,.62) | Floating panels, radial menu, dialogs |
| **Glass High** `--glass-hi` | rgba(255,255,255,.85) | rgba(44,44,50,.80) | Hover on glass, the radial hub |

Rules:
- One accent only. Coral saturation sits near 75%, under the 80% ceiling.
- No purple, no neon, no glowing outer shadows, no gradient text on headings.
- Card templates have their own palettes. Those belong to the card, never to the chrome.

## 3. Typography Rules

- **Interface:** Outfit 400 to 700 (OFL, Google Fonts). Headlines are track-tight
  (-0.02em to -0.035em) with weight-led hierarchy. Sizes scale with
  `clamp()`; the hero headline tops out near 4.4rem.
- **Accent words:** Fraunces italic (OFL), used for one or two words inside a
  headline, never for a whole paragraph and never inside the studio controls.
- **Body:** Outfit 400, line-height 1.55, max 65 characters per line, Muted Steel
  for supporting copy. Minimum 15px on mobile.
- **Numbers:** tabular figures (`font-variant-numeric: tabular-nums`) for the
  timecode, counters and sliders.
- **Card fonts:** the 30-plus OFL display families in the editor are for card
  content only.
- **Banned:** Inter, system-ui as a brand face, Times New Roman, Georgia, Garamond,
  any serif in studio controls.

## 4. Component Stylings

- **Primary button:** Coral fill, white label, 999px radius, 44px minimum height.
  Press state translates 1px down and scales to 0.98 on the spring. No glow.
- **Secondary button:** glass or transparent with a hairline border; hover lifts
  to Glass High.
- **Glass panel** (`.glass`): Glass fill, `backdrop-filter: blur(22px) saturate(1.6)`,
  a 1px inner highlight on top and a soft zinc-tinted drop shadow (`--shadow`).
  Radius 18px (`--r`). Used for the tool panel, on-canvas settings (HUD),
  the template popover and every dialog.
- **Radial menu:** a glass ring of up to 8 round items (radius 96px) around a
  hub. Items fan out with a 16ms stagger on the spring; once open, hover has no
  delay. Hold on an object and slide to pick, or click the handle and click an item.
- **Selection frame:** 1.5px coral outline with round white handles for scale and
  rotate, plus a menu handle that opens the radial menu.
- **Tool rail:** vertical stack of 44px icon buttons on desktop, horizontal bar at the
  bottom on mobile. The active tool uses Coral Tint and a coral icon.
- **Sliders and chips:** hairline tracks, coral thumb; chips are pills with Coral Tint
  when selected.
- **Template strip:** the only thing at the bottom of the studio. Thumbnails are
  live mini renders with a 12px radius.
- **Loaders:** skeleton blocks the size of the final thumbnail. No spinners.
- **Empty states:** a short line plus a one-tap action ("Add a sticker").
- **Dialogs:** glass, enter with a spring scale from 0.96 and fade; Escape closes.

## 5. Layout Principles

- Max content width 1240px, centred, with `clamp(1rem, 4vw, 2rem)` side padding.
- Hero: asymmetric split, copy on the left and a live card in a tilted glass frame on the right.
- Feature sections alternate in a two-column zig-zag. Never three equal cards.
- Full-height areas use `min-height: 100dvh`, never `100vh`.
- Studio: canvas in the centre, tool rail on the left, tool panel slides beside the
  rail and the canvas shifts right to make room. Object settings open next to the
  object. The template strip is the only bottom element.
- Below 900px everything collapses to one column; panels become bottom sheets.
- Grid over flexbox math; no `calc()` percentage hacks; no horizontal scroll on mobile.

## 6. Motion & Interaction

- **Spring:** `--spring` is a CSS `linear()` curve tuned to roughly stiffness 100,
  damping 20, with a small overshoot. `--soft` (`cubic-bezier(.22,1,.36,1)`) is used
  for fades.
- Animate only `transform` and `opacity` in the interface.
- Lists and the radial menu cascade in with short staggers.
- The recipient envelope follows the pointer with a gentle 3D tilt and opens with a
  confetti burst.
- Card motion lives in the scene engine: 3D flips, swings, rises and per-letter
  entrances, layered effects and camera moves, all seamless loops.
- `prefers-reduced-motion: reduce` turns off tilt, confetti, staggers and card loops;
  cards then show their final frame.

## 7. Anti-Patterns (Banned)

- Emoji inside interface chrome (stickers on cards are content, not chrome).
- The Inter font; generic serifs.
- Pure black #000000.
- Neon or outer-glow shadows; purple or blue AI gradients.
- More than one accent colour in the interface.
- Gradient text on large headings.
- Centred hero sections; three equal feature cards in a row.
- Custom mouse cursors.
- Overlapping text and images.
- Filler such as "Scroll to explore" or bouncing chevrons.
- Copywriting clichés such as "Elevate", "Seamless", "Unleash", "Next-Gen".
- Fake round statistics. Every number on the site is counted from real data.

## Group invitation: the shared desk

The artwork, not a form, is the first thing an invited signer sees. The
asymmetric desktop spread sets the complete card on a neutral zinc mat and
a single correspondence list beside it. On narrow screens the complete
card leads the wishes, with no crop or horizontal overflow. Offer the option
to write a wish as a compact disclosure rather than an open form. Use one
subtle type treatment in the headline: Outfit with a Fraunces accent word.
The calm neutral chrome uses deep coral (#A13D37 light, #F58F86 dark) for
accessible links, signing and ink rules. Notes are chronological with
line breaks preserved, not pasted banner text. The mat settles with a short
perspective spring and can replay the existing card animation on request;
loaded notes stagger into place once. All animation respects reduced motion.

## Catalogue: a gallery of folios

The card is the main image, displayed whole on a zinc presentation mat.
An unembellished caption pairs the design name with its real format or
collection, using a single open-arrow mark to signal the action. Keep the
main shelf responsive and offer style filters without adding crawlable
filtered URLs. Public occasion and recipient galleries remain static
linked WebP previews; use the same image paths, route slugs, canonicals
and structured data. The fine-stationery subset uses original engraved
Atelier ornaments where the motif fits. Preserve richer illustrations
for playful and culturally specific designs.

### Homepage: Scroll Dive

The hero opens with a compact three-card orbit. Each card takes the front
position; the rear card rises above the overlap instead of disappearing.
Below the hero, a separate scroll-driven gallery gives eight real designs
their own turns. Normal page scrolling controls the orbit and reverses it
without capturing the wheel or swipe. Previous and Next offer the same
selection without a scroll gesture, and the front design opens in Studio.
With reduced motion, the gallery is compact and the same buttons choose
between still frames. All homepage folios, standard and Premium, play their
own scene rather than a decorative hover effect; offscreen previews stop.
