import config from '@payload-config'
import type { MetadataRoute } from 'next'
import { getPayload } from 'payload'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.SERVER_URL ?? 'http://localhost:3000'
  const payload = await getPayload({ config })

  const posts = await payload.find({
    collection: 'blog',
    draft: false,
    where: { _status: { equals: 'published' } },
    sort: '-publishedAt',
    limit: 1000,
    pagination: false,
    select: { slug: true, updatedAt: true },
  })

  const blogEntries: MetadataRoute.Sitemap = posts.docs.map((post) => ({
    url: `${baseUrl}/blog/${post.slug}`,
    lastModified: post.updatedAt ? new Date(post.updatedAt) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const albums = await payload.find({
    collection: 'albums',
    where: { published: { equals: true } },
    sort: '-year',
    limit: 500,
    pagination: false,
    select: { slug: true, updatedAt: true },
  })
  const albumEntries: MetadataRoute.Sitemap = albums.docs.map((album) => ({
    url: `${baseUrl}/album/${album.slug}`,
    lastModified: album.updatedAt ? new Date(album.updatedAt) : new Date(),
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const prints = await payload.find({
    collection: 'prints',
    where: { published: { equals: true } },
    sort: 'sort',
    limit: 200,
    pagination: false,
    select: { slug: true, updatedAt: true },
  })
  const printEntries: MetadataRoute.Sitemap = prints.docs.flatMap((print) =>
    print.slug
      ? [
          {
            url: `${baseUrl}/prints/${print.slug}`,
            lastModified: print.updatedAt ? new Date(print.updatedAt) : new Date(),
            changeFrequency: 'weekly' as const,
            priority: 0.7,
          },
        ]
      : [],
  )

  return [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/posts`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/prints`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/contact`,
      changeFrequency: 'yearly',
      priority: 0.4,
    },
    {
      url: `${baseUrl}/guestbook`,
      changeFrequency: 'weekly',
      priority: 0.3,
    },
    ...albumEntries,
    ...printEntries,
    ...blogEntries,
  ]
}
