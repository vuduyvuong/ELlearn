# DESIGN.md — ELlearn IELTS "Oxford Editorial" Design System

## 1. Visual Direction & Theme
- **Aesthetic**: **Oxford Editorial & Scholar's Study** — tactile warm parchment surfaces paired with crisp Oxbridge ink typography, wax seal accents, and 3D bevelled cards inspired by Haru's craft layout architecture.
- **Core Principles**:
  1. Exceptional legibility for mixed **Vietnamese explanations + Academic English prose + IPA phonetic transcriptions** (`/ˌɪntəˈnæʃənəl/`).
  2. Generous wide-screen breathing room (`max-w-[1720px]`) with a desktop auto-expanding hover rail (`w-[68px]` → `w-62`) that never shifts the main content column.
  3. Mobile-first ergonomics (`safe-area-inset-bottom` 5-tab dock, `>= 44px` tap targets, swipe-friendly drawer).

## 2. Color Tokens (`frontend/src/app/globals.css`)

```yaml
colors:
  background: "#f7f4ec"          # Warm Oxford Parchment base
  surface: "#fffdf8"             # Editorial Cream Card surface
  surface_soft: "#f2ece0"        # Soft paper panels & secondary pills
  surface_parchment: "#ede4d1"   # Highlight parchment cards
  foreground: "#162032"          # Deep Oxford Ink text
  muted_text: "#556070"          # Editorial Slate prose & IPA secondary
  border: "#d5c7ad"              # Tactile paper-gold hairline

  # 5 Signature Module Accents (3D Bevel System)
  oxford_navy: "#1b365d"         # Primary Brand, Courses & Hero Banner
  oxford_navy_deep: "#10223d"    # Hero depth & dark shadows
  racing_green: "#1f4e3d"        # Vocabulary & Mastery Growth
  burgundy_seal: "#8b2635"       # Phonics / IPA Studio & Wax Seal Stamp
  brass_gold: "#a67c2e"          # Grammar, Band Badges & Pro Crown
  cambridge_teal: "#1f5666"      # Flashcards FSRS, Listening & Reading
```

## 3. Typography
- **Primary Sans (Vietnamese + UI)**: `Be Vietnam Pro` (`--font-be-vietnam`, weights 400/500/600/700)
- **Editorial Serif (Titles, Seals, Academic Reading)**: `Newsreader` (`--font-editorial-serif`, weights 500/600/700)
- **Phonetic Mono (IPA & Formulas)**: `JetBrains Mono` (`--font-ipa-mono`, weights 400/500/600)

## 4. Layout, Elevation & Motion
- **Shell**:
  - Desktop (`lg:`+): Fixed `w-[68px]` collapsed rail expanding cleanly to `w-62` on hover (`shadow-[16px_0_40px_-10px_rgba(16,34,61,0.18)]`), frosted sticky topbar `h-16`.
  - Mobile (`< lg`): Sticky header `h-14`, 5-item bottom navigation dock with `safe-area-inset-bottom`, slide-out drawer.
- **3D Tactile Cards**: `rounded-2xl border-[1.5px] border-[#d5c7ad] border-b-[4px] bg-[#fffdf8]/95 shadow-[inset_0_1px_0_rgba(255,253,248,0.9),0_6px_18px_-6px_rgba(22,32,50,0.12)]`.
- **Motion**: GPU-accelerated transforms (`180–240ms cubic-bezier(0.22, 1, 0.36, 1)`), strictly respecting `@media (prefers-reduced-motion: reduce)`.
