# Phase 04: Outfit Builder

## Objective

Build the outfit builder page where the user selects one item per category (top, bottom, bag), sees a side-by-side thumbnail preview of the combination, and triggers AI generation once all three categories are filled.

## Scope

- Files this phase creates/modifies:
  - `src/pages/Builder.tsx` — outfit builder page (full implementation)
  - `src/components/OutfitSlot.tsx` — single category slot (selected thumbnail or "pick" placeholder)
  - `src/components/CategoryPicker.tsx` — modal/drawer to browse and select items from a category
- Must not touch: `src/lib/hf.ts`, Result page (Phase 5)

## Preconditions

- Phase 2 complete: wardrobe items exist and display correctly
- Phase 3 complete: `ai_description` is cached for items (needed to enable Generate)
- `useAppStore` has `selectedOutfit`, `setOutfitItem`, `clearOutfit`

## Tasks

1. **Create `src/components/OutfitSlot.tsx`**:
   - Props: `category: 'top' | 'bottom' | 'bag'`, `item: WardrobeItem | null`, `onPick: () => void`, `onClear: () => void`
   - If `item` is null: show a large dashed-border placeholder with category icon + "Pick {category}" label. Clicking opens picker.
   - If `item` is set: show the item's photo as thumbnail + category label + small "×" clear button

2. **Create `src/components/CategoryPicker.tsx`**:
   - Props: `category: 'top' | 'bottom' | 'bag'`, `onSelect: (item: WardrobeItem) => void`, `onClose: () => void`
   - Renders as a bottom sheet / modal overlay
   - Loads all wardrobe items for the given category from Supabase
   - Displays items as a scrollable grid of thumbnails
   - Clicking an item calls `onSelect(item)` and closes
   - Shows empty state if no items in category (with link to `/upload`)

3. **Build `src/pages/Builder.tsx`**:
   - Load `selectedOutfit` from Zustand store
   - State: `pickerOpen: 'top' | 'bottom' | 'bag' | null`
   - Layout:
     ```
     [Top slot]   [Bottom slot]   [Bag slot]
     
                [Generate Outfit]
     ```
   - "Generate Outfit" button:
     - Disabled + grayed out if any slot is empty OR if any selected item's `ai_description` is null
     - If `ai_description` is null for a selected item: show tooltip "Still analyzing this item, please wait"
     - When enabled: navigate to `/result` (actual generation happens in Phase 5)
   - "Clear all" link to reset outfit slots

4. **Validation guard** — before enabling Generate, check:
   ```ts
   const canGenerate =
     selectedOutfit.top !== null &&
     selectedOutfit.bottom !== null &&
     selectedOutfit.bag !== null &&
     selectedOutfit.top.ai_description !== null &&
     selectedOutfit.bottom.ai_description !== null &&
     selectedOutfit.bag.ai_description !== null
   ```

## Acceptance Criteria

- All three slots render correctly (placeholder when empty, thumbnail when filled)
- Clicking a slot opens the category picker modal
- Selecting an item from picker fills the slot and closes the modal
- "Generate Outfit" button is disabled when any slot is empty or any description is missing
- Button becomes active once all three slots are filled with described items
- "Clear all" resets all slots
- Navigating away and back preserves selected items (Zustand state persists during session)

## Verification

```bash
npm run dev    # open /builder, test slot selection flow
```

Manual checks:
- Click each slot → correct category items appear in picker
- Select items → slots fill with thumbnails
- Attempt to click Generate before all filled → button is disabled
- Fill all three → button becomes active
- Clear one → button disables again

Evidence to record in `SUMMARY.md`:
- Confirmed Generate button enable/disable behavior
- Confirmed CategoryPicker shows correct items per category

## Idempotence and Recovery

- No data mutations in this phase; all state is in-memory Zustand
- Safe to revisit and re-select items at any time

## Exit Criteria

- [ ] Three OutfitSlot components render correctly in builder layout
- [ ] CategoryPicker opens for correct category and shows only that category's items
- [ ] Selecting item fills slot; "×" clears slot
- [ ] Generate button disabled until all 3 slots filled AND all have `ai_description`
- [ ] "Clear all" resets to empty state
- [ ] `npm run build` exits 0
