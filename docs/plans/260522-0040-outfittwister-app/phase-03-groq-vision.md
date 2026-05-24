# Phase 03: Groq Vision Integration

## Objective

After a wardrobe item is uploaded, automatically send the image to Groq Vision (Llama 3.2 Vision) to generate a concise outfit description and cache it in the `ai_description` DB column. WardrobeCards show a loading spinner while the description is pending.

## Scope

- Files this phase creates/modifies:
  - `src/lib/groq.ts` — Groq Vision API call
  - `src/lib/wardrobe.ts` — add `updateAiDescription` function
  - `src/pages/Upload.tsx` — trigger Groq call after upload (non-blocking)
  - `src/components/WardrobeCard.tsx` — show spinner when `ai_description` is null
- Must not touch: `src/lib/hf.ts`, outfit builder, result page

## Preconditions

- Phase 2 complete: upload flow works, items stored in DB with `ai_description = null`
- `VITE_GROQ_API_KEY` set in `.env.local`

## Tasks

1. **Create `src/lib/groq.ts`** — Groq Vision call:

   ```ts
   import Groq from 'groq-sdk'

   const groq = new Groq({ apiKey: import.meta.env.VITE_GROQ_API_KEY, dangerouslyAllowBrowser: true })

   export async function describeOutfitItem(imageUrl: string, category: 'top' | 'bottom' | 'bag'): Promise<string> {
     const categoryLabel = { top: 'shirt/top/jacket', bottom: 'pants/skirt/shorts', bag: 'bag/purse/backpack' }[category]

     const response = await groq.chat.completions.create({
       model: 'meta-llama/llama-4-scout-17b-16e-instruct',
       messages: [
         {
           role: 'user',
           content: [
             {
               type: 'image_url',
               image_url: { url: imageUrl },
             },
             {
               type: 'text',
               text: `Describe this ${categoryLabel} for a fashion illustration prompt. Be concise (max 15 words). Include: color, pattern (if any), style/type. Example: "white oversized linen button-down shirt". Only output the description, no extra text.`,
             },
           ],
         },
       ],
       max_tokens: 60,
     })

     return response.choices[0].message.content?.trim() ?? `${category} item`
   }
   ```

2. **Add `updateAiDescription` to `src/lib/wardrobe.ts`**:

   ```ts
   export async function updateAiDescription(itemId: string, description: string) {
     const { error } = await supabase
       .from('wardrobe_items')
       .update({ ai_description: description })
       .eq('id', itemId)
     if (error) throw error
   }
   ```

3. **Trigger Groq call in `src/pages/Upload.tsx`** — after `uploadWardrobeItem` returns the new item:
   - Navigate to `/wardrobe` immediately (don't await Groq)
   - In background (fire-and-forget): call `describeOutfitItem(item.image_url, category)` → call `updateAiDescription(item.id, description)`
   - Use `console.error` to log failures silently (non-blocking)

   ```ts
   const item = await uploadWardrobeItem(...)
   navigate('/wardrobe')

   // Non-blocking background description
   describeOutfitItem(item.image_url, item.category)
     .then((desc) => updateAiDescription(item.id, desc))
     .catch(console.error)
   ```

4. **Update `src/components/WardrobeCard.tsx`** — when `ai_description` is null, show a small spinner badge or "Analyzing..." label on the card. When description arrives (via polling or re-fetch), show a checkmark or remove the badge.

   Polling strategy: the Wardrobe page re-fetches items every 5 seconds if any item has `ai_description = null`. Stop polling when all items have descriptions.

   ```tsx
   // In Wardrobe.tsx
   useEffect(() => {
     const hasNullDesc = items.some((i) => i.ai_description === null)
     if (!hasNullDesc) return
     const interval = setInterval(() => {
       fetchWardrobeItems(userUUID).then(setItems)
     }, 5000)
     return () => clearInterval(interval)
   }, [items])
   ```

## Acceptance Criteria

- After uploading an item, navigating to `/wardrobe` shows the card with "Analyzing..." state
- Within ~5–10 seconds, the card updates to show the description is ready (spinner removed)
- `wardrobe_items` row in Supabase shows non-null `ai_description`
- Description is concise and relevant (e.g., "navy blue slim-fit chinos")
- If Groq fails (e.g., network error), item remains in wardrobe with `ai_description = null` and card stays in "Analyzing..." state — no crash

## Verification

```bash
npm run dev    # upload item, watch wardrobe page for spinner → resolved state
```

Manual checks:
- Open Supabase → Table Editor → `wardrobe_items` → confirm `ai_description` populated within ~10s
- Check browser DevTools network tab for Groq API call

Evidence to record in `SUMMARY.md`:
- Sample `ai_description` value for one test upload
- Confirm polling stops once all items have descriptions

## Idempotence and Recovery

- Safe to re-run: re-uploading generates new item + new Groq call; existing items unaffected
- If Groq call fails silently: description stays null, card stays in "Analyzing..." — no data loss
- Manual recovery: update `ai_description` directly in Supabase if needed

## Exit Criteria

- [ ] Groq Vision called after every upload
- [ ] `ai_description` populated in DB within ~10 seconds
- [ ] WardrobeCard shows "Analyzing..." while `ai_description` is null
- [ ] Polling in Wardrobe page updates cards after description arrives
- [ ] Groq failure does not crash the app
- [ ] `npm run build` exits 0
