# AGENTS.md

## Project Overview

OutfitTwister is a digital wardrobe and outfit builder web app. Users upload clothing photos (tops, bottoms, bags), which are compressed, stored in Supabase Storage, and auto-described by Groq Vision (LLaMA 4 Scout). Users then select items from their wardrobe to compose an outfit, and the app will generate an AI avatar wearing that outfit (HuggingFace inference, planned).

**Stack:**

- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4
- **Routing**: React Router DOM
- **State**: Zustand (ephemeral user UUID + selected outfit)
- **Backend**: Supabase (Postgres DB + Storage bucket `wardrobe`)
- **AI — description**: Groq SDK (`meta-llama/llama-4-scout-17b-16e-instruct` vision)
- **AI — avatar (planned)**: HuggingFace Inference API

## Setup

1. Copy `.env.example` to `.env.local` and fill in all four keys:

```
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_GROQ_API_KEY=
VITE_HF_API_TOKEN=
```

2. Install dependencies:

```bash
npm install
```

3. Supabase schema (run in the Supabase SQL editor):

```sql
create table wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_uuid text not null,
  category text not null check (category in ('top', 'bottom', 'bag')),
  name text,
  image_url text not null,
  ai_description text,
  created_at timestamptz default now()
);

-- Public read bucket named "wardrobe" must exist with public access enabled.
```

## Development

```bash
npm run dev       # Vite dev server (localhost:5173)
npm run build     # tsc -b && vite build
npm run preview   # Preview production build
npm run lint      # ESLint (TS/TSX files only)
```

There is no test suite yet. Validate changes by running the dev server and exercising the affected flow manually.

## Architecture

```
src/
  App.tsx               # BrowserRouter + route definitions
  pages/
    Home.tsx            # Landing / entry point
    Wardrobe.tsx        # Gallery of uploaded items, grouped by category
    Upload.tsx          # Upload form — file → compress → Supabase → Groq description (fire-and-forget)
    Builder.tsx         # Item picker (stub, Phase 3)
    Result.tsx          # AI avatar result (stub, Phase 4+)
  components/
    WardrobeCard.tsx    # Single item card with delete
    CategoryGrid.tsx    # Category-filtered item grid
  lib/
    supabase.ts         # Supabase client singleton
    groq.ts             # describeOutfitItem() — Groq Vision call
    wardrobe.ts         # CRUD helpers (upload, fetch, delete, updateAiDescription)
  store/
    useAppStore.ts      # Zustand: userUUID (localStorage) + selectedOutfit
```

**User identity**: No auth. Each browser session gets a stable UUID stored in `localStorage` (`outfittwister_uuid`). All DB and storage operations are scoped to this UUID.

**Upload flow**: `Upload.tsx` → `uploadWardrobeItem()` (compress → Storage → DB insert) → navigate to `/wardrobe` → fire-and-forget `describeOutfitItem()` → `updateAiDescription()` patches the DB row with the Groq result.

## Code Style

- TypeScript strict mode via `tsconfig.app.json`
- Tailwind CSS v4 (PostCSS plugin, no `@apply` — use utility classes inline)
- Functional components only; no class components
- Named exports for components except page-level defaults (pages use `export default`)
- No barrel `index.ts` files
- Prefer `??=` and optional chaining over verbose null checks
- Keep Supabase calls inside `src/lib/wardrobe.ts`; keep Groq calls inside `src/lib/groq.ts`
- Lint rules: `eslint-plugin-react-hooks` (enforced) + `eslint-plugin-react-refresh` (warn)

## Environment Variables

All variables are prefixed `VITE_` and exposed to the browser. Do not add server-side secrets here — this is a pure client-side app.

| Variable               | Purpose                              |
| ---------------------- | ------------------------------------ |
| `VITE_SUPABASE_URL`    | Supabase project URL                 |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key           |
| `VITE_GROQ_API_KEY`    | Groq Cloud API key (vision model)    |
| `VITE_HF_API_TOKEN`    | HuggingFace token (avatar gen, WIP)  |

## Pull Request Guidelines

- Title format: `[scope] Brief description` — e.g., `[wardrobe] add drag-to-reorder`
- Run `npm run lint` and `npm run build` before committing; both must pass
- No test suite yet — describe manual verification steps in the PR body
- Keep PRs scoped to one phase or one feature; avoid mixing unrelated changes

## Common Gotchas

- **Groq description is fire-and-forget**: `Upload.tsx` navigates away before the Groq call resolves. Errors are swallowed via `.catch(console.error)`. The `ai_description` column will be `null` until Groq responds and `updateAiDescription` patches the row.
- **Image URL path parsing**: `deleteWardrobeItem` extracts the storage path by splitting on `/wardrobe/`. If the bucket name ever changes, update this parsing too.
- **No RLS on Supabase**: The app relies on UUID-scoped queries for isolation, not Supabase Row Level Security. For production, add RLS policies keyed on `user_uuid`.
- **Tailwind v4**: Uses `@tailwindcss/postcss` — config is in `tailwind.config.ts`. Do not use the old `tailwind.config.js` CDN pattern.
