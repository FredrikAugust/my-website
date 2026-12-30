import type { CollectionConfig } from 'payload'
import { revalidateAlbum } from '../lib/albums/revalidate'
import { deleteUnreferencedKeys, storedKeys } from '../lib/albums/references'
import { deleteCommentsFor } from '../lib/comments/service'
import { deleteLikesFor } from '../lib/likes/service'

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
        await deleteUnreferencedKeys(req.payload, storedKeys(stored), Number(id))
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
      async ({ doc, req }) => {
        await deleteUnreferencedKeys(req.payload, storedKeys(doc))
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
