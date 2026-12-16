# Design System — Meterline Audit

## Theme & Color Palette (Linear / Stripe / Vercel)
- **Color Strategy:** Restrained monochrome neutral palette with a single sharp savings accent.
- **Light Mode (Default):**
  - Canvas Background: `#FAFAFA` (`oklch(0.985 0 0)`)
  - Elevated Surface: `#FFFFFF` (`oklch(1 0 0)`)
  - Primary Ink: `#09090B` (`oklch(0.141 0.005 285.8)`)
  - Muted Ink: `#52525B` (`oklch(0.442 0.017 285.8)`, `>= 4.5:1` on `#FAFAFA`/`#FFFFFF`)
  - Hairline Borders: `1px solid #E4E4E7` (`oklch(0.92 0.004 286.3)`)
- **Dark Mode Tokens (Optional / Future):**
  - Canvas: `#09090B`, Surface: `#18181B`, Border: `#27272A`
- **Semantic Accents:**
  - Savings Accent: **Emerald** (`#10B981` fills/bars, `#047857` / `#065F46` high-contrast text on light backgrounds)
  - Warning / Inferred Badge: **Amber** (`#D97706` / `#FEF3C7` surface with `#78350F` text)
  - Grade F / Error: **Rose** (`#E11D48` / `#FFF1F2` surface with `#881337` text)
- **Zero Decorative Effects:** No purple/indigo gradients, no floating blobs, no heavy drop shadows, no `border + box-shadow` ghost cards.

## Typography
- **UI & Headings:** `IBM Plex Sans` (`next/font/google`, `display: swap`), `text-balance` on headings.
- **Data, Currency & Tokens:** `JetBrains Mono` with `font-variant-numeric: tabular-nums` on every dollar figure, token count, percentage, and Efficiency Grade.

## Layout & Components
- **Desktop (`lg:`):** 2-column split workspace (`max-w-7xl`, `lg:grid-cols-12`: 5-col intake left, 7-col live Audit Receipt right) so savings are visible above the fold.
- **Mobile (`390×844`):** Single-column stack with top sticky/quick-jump savings banner and hairline-divided Top-3 model list.
- **Forms & Cards:** Flat `1px` bordered panels (`rounded-lg`), zero nested cards, `>= 36px–44px` touch targets.

## Motion (Emil Kowalski)
- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
- Tactile press: `active:scale-[0.98]` (`120ms`)
- Waterfall bars: `transform: scaleX()` (`200ms var(--ease-out)`)
- Respects `@media (prefers-reduced-motion: reduce)`.
