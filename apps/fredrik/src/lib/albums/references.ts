import type { Payload } from 'payload'
import { deleteObject } from './storage'

export type StoredPhoto = {
  id?: number | string | null
  originalKey?: string | null
  variants?: unknown
}

export function storedKeys(doc: StoredPhoto) {
  const keys: string[] = []
  if (doc.originalKey) keys.push(doc.originalKey)
  if (!doc.variants || typeof doc.variants !== 'object') return keys
  for (const list of Object.values(doc.variants as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue
    for (const item of list) {
      if (item && typeof item === 'object' && typeof (item as { key?: unknown }).key === 'string') {
        keys.push((item as { key: string }).key)
      }
    }
  }
  return keys
}

async function photosReferencing(payload: Payload, keys: Set<string>, excludePhotoId?: number) {
  const referenced = new Set<string>()
  let page = 1
  while (true) {
    const result = await payload.find({
      collection: 'photos',
      page,
      limit: 200,
      depth: 0,
      overrideAccess: true,
      context: { includeOriginal: true },
    })
    for (const photo of result.docs) {
      if (excludePhotoId != null && Number(photo.id) === excludePhotoId) continue
      for (const key of storedKeys(photo)) {
        if (keys.has(key)) referenced.add(key)
      }
    }
    if (!result.hasNextPage) break
    page += 1
  }
  return referenced
}

export async function deleteUnreferencedKeys(
  payload: Payload,
  keys: string[],
  excludePhotoId?: number,
) {
  const unique = [...new Set(keys.filter(Boolean))]
  if (unique.length === 0) return { deleted: [] as string[], kept: [] as string[] }
  const referenced = await photosReferencing(payload, new Set(unique), excludePhotoId)
  const deleted: string[] = []
  const kept: string[] = []
  await Promise.all(
    unique.map(async (key) => {
      if (referenced.has(key)) {
        kept.push(key)
        return
      }
      await deleteObject(key).catch(() => {})
      deleted.push(key)
    }),
  )
  return { deleted, kept }
}
