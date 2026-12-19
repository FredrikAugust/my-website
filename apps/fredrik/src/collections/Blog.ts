import {
  BlocksFeature,
  CodeBlock,
  UploadFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import type { CollectionConfig } from 'payload'
import { deleteCommentsFor } from '../lib/comments/service'

export const Blog: CollectionConfig = {
  slug: 'blog',
  labels: { singular: 'Blog Post', plural: 'Blog Posts' },
  versions: { drafts: true, maxPerDoc: 25 },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'author', 'publishedAt', '_status'],
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.title && !data.slug) {
          data.slug = data.title
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
        }
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        await deleteCommentsFor(req.payload, 'post', Number(id))
      },
    ],
  },
  access: {
    read: ({ req: { user } }) => {
      if (user) return true

      return {
        _status: { equals: 'published' },
      }
    },
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      label: 'Title',
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      label: 'Slug',
      admin: {
        description: 'URL-friendly version of the title',
      },
    },
    {
      name: 'publishedAt',
      type: 'date',
      index: true,
      label: 'Published At',
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      name: 'excerpt',
      type: 'textarea',
      label: 'Excerpt',
      admin: {
        description: 'Short summary of the blog post',
      },
    },
    {
      name: 'featuredImage',
      type: 'upload',
      relationTo: 'blog-image',
      label: 'Featured Image',
      admin: {
        description: 'Main image for the blog post',
      },
    },
    {
      name: 'content',
      type: 'richText',
      label: 'Content',
      required: true,
      editor: lexicalEditor({
        features: ({ defaultFeatures }) => [
          ...defaultFeatures,
          BlocksFeature({
            blocks: [CodeBlock({ defaultLanguage: 'bash' })],
          }),
          UploadFeature({
            enabledCollections: ['blog-image'],
          }),
        ],
      }),
    },
    {
      name: 'tags',
      type: 'array',
      label: 'Tags',
      fields: [
        {
          name: 'tag',
          type: 'text',
        },
      ],
    },
  ],
}
