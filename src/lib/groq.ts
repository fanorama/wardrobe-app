import Groq from 'groq-sdk'
import type { WardrobeItem } from '../store/useAppStore'

let groq: Groq | null = null

const categoryLabels: Record<WardrobeItem['category'], string> = {
  top: 'shirt/top/jacket',
  bottom: 'pants/skirt/shorts',
  bag: 'bag/purse/backpack',
}

export async function describeOutfitItem(
  imageUrl: string,
  category: WardrobeItem['category'],
): Promise<string> {
  groq ??= new Groq({
    apiKey: import.meta.env.VITE_GROQ_API_KEY,
    dangerouslyAllowBrowser: true,
  })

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
            text: `Describe this ${categoryLabels[category]} for a fashion illustration prompt. Be concise (max 15 words). Include: color, pattern (if any), style/type. Example: "white oversized linen button-down shirt". Only output the description, no extra text.`,
          },
        ],
      },
    ],
    max_tokens: 60,
  })

  return response.choices[0]?.message.content?.trim() ?? `${category} item`
}
