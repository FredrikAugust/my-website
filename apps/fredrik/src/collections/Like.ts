import type { CollectionConfig } from 'payload'

export const Like: CollectionConfig = {
  slug: 'likes',
  labels: { singular: 'Like', plural: 'Likes' },
  admin: {
    defaultColumns: ['target', 'album', 'photo', 'createdAt'],
  },
  access: {
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'target',
      type: 'select',
      required: true,
      options: [
        { label: 'Album', value: 'album' },
        { label: 'Photo', value: 'photo' },
      ],
      index: true,
    },
    {
      name: 'album',
      type: 'relationship',
      relationTo: 'albums',
      index: true,
    },
    {
      name: 'photo',
      type: 'relationship',
      relationTo: 'photos',
      index: true,
    },
    {
      name: 'visitorId',
      type: 'text',
      required: true,
      index: true,
    },
    {
      name: 'ipHash',
      type: 'text',
      required: true,
      index: true,
    },
  ],
}
