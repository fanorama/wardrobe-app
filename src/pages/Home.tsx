import { Link } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'

export default function Home() {
  useAppStore((state) => state.userUUID)

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center gap-8 px-6 py-12">
      <div>
        <h1 className="text-4xl font-bold text-slate-950">OutfitTwister</h1>
        <p className="mt-3 max-w-xl text-slate-600">
          Upload wardrobe photos, pick a top, bottom, and bag, then generate a
          stylized outfit illustration.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/wardrobe"
          className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Open wardrobe
        </Link>
        <Link
          to="/builder"
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
        >
          Build outfit
        </Link>
      </div>
    </main>
  )
}
