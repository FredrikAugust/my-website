import type { CollectionConfig, NumberFieldSingleValidation } from 'payload'
import { revalidatePrints } from '../lib/prints/revalidate'

function slugifyTitle(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function paymentLink(value: unknown) {
  if (value == null || value === '') return true
  if (typeof value !== 'string') return 'Enter a Payment Link URL.'
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return 'Use an https Payment Link URL.'
    return true
  } catch {
    return 'Enter a Payment Link URL.'
  }
}

export const Print: CollectionConfig = {
  slug: 'prints',
  labels: { singular: 'Print', plural: 'Prints' },
  defaultSort: ['sort', '-createdAt'],
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'remaining', 'editionSize', 'price', 'published', 'sort'],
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
    beforeValidate: [
      ({ data }) => {
        if (data?.title && !data.slug) data.slug = slugifyTitle(data.title)
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc }) => {
        const slug = typeof doc.slug === 'string' ? doc.slug : undefined
        const previousSlug = typeof previousDoc?.slug === 'string' ? previousDoc.slug : undefined
        await revalidatePrints(slug, previousSlug)
      },
    ],
    afterDelete: [
      async ({ doc }) => {
        await revalidatePrints(typeof doc.slug === 'string' ? doc.slug : undefined)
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
      admin: { description: 'Used in the print URL. Leave blank to make one from the title.' },
    },
    {
      name: 'photo',
      type: 'relationship',
      relationTo: 'photos',
      required: true,
      admin: { description: 'A photo already in the library.' },
    },
    { name: 'camera', type: 'text' },
    { name: 'lens', type: 'text' },
    {
      name: 'filmStock',
      type: 'text',
      label: 'Film stock',
      admin: { description: 'Film name, or Digital.' },
    },
    {
      name: 'date',
      type: 'date',
      required: true,
      admin: { date: { pickerAppearance: 'dayOnly' } },
    },
    { name: 'location', type: 'text', required: true },
    {
      name: 'backstory',
      type: 'textarea',
      admin: { description: 'Shown under the title on the print page.' },
    },
    {
      name: 'editionSize',
      type: 'number',
      required: true,
      defaultValue: 10,
      min: 1,
    },
    {
      name: 'remaining',
      type: 'number',
      required: true,
      defaultValue: 10,
      min: 0,
      validate: ((value, { siblingData }) => {
        const editionSize =
          siblingData && typeof siblingData === 'object' && 'editionSize' in siblingData
            ? siblingData.editionSize
            : undefined
        if (typeof value === 'number' && typeof editionSize === 'number' && value > editionSize) {
          return 'Remaining cannot be higher than the edition size.'
        }
        return true
      }) satisfies NumberFieldSingleValidation,
      admin: { description: 'Sold out when this is 0. Availability reads as 3/10 left.' },
    },
    {
      name: 'price',
      type: 'number',
      required: true,
      defaultValue: 50,
      min: 0,
      admin: { description: 'Price in euros.' },
    },
    {
      name: 'size',
      type: 'text',
      defaultValue: '20 × 30 cm',
      admin: { description: 'Shown on the print page, e.g. 20 × 30 cm.' },
    },
    {
      name: 'paymentLinkUrl',
      type: 'text',
      label: 'Payment Link URL',
      validate: paymentLink,
      admin: {
        description: 'Stripe Payment Link. Leave empty to hide the Buy button.',
      },
    },
    {
      name: 'sort',
      type: 'number',
      required: true,
      defaultValue: 0,
      index: true,
      admin: { description: 'Lower numbers appear first.' },
    },
    {
      name: 'published',
      type: 'checkbox',
      defaultValue: false,
      index: true,
      admin: {
        description: 'Published prints are visible on the site. Unpublished prints stay drafts.',
      },
    },
  ],
}
