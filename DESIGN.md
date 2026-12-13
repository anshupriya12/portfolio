# Design direction — "Plates"

## Three directions explored

**A · Plates (chosen).** A scientific atlas / lab notebook. Pearl paper, ink, and a single cobalt accent with a mist blue-grey secondary. Expressive high-contrast serif display against a precise grotesk and mono "instrument" labels.
Graphic language: contour maps, specimen plates, figure captions, registration ticks.
Motion: a live decision boundary (a classifier being "trained" in the hero) and small instrument figures per project.

**B · Signal Grid.** Swiss-brutalist: bone background, cobalt + safety-orange, a visible 12-column grid, enormous
grotesk numerals, oscilloscope-style traces. Strong, but it reads as "design studio" more than "researcher", and the
cobalt/orange pairing is very common in current engineering portfolios.

**C · Night Instrument.** Graphite dark theme with a warm amber phosphor accent, radial/polar charts and a
particle "lattice". Moody and cinematic, but sits close to the dark-mode-with-glow look the brief asks to avoid, and
dark-only limits reading comfort for long case studies.

## Decision

A wins on: **originality** (atlas/plate language is rare in portfolios), **technical credibility** (the hero is a real
kernel classifier, not decoration), **motion fit** (contours, traces and flows are natural to animate) and
**accessibility** (ink on paper gives 14:1+ body contrast; dark "inverse" sections are used for rhythm, not as the base).

## System — Pearl Clean

All colours live in one token layer at the top of `css/site.css` (palette tokens → semantic tokens). Components only
use the semantic tokens; the dark closing band re-maps them via `.inverse`.

| Palette token | Value | Use |
| --- | --- | --- |
| `--pearl` | `#F5F3EE` | page background (dominant) |
| `--pearl-band` | `#EFECE6` | quiet alternate section bands |
| `--white` | `#FFFFFF` | cards and figure grounds |
| `--stone` | `#DAD6CE` | rules, borders, hairlines |
| `--mist` | `#B8C4D9` | muted blue-grey: secondary data, contours |
| `--ink-900` | `#252A30` | primary text, dark closing band |
| `--grey-600` | `#666B70` | secondary text |
| `--cobalt` | `#4169E1` | accent: graphics, large type, filled controls |
| `--cobalt-deep` | `#3558C9` | accent for small text on light grounds (≥ 5:1) |
| `--cobalt-light` | `#9DB4F5` | accent on the dark band |

Every text/background pair in use meets WCAG AA (body 13:1, secondary ≥ 4.5:1, small accent ≥ 5:1).

**Rhythm.** `--sec-y` (section padding), `--head-gap` (heading → content) and `--block-y` (between blocks) are fluid
tokens; consecutive plain sections share one gap instead of doubling it.

**Type.** Instrument Serif (display, roman + italic), Geist (text, variable 100–900), Geist Mono (labels, figures).
All self-hosted from `/fonts`.
Fluid scale: `--t-hero` 5rem→24rem (bounded by viewport height), `--t-h2` 2.6→6.5rem, body 1.0625rem/1.6.

**Space.** 4 px base: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 144. Page margin `clamp(20px, 4vw, 64px)`,
12-column grid, gutter `clamp(16px, 2.2vw, 32px)`.

**Details.** 1 px ink rules at 18 % opacity, registration-tick corners on figures, mono captions ("FIG. 2.1"),
no shadows, no blur, no gradients (except the contour artwork). Radius is 0 except pills for tags.

**Motion.** One easing family — `cubic-bezier(.2,.7,.1,1)` for entrances (≤ 900 ms), linear for data. Entrances are
reveals of mask + translate; figures only run while visible; everything respects `prefers-reduced-motion` and the
hero artwork has a pause control.

## Content rules

Every fact comes from `resume.pdf` or the previous site. Figures marked "schematic" are illustrations of the
documented approach, not data. No metrics beyond those in the résumé.
