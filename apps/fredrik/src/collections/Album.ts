import type { CollectionConfig } from 'payload'
import { revalidateAlbum } from '../lib/albums/revalidate'
import { deleteCommentsFor } from '../lib/comments/service'
import { deleteLikesFor } from '../lib/likes/service'

export const Album: CollectionConfig = {
  slug: 'albums',
  labels: { singular: 'Album', plural: 'Albums' },
  defaultSort: ['-year', 'sort', '-createdAt'],
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'year', 'sort', 'place', 'published'],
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
    afterChange: [
      async ({ doc }) => {
        if (doc.published && doc.slug) await revalidateAlbum(doc.slug)
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        // Photos reference the album with a required field, so they have to go first.
        const photos = await req.payload.find({
          collection: 'photos',
          where: { album: { equals: id } },
          limit: 1000,
          pagination: false,
          overrideAccess: true,
          req,
        })
        for (const photo of photos.docs) {
          await req.payload.delete({
            collection: 'photos',
            id: photo.id,
            overrideAccess: true,
            req,
          })
        }
        await deleteCommentsFor(req.payload, 'album', Number(id))
        await deleteLikesFor(req.payload, 'album', Number(id))
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await revalidateAlbum(typeof doc.slug === 'string' ? doc.slug : undefined)
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'description',
      type: 'textarea',
      admin: { description: 'Travelogue shown at the top of the album.' },
    },
    { name: 'place', type: 'text' },
    { name: 'year', type: 'number', required: true, index: true },
    {
      name: 'sort',
      type: 'number',
      required: true,
      defaultValue: 0,
      index: true,
      admin: {
        description:
          'Order within the same year. Lower numbers appear first. Albums that share a number fall back to newest first.',
      },
    },
    {
      name: 'yearLocked',
      type: 'checkbox',
      defaultValue: false,
      admin: { description: 'Keep the typed year instead of the photo date.' },
    },
    { name: 'published', type: 'checkbox', defaultValue: false, index: true },
    { name: 'cover', type: 'relationship', relationTo: 'photos' },
  ],
}
