import imageCompression from 'browser-image-compression'
import type { WardrobeItem } from '../store/useAppStore'
import { supabase } from './supabase'

type WardrobeCategory = WardrobeItem['category']
type UploadedWardrobeItem = WardrobeItem & {
  analysisImageUrl: string
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.addEventListener('load', () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result)
        return
      }

      reject(new Error('Could not read image for analysis.'))
    })

    reader.addEventListener('error', () => {
      reject(reader.error ?? new Error('Could not read image for analysis.'))
    })

    reader.readAsDataURL(file)
  })
}

export async function uploadWardrobeItem(
  userUUID: string,
  file: File,
  category: WardrobeCategory,
  name?: string,
): Promise<UploadedWardrobeItem> {
  const compressed = await imageCompression(file, {
    maxSizeMB: 1,
    maxWidthOrHeight: 1024,
    fileType: 'image/jpeg',
  })
  const analysisImageUrl = await readAsDataUrl(compressed)

  const path = `${userUUID}/${crypto.randomUUID()}.jpg`
  const { error: storageError } = await supabase.storage
    .from('wardrobe')
    .upload(path, compressed, { contentType: 'image/jpeg' })

  if (storageError) {
    throw storageError
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from('wardrobe').getPublicUrl(path)

  const { data, error: dbError } = await supabase
    .from('wardrobe_items')
    .insert({
      user_uuid: userUUID,
      category,
      name: name?.trim() || null,
      image_url: publicUrl,
    })
    .select()
    .single<WardrobeItem>()

  if (dbError) {
    throw dbError
  }

  return {
    ...data,
    analysisImageUrl,
  }
}

export async function fetchWardrobeItems(userUUID: string) {
  const { data, error } = await supabase
    .from('wardrobe_items')
    .select('*')
    .eq('user_uuid', userUUID)
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  return data as WardrobeItem[]
}

export async function deleteWardrobeItem(itemId: string, imageUrl: string) {
  const path = imageUrl.split('/wardrobe/')[1]

  if (!path) {
    throw new Error('Could not resolve wardrobe storage path.')
  }

  const { error: storageError } = await supabase.storage
    .from('wardrobe')
    .remove([path])

  if (storageError) {
    throw storageError
  }

  const { error } = await supabase
    .from('wardrobe_items')
    .delete()
    .eq('id', itemId)

  if (error) {
    throw error
  }
}

export async function updateAiDescription(
  itemId: string,
  description: string,
) {
  const { error } = await supabase
    .from('wardrobe_items')
    .update({ ai_description: description })
    .eq('id', itemId)

  if (error) {
    throw error
  }
}
