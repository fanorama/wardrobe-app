import { type ChangeEvent, type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { describeOutfitItem } from '../lib/groq'
import { updateAiDescription, uploadWardrobeItem } from '../lib/wardrobe'
import { useAppStore, type WardrobeItem } from '../store/useAppStore'

export default function Upload() {
  const navigate = useNavigate()
  const userUUID = useAppStore((state) => state.userUUID)
  const [file, setFile] = useState<File | null>(null)
  const [category, setCategory] = useState<WardrobeItem['category']>('top')
  const [name, setName] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const previewUrlRef = useRef<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current)
      }
    }
  }, [])

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current)
      previewUrlRef.current = null
    }

    const nextFile = event.target.files?.[0] ?? null
    setFile(nextFile)

    if (!nextFile) {
      setPreviewUrl(null)
      return
    }

    const nextPreviewUrl = URL.createObjectURL(nextFile)
    previewUrlRef.current = nextPreviewUrl
    setPreviewUrl(nextPreviewUrl)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!file) {
      setError('Choose a photo to upload.')
      return
    }

    try {
      setIsUploading(true)
      setError(null)
      const item = await uploadWardrobeItem(userUUID, file, category, name)
      navigate('/wardrobe')

      describeOutfitItem(item.analysisImageUrl, item.category)
        .then((description) => updateAiDescription(item.id, description))
        .catch(console.error)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-6 py-10">
      <header>
        <Link to="/wardrobe" className="text-sm font-medium text-slate-500">
          Wardrobe
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Add item</h1>
      </header>

      <form onSubmit={handleSubmit} className="mt-8 space-y-6">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Photo</span>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900 file:mr-4 file:rounded-md file:border-0 file:bg-slate-950 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white"
          />
        </label>

        {previewUrl ? (
          <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
            <img
              src={previewUrl}
              alt="Selected wardrobe item preview"
              className="aspect-square w-full object-cover"
            />
          </div>
        ) : null}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">Category</span>
          <select
            value={category}
            onChange={(event) =>
              setCategory(event.target.value as WardrobeItem['category'])
            }
            className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
          >
            <option value="top">Top</option>
            <option value="bottom">Bottom</option>
            <option value="bag">Bag</option>
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            Name optional
          </span>
          <input
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="block w-full rounded-md border border-slate-300 px-3 py-2 text-sm text-slate-900"
            placeholder="Blue linen shirt"
          />
        </label>

        {error ? (
          <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <button
          type="submit"
          disabled={isUploading}
          className="rounded-md bg-slate-950 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isUploading ? 'Uploading...' : 'Upload item'}
        </button>
      </form>
    </main>
  )
}
