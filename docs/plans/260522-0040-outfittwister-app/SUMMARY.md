# Implementation Plan: OutfitTwister App

> Created: 2026-05-22 00:40

## Purpose / Big Picture

Build OutfitTwister — a personal OOTD (Outfit of the Day) visualizer. The user uploads photos of their clothes categorized as top, bottom, and bag; picks one item per category in an outfit builder; then the app generates a stylized AI illustration of a person wearing that combination.

This is a personal tool (no login, no multi-user) meant for casual fashion use.

## Objective

Build a full React web app with:
1. A wardrobe manager (upload + browse by category)
2. An outfit builder (select one per category, preview)
3. An AI generation pipeline (Groq Vision for description caching, FLUX.1 for stylized avatar output)

## Context and Orientation

- Relevant docs: Brainstorm session (2026-05-22) — all design decisions were finalized there
- New project: no existing files to follow
- Stack: React + Vite, Tailwind CSS, Supabase (Storage + DB), Groq API, Hugging Face Inference API
- Constraints:
  - No authentication — UUID generated once and stored in `localStorage`
  - Budget: free tier only (Groq free, HuggingFace free, Supabase free)
  - Fallback image gen: Replicate if HuggingFace rate-limits

## Scope

### In scope
- Project scaffolding (Vite + React + Tailwind + Supabase client)
- UUID-based user identity (localStorage, no auth)
- Wardrobe: upload photo + category, view grid per category, delete item
- Groq Vision: auto-generate outfit description on upload, cached in DB
- Outfit Builder: select 1 per category, thumbnail preview, validate before generate
- AI Generation: build prompt from descriptions, call FLUX.1-schnell (HF), display + download result
- Error handling, loading states, empty states, mobile-responsive layout

### Out of scope
- Multi-user / authentication
- Outfit history / saved looks
- Social sharing features
- Outfit rating or recommendation engine
- Rename/edit item after upload (can be added post-MVP)

## Architecture & Approach

**User identity:** On first load, generate `crypto.randomUUID()` and store in `localStorage` as `outfittwister_uuid`. All Supabase queries filter by this UUID.

**Upload → AI description flow:**
1. User selects photo → client-side compress (max 1MB) using `browser-image-compression`
2. Upload to Supabase Storage (`wardrobe/{uuid}/{itemId}.jpg`)
3. Insert row in `wardrobe_items` with `ai_description = null`
4. Async: send image URL to Groq Vision (Llama 3.2 Vision) → receive description → update row with `ai_description`
5. Card shows loading spinner while `ai_description` is null

**Outfit builder → generate flow:**
1. User picks one item per category; all three must be selected to enable "Generate"
2. Fetch `ai_description` for each selected item from DB (already cached)
3. Build prompt: `"stylized fashion illustration of a person wearing {top_desc}, {bottom_desc}, carrying {bag_desc}, clean white background, full body, digital art style"`
4. POST to HuggingFace Inference API (`black-forest-labs/FLUX.1-schnell`)
5. Display generated image + download button

**Routing (React Router v6):**
```
/            → Home (quick links)
/wardrobe    → Wardrobe collection grid
/upload      → Upload form
/builder     → Outfit Builder
/result      → Generated image result
```

**State management:** Zustand for `selectedOutfit: { top, bottom, bag }` and `userUUID`.

## Progress

- [x] Plan approved for execution.
- [-] Phase 1: Project Setup — in progress.
- [-] Phase 2: Wardrobe Module — in progress.
- [-] Phase 3: Groq Vision Integration — in progress.
- [ ] Phase 4: Outfit Builder — pending.
- [ ] Phase 5: AI Generation — pending.
- [ ] Phase 6: Polish — pending.
- [ ] Final verification pending.

## Phases

- [-] **Phase 1 [S]: Project Setup** — Vite + React + Tailwind + Supabase init, routing, UUID identity, env config
- [ ] **Phase 2 [M]: Wardrobe Module** — Supabase schema, upload form, storage, collection grid, delete
- [-] **Phase 3 [M]: Groq Vision Integration** — Auto-describe on upload, cache ai_description, card loading state
- [ ] **Phase 4 [M]: Outfit Builder** — Category selection UI, 3-thumbnail preview, validation, generate trigger
- [ ] **Phase 5 [M]: AI Generation** — Prompt builder, FLUX.1 via HF Inference API, result page, download
- [ ] **Phase 6 [S]: Polish** — Loading states, error handling, empty states, mobile layout

## Key Changes

- `src/lib/supabase.ts` — Supabase client singleton
- `src/lib/groq.ts` — Groq Vision API call
- `src/lib/hf.ts` — HuggingFace Inference API call
- `src/store/useAppStore.ts` — Zustand store (userUUID, selectedOutfit)
- `src/pages/` — Home, Wardrobe, Upload, Builder, Result
- `src/components/` — WardrobeCard, CategoryGrid, OutfitSlot, GenerateButton
- Supabase: `wardrobe_items` table + `wardrobe` storage bucket

## Validation and Acceptance

```bash
npm run dev          # dev server starts without errors
npm run build        # production build succeeds
npm run lint         # no lint errors (ESLint)
```

Manual acceptance:
- Upload a top, bottom, bag → all appear in wardrobe grid with descriptions
- Select one of each → "Generate" button becomes active
- Click Generate → AI image displayed on result page
- Download button saves image to disk

## Idempotence and Recovery

- Safe re-run: all phases are additive; re-running setup commands is safe
- Supabase schema: use `CREATE TABLE IF NOT EXISTS` — safe to re-run
- Storage bucket: create via Supabase dashboard (idempotent if already exists)
- Rollback: all changes are local until deployment; no production impact

## Dependencies

| Package | Reason |
|---|---|
| `react-router-dom` | Client-side routing |
| `zustand` | Lightweight state management |
| `@supabase/supabase-js` | Supabase client |
| `browser-image-compression` | Client-side image resize before upload |
| `groq-sdk` | Groq Vision API |
| `@huggingface/inference` | HuggingFace Inference API |

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| HuggingFace rate limit on free tier | Add clear error message + retry button; document Replicate as upgrade path |
| Groq Vision returns poor description | Prompt-engineer the Groq request for structured output (color, type, style) |
| Supabase Storage public URL exposure | Wardrobe bucket set to public read — acceptable for personal tool with UUID-based isolation |
| Large photo uploads slow down UX | Compress to max 1MB client-side before any upload |
| UUID lost if localStorage cleared | Document this limitation in the UI (info tooltip or onboarding note) |

## Surprises & Discoveries

- 2026-05-22 01:33 WIB — `npm create vite@latest .` could not scaffold into the existing docs-only project root non-interactively, so the Vite React TypeScript scaffold was created manually at the plan's root-level file targets.
- 2026-05-22 01:41 WIB — Current Tailwind installs v4, which requires `@tailwindcss/postcss` instead of using `tailwindcss` directly as the PostCSS plugin.
- 2026-05-22 10:05 WIB — `.env.local` is missing in this worktree, so Phase 2 live Supabase upload/display/delete checks cannot be completed locally yet.
- 2026-05-24 19:35 WIB — The Groq SDK throws during client construction when `VITE_GROQ_API_KEY` is missing. Client construction was deferred into `describeOutfitItem` so a missing key is handled by the upload flow's non-blocking `.catch(console.error)` path instead of crashing the app during route import.
- 2026-05-24 20:10 WIB — Groq decommissioned `llama-3.2-11b-vision-preview`; the current documented replacement for this vision workload is `meta-llama/llama-4-scout-17b-16e-instruct`.
- 2026-05-24 20:22 WIB — Groq returned `failed to retrieve media` when analyzing the Supabase public URL. The upload flow now sends Groq the already-compressed local image as a base64 data URL, avoiding external media retrieval failures.

## Execution Progress

- 2026-05-22 01:27 WIB — Started Phase 1: Project Setup. Verified local preconditions: Node v26.1.0 and npm 11.13.0.
- 2026-05-22 01:39 WIB — Created root-level Vite/React/TypeScript scaffold, Tailwind/PostCSS config, env files, Supabase client, Zustand UUID store, and stub route pages.
- 2026-05-22 01:42 WIB — Installed npm dependencies. `npm install` completed with 187 audited packages and 0 vulnerabilities.
- 2026-05-22 01:43 WIB — Verification passed: `npm run lint` exited 0.
- 2026-05-22 01:43 WIB — Verification passed: `npm run build` exited 0 and produced `dist/index.html` plus bundled JS/CSS assets. Success line: `✓ built in 1.18s`.
- 2026-05-22 01:45 WIB — Verification passed: `npm run dev -- --host 127.0.0.1` started Vite on `http://127.0.0.1:5173/`; `/`, `/wardrobe`, `/upload`, `/builder`, and `/result` returned the app shell.
- 2026-05-22 01:47 WIB — Verification passed: `.env.local` exists locally and `git check-ignore .env.local` confirms it is ignored.
- 2026-05-22 01:46 WIB — Remaining manual Phase 1 checks: inspect browser localStorage for `outfittwister_uuid`; create Supabase `wardrobe_items` table; create public `wardrobe` storage bucket and policies.
- 2026-05-22 01:50 WIB — Started Phase 2: Wardrobe Module. Implementing the scoped upload, fetch, display, and delete workflow files.
- 2026-05-22 10:02 WIB — Phase 2 implementation added `src/lib/wardrobe.ts`, `src/components/WardrobeCard.tsx`, `src/components/CategoryGrid.tsx`, and updated `Home`, `Wardrobe`, and `Upload` pages for upload, grouped display, empty states, and delete flow.
- 2026-05-22 10:03 WIB — Verification passed: `npm install` restored local dependencies after `eslint` and `tsc` were missing from `node_modules`.
- 2026-05-22 10:03 WIB — Verification passed: `npm run lint` exited 0.
- 2026-05-22 10:03 WIB — Verification passed: `npm run build` exited 0. Success line: `✓ built in 2.11s`.
- 2026-05-22 10:04 WIB — Verification passed with escalated localhost access: Vite dev server started on `http://127.0.0.1:5173/`; `/`, `/wardrobe`, `/upload`, `/builder`, and `/result` returned `HTTP/1.1 200 OK`.
- 2026-05-22 10:05 WIB — Phase 2 remains in progress because `.env.local` is missing and live Supabase checks for upload, Storage row/file, DB row, and delete cannot be completed.
- 2026-05-24 19:26 WIB — Started Phase 3: Groq Vision Integration. Proceeding with implementation because the requested target is `phase-3`; live Supabase/Groq verification still depends on `.env.local`.
- 2026-05-24 19:35 WIB — Phase 3 implementation added `src/lib/groq.ts`, `updateAiDescription` in `src/lib/wardrobe.ts`, non-blocking Groq description generation after upload in `src/pages/Upload.tsx`, pending-description polling in `src/pages/Wardrobe.tsx`, and an `Analyzing...` card state in `src/components/WardrobeCard.tsx`.
- 2026-05-24 19:35 WIB — Verification passed: `npm install` restored local dependencies after `eslint` and `tsc` were missing from `node_modules`.
- 2026-05-24 19:35 WIB — Verification passed: `npm run lint` exited 0.
- 2026-05-24 19:35 WIB — Verification passed: `npm run build` exited 0. Success line: `✓ built in 1.52s`. Vite emitted the existing chunk-size warning for a JS asset over 500 kB.
- 2026-05-24 19:36 WIB — Verification passed with escalated localhost access: Vite dev server started on `http://127.0.0.1:5173/` and `curl -I http://127.0.0.1:5173/` returned `HTTP/1.1 200 OK`; server was stopped afterward.
- 2026-05-24 19:36 WIB — Phase 3 remains in progress because `.env.local` is missing, so live upload-to-Groq verification cannot be completed. No sample `ai_description` value is available, and polling-stop behavior has not been confirmed against Supabase data.

## Decision Log

- 2026-05-22 00:40 — Decision: Use UUID in localStorage instead of auth. Rationale: personal tool, no need for account system; keeps complexity minimal.
- 2026-05-22 00:40 — Decision: Cache Groq Vision description in DB. Rationale: avoid re-calling the API every time an item is selected in the builder.
- 2026-05-22 00:40 — Decision: Use FLUX.1-schnell via HuggingFace free tier. Rationale: zero cost for personal use; Replicate documented as upgrade path.
- 2026-05-24 19:26 WIB — Decision: Execute Phase 3 despite Phase 2's manual live checks remaining blocked. Rationale: user explicitly requested `phase-3`, and the Phase 3 implementation can be completed and statically verified without live Supabase credentials.

## Outcomes & Retrospective

To be completed by `execute-plan` after final verification.

## Open Questions

- None — all decisions resolved in brainstorm session.
