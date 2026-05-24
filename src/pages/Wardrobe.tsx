import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import CategoryGrid from '../components/CategoryGrid'
import { deleteWardrobeItem, fetchWardrobeItems } from '../lib/wardrobe'
import { useAppStore, type WardrobeItem } from '../store/useAppStore'

export default function Wardrobe() {
  const userUUID = useAppStore((state) => state.userUUID)
  const [items, setItems] = useState<WardrobeItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    async function loadItems() {
      try {
        setIsLoading(true)
        setError(null)
        const nextItems = await fetchWardrobeItems(userUUID)

        if (isMounted) {
          setItems(nextItems)
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Could not load wardrobe.')
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadItems()

    return () => {
      isMounted = false
    }
  }, [userUUID])

  useEffect(() => {
    const hasPendingDescription = items.some(
      (item) => item.ai_description === null,
    )

    if (!hasPendingDescription) {
      return
    }

    let isMounted = true
    const interval = window.setInterval(() => {
      fetchWardrobeItems(userUUID)
        .then((nextItems) => {
          if (isMounted) {
            setItems(nextItems)
          }
        })
        .catch((err: unknown) => {
          if (isMounted) {
            setError(
              err instanceof Error ? err.message : 'Could not refresh wardrobe.',
            )
          }
        })
    }, 5000)

    return () => {
      isMounted = false
      window.clearInterval(interval)
    }
  }, [items, userUUID])

  const itemsByCategory = useMemo(
    () => ({
      top: items.filter((item) => item.category === 'top'),
      bottom: items.filter((item) => item.category === 'bottom'),
      bag: items.filter((item) => item.category === 'bag'),
    }),
    [items],
  )

  async function handleDelete(id: string) {
    const item = items.find((candidate) => candidate.id === id)

    if (!item) {
      return
    }

    try {
      setError(null)
      await deleteWardrobeItem(item.id, item.image_url)
      setItems((currentItems) =>
        currentItems.filter((currentItem) => currentItem.id !== item.id),
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete item.')
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-6xl space-y-8 px-6 py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link to="/" className="text-sm font-medium text-slate-500">
            Home
          </Link>
          <h1 className="mt-2 text-3xl font-bold text-slate-950">Wardrobe</h1>
        </div>
        <Link
          to="/upload"
          className="inline-flex w-fit rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Add item
        </Link>
      </header>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <div className="rounded-lg border border-slate-200 px-4 py-10 text-center text-sm text-slate-500">
          Loading wardrobe...
        </div>
      ) : (
        <div className="space-y-10">
          <CategoryGrid
            title="Tops"
            items={itemsByCategory.top}
            onDelete={handleDelete}
          />
          <CategoryGrid
            title="Bottoms"
            items={itemsByCategory.bottom}
            onDelete={handleDelete}
          />
          <CategoryGrid
            title="Bags"
            items={itemsByCategory.bag}
            onDelete={handleDelete}
          />
        </div>
      )}
    </main>
  )
}
