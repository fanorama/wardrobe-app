import { useState } from 'react'
import type { WardrobeItem } from '../store/useAppStore'

interface WardrobeCardProps {
  item: WardrobeItem
  onDelete: (id: string) => void
}

export default function WardrobeCard({ item, onDelete }: WardrobeCardProps) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <article className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="aspect-square bg-slate-100">
        {imageFailed ? (
          <div className="flex h-full items-center justify-center px-4 text-center text-sm text-slate-500">
            Image unavailable
          </div>
        ) : (
          <img
            src={item.image_url}
            alt={item.name ?? `${item.category} wardrobe item`}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      <div className="space-y-3 p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {item.category}
          </p>
          {item.name ? (
            <h3 className="mt-1 text-sm font-semibold text-slate-950">
              {item.name}
            </h3>
          ) : null}
        </div>

        {item.ai_description === null ? (
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" />
            Analyzing...
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => onDelete(item.id)}
          className="w-full rounded-md border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Delete
        </button>
      </div>
    </article>
  )
}
