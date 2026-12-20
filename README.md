# ExamPrompt

**Build exam-ready study prompts in seconds.**

ExamPrompt is a 100% client-side, mobile-first Next.js web application for students preparing for exams with AI assistants. Instead of typing ad-hoc prompts under exam pressure, users tap structured goals, source types, marking formats, timelines, and precision guardrails to compile a deterministic, anti-hallucination prompt ready to copy into Gemini, ChatGPT, Claude, or NotebookLM.

![ExamPrompt Quick Mode showing study goals, source materials, and live compiled prompt](docs/screenshots/quick-mode-overview.png)

## Core Features

- **3 Progressive Modes (`Quick | Standard | Full Control`):** Start with 3-tap prompt generation in `Quick` mode (with core guardrails auto-applied), or switch to `Standard` and `Full Control` for marking mixes, mastery level, output pacing, grounding rules, and conflict handling.
- **Ordered Multi-Select Study Goals:** Stack up to 4 goals (`80/20 Cheat Sheet`, `Worked Numericals`, `Active Recall Quiz`, `Intuition & Comparisons`, `Formula & Derivation Sheet`, `Answer Grader & Gap Fix`) delivered in the exact numbered order tapped.
- **Zero-Typing Multi-Source Auto-Role Matrix:** Select any combination of `Syllabus`, `PYQs`, `Messy College PPT`, `Textbook / Dense PDF`, `Handwritten Notes`, `My Attempted Answers`, or standalone `No File (Topic Only)`. When 2+ file sources are selected, the engine automatically ranks them into a priority hierarchy (`Tier 1 -> Tier 2 -> Tier 3`) and adds conflict-resolution instructions.
- **Unified Answer Style & Mixed-Paper Mapping:** Lock a single exam format (`2M`, `5M`, `10M`, `NUM`, `MCQ`, `VIVA`) or select multiple formats to automatically inject a Mixed-Paper Mapping Rule that tags each output block appropriately.
- **Prompt Health Detector & 1-Click Fixes:** Flags overloaded panic configurations, unused `Hide Answers` toggles, and multi-file truncation risks with inline 1-click remediation buttons.
- **Client-Side AI Model Tier Recommender:** Scores prompt complexity (goals, source count/OCR difficulty, strictness) to suggest a Tier 1 (Fast), Tier 2 (Balanced + Thinking), or Tier 3 (Deep Reasoning) model.
- **Manual Edit Protection:** Edit the compiled prompt directly in the preview textarea without losing changes when toggling UI controls; reset or resync on demand.
- **Local Library & JSON Backups:** Save custom presets, pin up to 2 user presets to the top rail alongside 4 built-in presets, browse/restore the last 10 copied prompts, and export/import full workspace backups as `.json`.

---

## Screenshots

### Full Control Mode (Marks, Pacing & Guardrails)
<img src="docs/screenshots/full-control-options.png" alt="ExamPrompt Full Control options for answer style, timeline pacing, and precision guardrails" width="600" />

### Local-First Library & Prompt History
<img src="docs/screenshots/library-history-modal.png" alt="ExamPrompt Library and Backups modal showing saved prompt history" width="480" />

---

## Tech Stack

- **Framework:** Next.js (App Router)
- **Language:** TypeScript (strict typed domain models and pure engine functions)
- **UI & Styling:** React, Tailwind CSS (Light Mode default), `next/font/google` (`Inter`), custom responsive components (no external UI component kit)
- **Icons:** `lucide-react`
- **State & Persistence:** React Hooks (`useState`, `useMemo`, `useEffect`, `useRef`) + browser `localStorage` + client-side JSON file import/export
- **Backend / Auth:** None (zero server endpoints, zero accounts, zero file uploads)

---

## Folder & File Structure

```text
src/
├── app/
│   ├── globals.css                    # Tailwind CSS entry, light color-scheme base styles, and .no-scrollbar utility
│   ├── layout.tsx                     # Root HTML layout, Inter font configuration, viewport themeColor, and SEO metadata
│   └── page.tsx                       # Entry route rendering ExamPromptBuilder
├── components/
│   ├── ExamPromptBuilder.tsx          # Top-level client controller: state, localStorage hydration, manual-edit lock, layout, mobile sticky bar, and preview sheet
│   ├── BuilderSections.tsx            # Left-column builder UI for Steps 01–06 with mode-based visibility and 4-level visual hierarchy
│   ├── PromptPreviewPanel.tsx         # Live editable prompt textarea, health warning banners, model tier pill, attachment hint, Copy CTA, and AI launchers
│   └── LibraryDrawer.tsx              # Slide-over drawer with Presets (save/pin/delete), History (last 10 copies), and JSON Backup (export/import)
├── lib/
│   ├── catalog.ts                     # Static option catalogs, limits, mode metadata, DEFAULT_STATE, 4 built-in presets, and AI launcher URLs
│   ├── engine.ts                      # Pure logic engine: mode resolver, state transitions, auto-role ranker, model tier scorer, health detector, and prompt compiler
│   └── storage.ts                     # Safe localStorage persistence, pin-cap enforcement, history deduplication, and version-2 JSON backup serializer/validator
└── types/
    └── exam-prompt.ts                 # All TypeScript union types, state shapes, engine output types, preset/history models, and backup schema
```

---

## How It Works (Architecture & Data Flow)

ExamPrompt separates **UI rendering** (`src/components/`), **static configuration** (`src/lib/catalog.ts`), **pure prompt logic** (`src/lib/engine.ts`), and **persistence** (`src/lib/storage.ts`).

### 1. State Management & Mode Resolution
- `ExamPromptBuilder.tsx` owns a single `PromptBuilderState` object hydrated from `localStorage` on mount and persisted on every change.
- User selections are never erased when switching modes. Instead, `resolveEffectiveConfig(state)` computes an `EffectiveConfig` snapshot for the active mode:
  - **`quick`:** Applies smart defaults (`same_day`, `all_at_once`, `highYield8020`, `zeroFluff`, auto-balanced formats, and `strict` grounding unless `no_file` is active).
  - **`standard`:** Respects user selections for goals, sources, answer styles, timeline, core 5 guardrails, binary grounding (`strict` vs `open`), `subject`, and `focusSkip`, while preserving `outputPacing` if applied via a health fix.
  - **`full`:** Exposes all state fields including `currentLevel`, `outputPacing`, 3-state `grounding`, `conflictStrategy`, `skipBasics`, and `weakSpot`.

### 2. Pure Engine Processing (`src/lib/engine.ts`)
Derived values are recomputed via `useMemo` whenever `state` changes:
1. **`buildPrompt(state)`** compiles up to 6 deterministic Markdown sections:
   - `1. Exam Scope` (subject, focus/skip, weak spot)
   - `2. Source Rules & Grounding` (single-source cleanup rules or multi-source Tier 1 → Tier 2 → Tier 3 auto-hierarchy + conflict rule + grounding rule)
   - `3. Deliverables (Follow This Exact Order)` (rendered in the exact array order of `state.goals`)
   - `4. Answer Format & Marking Depth` (locked single format or Mixed-Paper Mapping Rule when 2+ styles are selected)
   - `5. Timeline & Pacing` (timeline directive + optional mastery level + one-shot vs. module-by-module pacing)
   - `6. Precision Guardrails` (active toggles, with `hideAnswers` strictly scoped to quizzes/drills)
2. **`computeModelTier(state)`** calculates a point score from max goal weight (`1–2`), multi-goal stacking (`+1`), source complexity (`1–3`), and strictness/trap analysis (`+1`), mapping to Tier 1 (`<= 3`), Tier 2 (`4–5`), or Tier 3 (`6+`).
3. **`detectHealthWarnings(state)`** checks for `panic_overload`, `hide_answers_unused`, and `truncation_risk`, pairing each warning with pure fix actions handled by `applyHealthFix(state, fixId)`.

### 3. Persistence & Copy Flow (`src/lib/storage.ts`)
Data is stored locally under three keys:
- `examprompt_v2_workspace` — active `PromptBuilderState`
- `examprompt_v2_presets` — user-created `PresetConfig[]`
- `examprompt_v2_history` — last 10 `HistoryEntry[]` items (deduplicated by exact prompt text)

Copying uses `navigator.clipboard.writeText` with a hidden-textarea `document.execCommand('copy')` fallback for non-secure or restricted mobile browser contexts, then logs the copied prompt and state snapshot to history. Backups serialize all three stores into a `{ version: 2, exportedAt, workspace, savedPresets, history }` JSON payload validated by `parseBackupJson()` on import.

---

## Local Setup & Commands

### Prerequisites
- Node.js 18.18+ (or 20+ recommended for current Next.js releases)
- npm (or your preferred Node package manager)

### Installation & Running Locally

```bash
# 1. Clone the repository
git clone <your-repo-url>
cd <your-repo-folder>

# 2. Install dependencies (ensures lucide-react and Next.js packages are installed)
npm install

# 3. Start the local development server
npm run dev
```

Open `http://localhost:3000` in your browser.

### Environment Variables
None required. ExamPrompt runs 100% client-side with no API keys or backend configuration.

### Verification Commands

```bash
# Strict TypeScript check
npx tsc --noEmit

# Production build verification
npm run build
```

> **Tailwind CSS Note:** `src/app/globals.css` uses Tailwind v4 syntax (`@import "tailwindcss";`). If your project setup uses Tailwind v3, replace that line with `@tailwind base; @tailwind components; @tailwind utilities;`.

---

## Key Design Decisions & Constraints

Maintainers modifying this codebase should preserve the following invariants:

1. **Non-Destructive Mode Switching:** Switching between `Quick`, `Standard`, and `Full Control` must never mutate or wipe selections made in other modes. Always handle mode-specific defaults inside `resolveEffectiveConfig()` rather than resetting React state.
2. **State Invariants in `src/lib/engine.ts`:**
   - At least **1 study goal** and **1 source** must always remain selected (`toggleGoalInState` and `toggleSourceInState` block deselecting the last active item).
   - Goals are capped at `MAX_GOALS = 4` and retain insertion order so deliverable numbering matches user intent.
   - `no_file` is strictly mutually exclusive with all file sources: selecting `no_file` clears file chips and sets `grounding` to `'open'`; selecting any file source removes `no_file` and restores `'strict'` grounding.
3. **Quick Mode `no_file` Edge Case:** In `Quick` mode, Step 06 is hidden by default—except when `no_file` is selected, which automatically reveals a dedicated Subject/Topic input inside Step 02 so users cannot copy an empty topic-only prompt.
4. **Manual Edit Lock:** Typing in the compiled prompt textarea sets `isManuallyEdited = true` and displays `manualPrompt` instead of overwriting user edits on chip taps. Users must explicitly click `Reset to auto` / `Sync latest` (or apply a preset/history restore) to return to live compiler output.
5. **Smart-Scoped `hideAnswers`:** The compiler applies the answer-hiding instruction *only* to Active Recall quizzes and unsolved practice drills—never to cheat sheets, formulas, or worked reference examples.
6. **Hard Caps & Backup Schema:**
   - Max **2 pinned user presets** (`MAX_PINNED_PRESETS = 2`); pinning a third automatically unpins the oldest pinned preset.
   - Max **10 history entries** (`MAX_HISTORY_ITEMS = 10`).
   - JSON backups enforce `version: 2` in `parseBackupJson()`. If you make breaking changes to `PromptBuilderState`, bump the schema version and add a migration path.
7. **Mobile-First Visual Hierarchy:** Keep Light Mode (`color-scheme: light`) as default, preserve 44px+ touch targets on mobile controls, keep the mobile sticky bottom bar and bottom-sheet preview lightweight, and maintain the monochrome palette (emerald reserved for copy/import confirmation; amber reserved strictly for conflict warnings and manual-edit badges).

---

## Contributing & License

### Contributing
1. Open an issue describing the bug, edge case, or proposed improvement (include viewport size/browser for mobile UI issues).
2. Fork the repository and create a feature branch from `main`.
3. Keep business logic pure inside `src/lib/engine.ts` and type definitions centralized in `src/types/exam-prompt.ts`.
4. Run `npx tsc --noEmit` and `npm run build` before opening a Pull Request, and verify mobile ergonomics at a phone viewport (e.g., `390x844`).

### License
This project is licensed under the **MIT License**. See the [`LICENSE`](./LICENSE) file for full terms.
