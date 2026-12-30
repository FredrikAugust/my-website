import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.SERVER_URL ?? 'http://localhost:3000'

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/', '/upload', '/login', '/prints'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}
