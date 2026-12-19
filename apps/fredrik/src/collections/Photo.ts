import type { CollectionConfig } from 'payload'
import { revalidateAlbum } from '../lib/albums/revalidate'
import { deleteObject } from '../lib/albums/storage'
import { deleteCommentsFor } from '../lib/comments/service'
import { deleteLikesFor } from '../lib/likes/service'

function storedKeys(doc: { originalKey?: string | null; variants?: unknown }) {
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

async function removeStoredFiles(doc: { originalKey?: string | null; variants?: unknown }) {
  await Promise.all(storedKeys(doc).map((key) => deleteObject(key).catch(() => {})))
}

export const Photo: CollectionConfig = {
  slug: 'photos',
  labels: { singular: 'Photo', plural: 'Photos' },
  admin: {
    useAsTitle: 'originalFilename',
    defaultColumns: ['originalFilename', 'album', 'sort', 'published'],
  },
  access: {
    read: ({ req: { user } }) => {
      if (user) return true
      return { published: { equals: true } }
    },
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  hooks: {
    beforeDelete: [
      async ({ id, req }) => {
        // afterRead hides originalKey from anonymous reads, including the document
        // passed to afterDelete. Load the stored keys first so the original is removed.
        const stored = await req.payload.findByID({
          collection: 'photos',
          id,
          depth: 0,
          overrideAccess: true,
          context: { includeOriginal: true },
          req,
        })
        await removeStoredFiles(stored)
        await deleteCommentsFor(req.payload, 'photo', Number(id))
        await deleteLikesFor(req.payload, 'photo', Number(id))
      },
    ],
    afterRead: [
      ({ doc, req }) => {
        if (!req.user && !req.context?.includeOriginal) doc.originalKey = undefined
        return doc
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await removeStoredFiles(doc)
      },
      async ({ doc, req }) => {
        const album = doc.album
        const id = typeof album === 'object' && album ? album.id : album
        if (!id) return
        try {
          const parent = await req.payload.findByID({
            collection: 'albums',
            id,
            depth: 0,
            overrideAccess: true,
            req,
          })
          await revalidateAlbum(parent.slug)
        } catch {
          await revalidateAlbum()
        }
      },
    ],
  },
  fields: [
    { name: 'alt', type: 'text', required: true },
    { name: 'album', type: 'relationship', relationTo: 'albums', required: true, index: true },
    { name: 'sort', type: 'number', required: true, defaultValue: 0, index: true },
    { name: 'width', type: 'number', required: true },
    { name: 'height', type: 'number', required: true },
    { name: 'blurDataURL', type: 'textarea' },
    { name: 'dominantColor', type: 'text' },
    { name: 'takenAt', type: 'date' },
    { name: 'camera', type: 'text' },
    { name: 'lens', type: 'text' },
    { name: 'originalKey', type: 'text' },
    { name: 'originalFilename', type: 'text' },
    { name: 'variants', type: 'json' },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true },
  ],
}
