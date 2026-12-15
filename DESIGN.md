# Meterline Audit — Design System

- **Aesthetic Direction:** Restrained FinOps Instrument (crisp off-white `#f8fafc` canvas, pure `#ffffff` flat surfaces with 1px `#e2e8f0` hairline borders, `#0f172a` ink, `#0f766e` deep teal primary accent, zero decorative gradients or glassmorphism).
- **Typography:** `Inter` (UI/prose) + `JetBrains Mono` (`tabular-nums` for all dollar figures, token counts, and grades).
- **Motion (Emil Kowalski Philosophy):**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
  - Button press feedback: `active:scale-[0.98]` (120ms)
  - Bar/state transitions: `180ms var(--ease-out)` (explicit properties only, never `transition: all`)
  - Full `@media (prefers-reduced-motion: reduce)` support.
- **Anti-Slop Rules:** Zero nested cards, zero `gray-on-color`, zero floating pill kickers above H1, >= 4.5:1 text contrast everywhere.

