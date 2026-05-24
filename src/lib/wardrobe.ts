import imageCompression from 'browser-image-compression'
import type { WardrobeItem } from '../store/useAppStore'
import { supabase } from './supabase'

type WardrobeCategory = WardrobeItem['category']

export async function uploadWardrobeItem(
  userUUID: string,
  file: File,
  category: WardrobeCategory,
  name?: string,
) {
  const compressed = await imageCompression(file, {
    maxSizeMB: 1,
    maxWidthOrHeight: 1024,
    fileType: 'image/jpeg',
  })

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

  return data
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
