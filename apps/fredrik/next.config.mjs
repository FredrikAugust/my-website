import { withPayload } from '@payloadcms/next/withPayload'

const mediaHostname = process.env.S3_PUBLIC_URL
  ? new URL(process.env.S3_PUBLIC_URL).hostname
  : undefined

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    // Payload runs migrations while pages are collected. One worker avoids two
    // builds creating the same tables at once.
    cpus: 1,
  },
  async redirects() {
    return [
      { source: '/blog', destination: '/posts', permanent: false },
      { source: '/about', destination: '/', permanent: true },
    ]
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      ...(mediaHostname
        ? [{ protocol: /** @type {const} */ ('https'), hostname: mediaHostname }]
        : []),
      { protocol: 'http', hostname: 'localhost' },
      { protocol: 'https', hostname: 'fredrikmalmo.com' },
    ],
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
