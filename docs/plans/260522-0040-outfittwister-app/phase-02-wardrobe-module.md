# Phase 02: Wardrobe Module

## Objective

Build the wardrobe feature end-to-end: an upload form that saves compressed photos to Supabase Storage and inserts a DB row, plus a collection grid page that displays all items grouped by category (top, bottom, bag) with delete capability.

## Scope

- Files this phase creates/modifies:
  - `src/pages/Upload.tsx` — full upload form
  - `src/pages/Wardrobe.tsx` — collection grid
  - `src/components/WardrobeCard.tsx` — single item card
  - `src/components/CategoryGrid.tsx` — grid section per category
  - `src/lib/wardrobe.ts` — data access functions (upload, fetch, delete)
- Must not touch: `src/lib/groq.ts`, `src/lib/hf.ts` (Phase 3+)

## Preconditions

- Phase 1 complete: Supabase client configured, `wardrobe_items` table exists, `wardrobe` bucket exists
- `.env.local` populated with Supabase keys

## Tasks

1. **Create `src/lib/wardrobe.ts`** — data access layer:

   ```ts
   import { supabase } from './supabase'
   import imageCompression from 'browser-image-compression'

   export async function uploadWardrobeItem(
     userUUID: string,
     file: File,
     category: 'top' | 'bottom' | 'bag',
     name?: string
   ) {
     // Compress image
     const compressed = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1024 })

     // Upload to Storage
     const path = `${userUUID}/${crypto.randomUUID()}.jpg`
     const { error: storageError } = await supabase.storage
       .from('wardrobe')
       .upload(path, compressed, { contentType: 'image/jpeg' })
     if (storageError) throw storageError

     // Get public URL
     const { data: { publicUrl } } = supabase.storage.from('wardrobe').getPublicUrl(path)

     // Insert DB row
     const { data, error: dbError } = await supabase
       .from('wardrobe_items')
       .insert({ user_uuid: userUUID, category, name: name || null, image_url: publicUrl })
       .select()
       .single()
     if (dbError) throw dbError

     return data
   }

   export async function fetchWardrobeItems(userUUID: string) {
     const { data, error } = await supabase
       .from('wardrobe_items')
       .select('*')
       .eq('user_uuid', userUUID)
       .order('created_at', { ascending: false })
     if (error) throw error
     return data
   }

   export async function deleteWardrobeItem(itemId: string, imageUrl: string) {
     // Extract storage path from URL
     const path = imageUrl.split('/wardrobe/')[1]
     await supabase.storage.from('wardrobe').remove([path])
     const { error } = await supabase.from('wardrobe_items').delete().eq('id', itemId)
     if (error) throw error
   }
   ```

2. **Create `src/components/WardrobeCard.tsx`** — displays photo + category label + name (if set) + delete button. Shows spinner if `ai_description` is null (will be used in Phase 3).

   Props: `item: WardrobeItem`, `onDelete: (id: string) => void`

3. **Create `src/components/CategoryGrid.tsx`** — receives `title: string` and `items: WardrobeItem[]`, renders a labeled section with a horizontal/grid scroll of `WardrobeCard` components. Shows "No items yet" empty state if array is empty.

4. **Build `src/pages/Wardrobe.tsx`**:
   - On mount: call `fetchWardrobeItems(userUUID)` 
   - Render three `CategoryGrid` sections: Tops, Bottoms, Bags
   - "Add item" button → navigate to `/upload`
   - Handle delete: call `deleteWardrobeItem`, then remove from local state

5. **Build `src/pages/Upload.tsx`**:
   - Form fields: file input (accept="image/*"), category select (top/bottom/bag), optional name text input
   - On submit: call `uploadWardrobeItem`, show loading state during upload, navigate to `/wardrobe` on success
   - Show error message if upload fails

6. **Update `src/pages/Home.tsx`** — add nav links to `/wardrobe` and `/builder`

## Acceptance Criteria

- User can upload a photo with a selected category → item appears in Wardrobe grid under correct section
- Uploaded images are visible in Supabase Storage dashboard
- `wardrobe_items` row exists in DB with correct `user_uuid`, `category`, `image_url`
- Delete button removes item from grid and from Supabase Storage + DB
- Empty state message shows for categories with no items
- Images are compressed (file size < 1MB uploaded)

## Verification

```bash
npm run dev    # open /upload, upload a photo, check /wardrobe shows item
npm run build  # build still succeeds
```

Manual checks:
- Open Supabase dashboard → Storage → wardrobe → confirm file exists
- Open Supabase dashboard → Table Editor → wardrobe_items → confirm row exists
- Delete item from UI → confirm removed from both Storage and DB

Evidence to record in `SUMMARY.md`:
- Supabase Storage screenshot or note confirming file uploaded
- Successful upload + display + delete cycle confirmed

## Idempotence and Recovery

- Safe to re-run: upload creates new rows; existing rows unaffected
- Recovery: manually delete test rows/files from Supabase dashboard if needed
- Rollback: delete all rows/files in Supabase for test UUID

## Exit Criteria

- [ ] Upload form submits and redirects to `/wardrobe`
- [ ] Uploaded item visible in correct category grid
- [ ] Item present in Supabase Storage and `wardrobe_items` table
- [ ] Delete removes item from UI, Storage, and DB
- [ ] Empty state shown for categories with no items
- [ ] `npm run build` exits 0
