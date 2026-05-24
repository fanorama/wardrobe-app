import type { WardrobeItem } from '../store/useAppStore'
import WardrobeCard from './WardrobeCard'

interface CategoryGridProps {
  title: string
  items: WardrobeItem[]
  onDelete: (id: string) => void
}

export default function CategoryGrid({
  title,
  items,
  onDelete,
}: CategoryGridProps) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold text-slate-950">{title}</h2>
      {items.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <WardrobeCard key={item.id} item={item} onDelete={onDelete} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">
          No items yet
        </div>
      )}
    </section>
  )
}
