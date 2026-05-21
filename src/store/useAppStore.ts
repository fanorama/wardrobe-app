import { create } from 'zustand'

export interface WardrobeItem {
  id: string
  category: 'top' | 'bottom' | 'bag'
  name: string | null
  image_url: string
  ai_description: string | null
}

interface SelectedOutfit {
  top: WardrobeItem | null
  bottom: WardrobeItem | null
  bag: WardrobeItem | null
}

interface AppStore {
  userUUID: string
  selectedOutfit: SelectedOutfit
  setOutfitItem: (
    category: keyof SelectedOutfit,
    item: WardrobeItem | null,
  ) => void
  clearOutfit: () => void
}

function getOrCreateUUID(): string {
  const key = 'outfittwister_uuid'
  let uuid = localStorage.getItem(key)

  if (!uuid) {
    uuid = crypto.randomUUID()
    localStorage.setItem(key, uuid)
  }

  return uuid
}

export const useAppStore = create<AppStore>((set) => ({
  userUUID: getOrCreateUUID(),
  selectedOutfit: { top: null, bottom: null, bag: null },
  setOutfitItem: (category, item) =>
    set((state) => ({
      selectedOutfit: { ...state.selectedOutfit, [category]: item },
    })),
  clearOutfit: () =>
    set({ selectedOutfit: { top: null, bottom: null, bag: null } }),
}))
