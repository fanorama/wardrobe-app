# Phase 01: Project Setup

## Objective

Scaffold the complete project skeleton: Vite + React + TypeScript + Tailwind CSS, install all dependencies, configure Supabase client, set up React Router routes, implement UUID-based user identity, and wire up environment variables.

## Scope

- Files this phase creates:
  - `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`
  - `src/main.tsx`, `src/App.tsx`
  - `src/lib/supabase.ts`
  - `src/store/useAppStore.ts`
  - `src/pages/Home.tsx`, `src/pages/Wardrobe.tsx`, `src/pages/Upload.tsx`, `src/pages/Builder.tsx`, `src/pages/Result.tsx` (stubs)
  - `.env.local`, `.env.example`, `.gitignore`
  - `tailwind.config.ts`, `postcss.config.js`
- Must not touch: nothing (new project)

## Preconditions

- Node.js >= 18 installed
- npm >= 9 installed
- Supabase project created (get `SUPABASE_URL` and `SUPABASE_ANON_KEY` from Supabase dashboard)
- Groq API key obtained (https://console.groq.com)
- HuggingFace API token obtained (https://huggingface.co/settings/tokens)

## Tasks

1. **Scaffold Vite project**
   ```bash
   npm create vite@latest outfittwister -- --template react-ts
   cd outfittwister
   ```

2. **Install dependencies**
   ```bash
   npm install react-router-dom zustand @supabase/supabase-js browser-image-compression groq-sdk @huggingface/inference
   npm install -D tailwindcss postcss autoprefixer
   npx tailwindcss init -p
   ```

3. **Configure Tailwind** — update `tailwind.config.ts`:
   ```ts
   content: ["./index.html", "./src/**/*.{ts,tsx}"],
   ```
   Add to `src/index.css`:
   ```css
   @tailwind base;
   @tailwind components;
   @tailwind utilities;
   ```

4. **Create `.env.local`** with:
   ```
   VITE_SUPABASE_URL=<your-supabase-url>
   VITE_SUPABASE_ANON_KEY=<your-supabase-anon-key>
   VITE_GROQ_API_KEY=<your-groq-key>
   VITE_HF_API_TOKEN=<your-hf-token>
   ```
   Create `.env.example` with same keys but empty values. Add `.env.local` to `.gitignore`.

5. **Create Supabase client** — `src/lib/supabase.ts`:
   ```ts
   import { createClient } from '@supabase/supabase-js'

   export const supabase = createClient(
     import.meta.env.VITE_SUPABASE_URL,
     import.meta.env.VITE_SUPABASE_ANON_KEY
   )
   ```

6. **Create Zustand store** — `src/store/useAppStore.ts`:
   ```ts
   import { create } from 'zustand'

   interface WardrobeItem {
     id: string
     category: 'top' | 'bottom' | 'bag'
     name: string | null
     image_url: string
     ai_description: string | null
   }

   interface SelectedOutfit {
     top: WardrobeItem | null
     bottom: WardrobeItem | null
     bag: WardrobeItem | null
   }

   interface AppStore {
     userUUID: string
     selectedOutfit: SelectedOutfit
     setOutfitItem: (category: keyof SelectedOutfit, item: WardrobeItem | null) => void
     clearOutfit: () => void
   }

   function getOrCreateUUID(): string {
     const key = 'outfittwister_uuid'
     let uuid = localStorage.getItem(key)
     if (!uuid) {
       uuid = crypto.randomUUID()
       localStorage.setItem(key, uuid)
     }
     return uuid
   }

   export const useAppStore = create<AppStore>((set) => ({
     userUUID: getOrCreateUUID(),
     selectedOutfit: { top: null, bottom: null, bag: null },
     setOutfitItem: (category, item) =>
       set((s) => ({ selectedOutfit: { ...s.selectedOutfit, [category]: item } })),
     clearOutfit: () =>
       set({ selectedOutfit: { top: null, bottom: null, bag: null } }),
   }))
   ```

7. **Set up routing** — `src/App.tsx`:
   ```tsx
   import { BrowserRouter, Routes, Route } from 'react-router-dom'
   import Home from './pages/Home'
   import Wardrobe from './pages/Wardrobe'
   import Upload from './pages/Upload'
   import Builder from './pages/Builder'
   import Result from './pages/Result'

   export default function App() {
     return (
       <BrowserRouter>
         <Routes>
           <Route path="/" element={<Home />} />
           <Route path="/wardrobe" element={<Wardrobe />} />
           <Route path="/upload" element={<Upload />} />
           <Route path="/builder" element={<Builder />} />
           <Route path="/result" element={<Result />} />
         </Routes>
       </BrowserRouter>
     )
   }
   ```

8. **Create page stubs** — each page in `src/pages/` returns a minimal `<div>` with the page name.

9. **Set up Supabase schema** — run in Supabase SQL editor:
   ```sql
   CREATE TABLE IF NOT EXISTS wardrobe_items (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     user_uuid TEXT NOT NULL,
     category TEXT NOT NULL CHECK (category IN ('top', 'bottom', 'bag')),
     name TEXT,
     image_url TEXT NOT NULL,
     ai_description TEXT,
     created_at TIMESTAMPTZ DEFAULT now()
   );

   CREATE INDEX IF NOT EXISTS idx_wardrobe_items_user_uuid ON wardrobe_items(user_uuid);
   ```

10. **Set up Supabase Storage bucket** — in Supabase dashboard:
    - Create bucket named `wardrobe`
    - Set to **Public** (allows reading image URLs without auth)
    - Enable RLS policy: allow insert/select/delete where `true` (personal tool, no auth needed)

## Acceptance Criteria

- `npm run dev` starts without errors, app loads at `localhost:5173`
- Navigating to `/wardrobe`, `/upload`, `/builder`, `/result` renders the stub pages
- `localStorage` contains `outfittwister_uuid` after first load
- `npm run build` completes without errors

## Verification

Commands:
```bash
npm run dev    # confirm no errors in terminal
npm run build  # confirm build output in dist/
npm run lint   # confirm no lint errors
```

Expected results:
- Dev server starts on port 5173
- Build creates `dist/` folder with `index.html`
- UUID appears in browser DevTools → Application → localStorage

Evidence to record in `SUMMARY.md`:
- Paste `npm run build` output (success line)
- Screenshot or note confirming UUID in localStorage

## Idempotence and Recovery

- Safe to re-run: `npm install` and Tailwind init are idempotent
- Supabase SQL uses `CREATE TABLE IF NOT EXISTS` — safe to re-run
- Recovery: delete `node_modules/` and re-run `npm install` if dependency issues

## Exit Criteria

- [ ] `npm run dev` serves app at localhost:5173 with no console errors
- [ ] All 5 routes accessible and render stub content
- [ ] `outfittwister_uuid` present in localStorage on first load
- [ ] `npm run build` exits 0
- [ ] `.env.local` present and NOT committed to git
- [ ] `wardrobe_items` table exists in Supabase
- [ ] `wardrobe` storage bucket exists in Supabase (public)
