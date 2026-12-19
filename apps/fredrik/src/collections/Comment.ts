import type { CollectionConfig } from 'payload'

export const Comment: CollectionConfig = {
  slug: 'comments',
  labels: { singular: 'Comment', plural: 'Comments' },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'target', 'message', 'createdAt'],
  },
  access: {
    read: () => true,
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      maxLength: 80,
    },
    {
      name: 'message',
      type: 'textarea',
      required: true,
      maxLength: 500,
    },
    {
      name: 'target',
      type: 'select',
      required: true,
      options: [
        { label: 'Album', value: 'album' },
        { label: 'Photo', value: 'photo' },
        { label: 'Post', value: 'post' },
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
      name: 'post',
      type: 'relationship',
      relationTo: 'blog',
      index: true,
    },
  ],
}
