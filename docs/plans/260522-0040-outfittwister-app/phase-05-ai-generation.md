# Phase 05: AI Generation

## Objective

Implement the AI image generation pipeline: build a prompt from the three selected items' `ai_description` values, call the HuggingFace Inference API (FLUX.1-schnell), and display the generated stylized fashion illustration on the Result page with a download button.

## Scope

- Files this phase creates/modifies:
  - `src/lib/hf.ts` — HuggingFace Inference API call
  - `src/lib/prompt.ts` — prompt builder utility
  - `src/pages/Result.tsx` — full result page implementation
  - `src/pages/Builder.tsx` — wire up Generate button to navigate to `/result` with state
- Must not touch: wardrobe module, Groq integration

## Preconditions

- Phase 4 complete: Builder selects outfit and can navigate to `/result`
- `VITE_HF_API_TOKEN` set in `.env.local`
- Selected outfit stored in Zustand with non-null `ai_description` for all items

## Tasks

1. **Create `src/lib/prompt.ts`** — builds generation prompt from descriptions:

   ```ts
   export function buildOutfitPrompt(topDesc: string, bottomDesc: string, bagDesc: string): string {
     return [
       `stylized fashion illustration of a person wearing ${topDesc},`,
       `${bottomDesc}, carrying ${bagDesc},`,
       'clean white background, full body view, modern digital art style,',
       'flat illustration, editorial fashion look',
     ].join(' ')
   }
   ```

2. **Create `src/lib/hf.ts`** — HuggingFace Inference API call:

   ```ts
   import { HfInference } from '@huggingface/inference'

   const hf = new HfInference(import.meta.env.VITE_HF_API_TOKEN)

   export async function generateOutfitImage(prompt: string): Promise<string> {
     const blob = await hf.textToImage({
       model: 'black-forest-labs/FLUX.1-schnell',
       inputs: prompt,
       parameters: { num_inference_steps: 4, width: 512, height: 768 },
     })

     return URL.createObjectURL(blob)
   }
   ```

3. **Update `src/pages/Builder.tsx`** — Generate button `onClick`:
   ```ts
   navigate('/result')
   // selectedOutfit is already in Zustand; Result page reads it from there
   ```

4. **Build `src/pages/Result.tsx`** — full implementation:
   - On mount: read `selectedOutfit` from Zustand
   - If any slot is empty or missing description → redirect to `/builder`
   - Build prompt using `buildOutfitPrompt`
   - Call `generateOutfitImage(prompt)` → show loading spinner during generation (~5–15s)
   - On success: display generated image (512×768) centered on page
   - Download button: `<a href={imageUrl} download="outfit.png">`
   - "Build another outfit" button → calls `clearOutfit()` + navigate to `/builder`
   - Error state: if HF API fails, show error message + retry button

   ```tsx
   export default function Result() {
     const { selectedOutfit, clearOutfit } = useAppStore()
     const navigate = useNavigate()
     const [imageUrl, setImageUrl] = useState<string | null>(null)
     const [error, setError] = useState<string | null>(null)
     const [loading, setLoading] = useState(true)

     useEffect(() => {
       const { top, bottom, bag } = selectedOutfit
       if (!top?.ai_description || !bottom?.ai_description || !bag?.ai_description) {
         navigate('/builder')
         return
       }
       const prompt = buildOutfitPrompt(top.ai_description, bottom.ai_description, bag.ai_description)
       generateOutfitImage(prompt)
         .then(setImageUrl)
         .catch(() => setError('Failed to generate image. Please try again.'))
         .finally(() => setLoading(false))
     }, [])

     // ... render loading / error / image states
   }
   ```

5. **HuggingFace rate limit handling**:
   - If HF returns 503 (model loading) or 429 (rate limit): catch error and show "Service busy, please try again in a moment" message
   - Retry button re-runs the generation call

## Acceptance Criteria

- Navigating to `/result` from Builder triggers image generation
- Loading spinner shown while generation runs (~5–15 seconds)
- Generated image displayed at 512×768 resolution
- Download button saves the image locally
- "Build another outfit" clears outfit and returns to Builder
- If HF fails, error message shown with retry button
- If `/result` accessed with empty outfit → redirected to `/builder`

## Verification

```bash
npm run dev    # complete full flow: upload 3 items → builder → result
```

Manual checks:
- Select outfit in builder → click Generate → confirm loading spinner appears
- Wait for image → confirm stylized fashion illustration rendered
- Click download → confirm image saved to disk
- Open DevTools network tab → confirm HuggingFace API call made with correct model

Evidence to record in `SUMMARY.md`:
- Generated image filename/path or screenshot description
- Prompt used for generation (log to console during testing)
- Confirm HF API call succeeded (200 response)

## Idempotence and Recovery

- Each Result page load triggers a new generation call; no caching (acceptable for MVP)
- If generation fails: retry button re-runs the same call
- No data written to DB in this phase

## Exit Criteria

- [ ] `/result` calls HF API and displays generated image
- [ ] Loading state shown during generation
- [ ] Download button works
- [ ] "Build another outfit" clears and navigates to builder
- [ ] Error + retry shown on HF failure
- [ ] Redirect to `/builder` if outfit incomplete
- [ ] `npm run build` exits 0
