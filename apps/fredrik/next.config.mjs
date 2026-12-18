import { withPayload } from '@payloadcms/next/withPayload'
import { scopeColorSchemeHintToAdmin } from './src/lib/colorSchemeHeaders.mjs'

function remotePatterns() {
  /** @type {{ protocol: 'http' | 'https', hostname: string }[]} */
  const patterns = [
    { protocol: 'https', hostname: 'media.fredrikmalmo.com' },
    { protocol: 'https', hostname: 'fredrikmalmo.com' },
    { protocol: 'http', hostname: 'localhost' },
  ]
  if (process.env.S3_PUBLIC_URL) {
    try {
      const url = new URL(process.env.S3_PUBLIC_URL)
      const protocol = url.protocol === 'http:' ? 'http' : 'https'
      if (
        !patterns.some(
          (pattern) => pattern.protocol === protocol && pattern.hostname === url.hostname,
        )
      ) {
        patterns.push({ protocol, hostname: url.hostname })
      }
    } catch {
      // An unset or malformed public URL only affects local image optimization.
    }
  }
  return patterns
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    // Payload runs migrations while pages are collected. One worker avoids two
    // builds creating the same tables at once.
    cpus: 1,
    // The stylesheet is a few kilobytes. Inlining it removes a render-blocking
    // request on the first visit. Navigations still use the cached file.
    inlineCss: true,
  },
  async redirects() {
    return [
      { source: '/blog', destination: '/posts', permanent: false },
      { source: '/about', destination: '/', permanent: true },
    ]
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    // High quality at the size the column actually displays. 75 is the Next default
    // and is visibly softer on photographs.
    qualities: [90],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: remotePatterns(),
  },
}

export default scopeColorSchemeHintToAdmin(
  withPayload(nextConfig, { devBundleServerPackages: false }),
)
