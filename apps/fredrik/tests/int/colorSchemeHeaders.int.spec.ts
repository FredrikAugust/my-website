import { describe, expect, it } from 'vitest'
import { scopeColorSchemeHintToAdmin } from '../../src/lib/colorSchemeHeaders.mjs'

type HeaderRule = { source: string; headers?: { key: string; value: string }[] }

describe('color scheme client hints', () => {
  it('limits the critical color-scheme hint to the admin', async () => {
    const config = scopeColorSchemeHintToAdmin({
      async headers() {
        return [
          {
            source: '/:path*',
            headers: [
              { key: 'Accept-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
              { key: 'Vary', value: 'Sec-CH-Prefers-Color-Scheme' },
              { key: 'Critical-CH', value: 'Sec-CH-Prefers-Color-Scheme' },
              { key: 'X-Powered-By', value: 'Next.js, Payload' },
            ],
          },
          { source: '/feed.xml', headers: [{ key: 'Cache-Control', value: 'public' }] },
        ]
      },
    })

    const rules = (await config.headers()) as HeaderRule[]
    const publicRule = rules.find((rule) => rule.source === '/:path*')
    expect(publicRule?.headers?.map((header) => header.key)).toEqual(['X-Powered-By'])

    const admin = rules.filter(
      (rule) => rule.source === '/admin' || rule.source === '/admin/:path*',
    )
    expect(admin.map((rule) => rule.source)).toEqual(['/admin', '/admin/:path*'])
    for (const rule of admin) {
      expect(rule.headers?.map((header) => header.key).sort()).toEqual([
        'Accept-CH',
        'Critical-CH',
        'Vary',
      ])
    }

    expect(rules.some((rule) => rule.source === '/feed.xml')).toBe(true)
  })
})
