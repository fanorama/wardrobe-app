# Phase 06: Polish

## Objective

Harden the user experience with consistent loading states, informative error handling, meaningful empty states, and a mobile-responsive layout across all pages.

## Scope

- Files this phase may modify:
  - All `src/pages/*.tsx` — loading + error + empty state improvements
  - All `src/components/*.tsx` — visual consistency
  - `src/components/Layout.tsx` (new) — shared nav/shell
  - `src/components/Spinner.tsx` (new) — reusable loading spinner
  - `src/components/ErrorMessage.tsx` (new) — reusable error display
- Must not change: core business logic, API calls, data model

## Preconditions

- Phases 1–5 complete: full app flow working end-to-end

## Tasks

1. **Create shared `src/components/Layout.tsx`** — wrapper with:
   - Top nav bar: app logo ("OutfitTwister") + links to Wardrobe and Builder
   - Responsive: hamburger menu on mobile if needed
   - Apply to all pages

2. **Create reusable `src/components/Spinner.tsx`** — centered loading spinner (Tailwind animated spin). Used by Wardrobe, Upload, and Result pages.

3. **Create reusable `src/components/ErrorMessage.tsx`** — props: `message: string`, `onRetry?: () => void`. Shows error text + optional retry button.

4. **Wardrobe page improvements**:
   - Loading state while fetching items from Supabase
   - Error state if Supabase fetch fails
   - Empty state for entire wardrobe (no items at all): show large CTA → "Upload your first item"
   - Mobile: grid switches to 2 columns on small screens

5. **Upload page improvements**:
   - Disable submit button while uploading
   - Show upload progress or spinner on submit
   - File input preview: show thumbnail of selected photo before submitting
   - Validate: reject files > 10MB with clear message before compression

6. **Builder page improvements**:
   - On mobile: stack slots vertically instead of horizontal row
   - Empty wardrobe guard: if user has no items in a category, show "No {category} items — add some first" in the picker

7. **Result page improvements**:
   - Show the prompt used (collapsed/expandable) for transparency
   - Add "Regenerate" button that re-runs generation with same outfit
   - Mobile: image scales to full width

8. **Onboarding note** — on Home page, add a small info banner:
   > "Your wardrobe is saved to this browser. If you clear browser data, your items will be lost."

   This sets expectation about the localStorage UUID dependency.

9. **Overall mobile responsiveness audit**:
   - Test all pages at 375px width (iPhone SE)
   - Ensure no horizontal overflow
   - Tap targets ≥ 44px

## Acceptance Criteria

- All pages have consistent loading spinners while async operations run
- All pages handle errors gracefully (no blank screens, no unhandled promise rejections)
- All empty states are informative and actionable
- App is usable on mobile (375px width) without horizontal scroll
- Navigation is accessible from any page

## Verification

```bash
npm run dev    # test on mobile viewport in DevTools (375px)
npm run build  # build succeeds
npm run lint   # no lint errors
```

Manual checks:
- Simulate slow network (DevTools throttle to "Slow 3G") — loading states appear correctly
- Upload page: select a large file → compression message shown
- Builder on mobile: slots stack vertically
- Navigate all pages using nav bar

Evidence to record in `SUMMARY.md`:
- Confirm mobile layout at 375px: no horizontal scroll
- Confirm loading states visible on Slow 3G throttle

## Idempotence and Recovery

- All changes are additive UI improvements; no data mutations
- Safe to apply incrementally per page

## Exit Criteria

- [ ] Shared Layout with nav applied to all pages
- [ ] Loading spinners on all async operations
- [ ] Error messages with retry on all API-dependent operations
- [ ] Empty states on Wardrobe (global + per category) and Builder picker
- [ ] Upload shows image preview before submit
- [ ] Mobile layout works at 375px without horizontal scroll
- [ ] Onboarding note about localStorage on Home page
- [ ] `npm run build` exits 0
- [ ] `npm run lint` exits 0
