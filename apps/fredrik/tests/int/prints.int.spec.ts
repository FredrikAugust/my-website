import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  isPrintSoldOut,
  printBuyHref,
  printCameraLine,
  printStockLabel,
  type PrintDrop,
} from '../../src/lib/prints/queries'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

const sample: PrintDrop = {
  slug: 'red-taxi',
  title: 'Red taxi',
  camera: 'Olympus mju',
  lens: '35mm',
  stock: 'Kodak Ultramax 400',
  date: '14 December 2026',
  dateTime: '2026-12-14',
  place: 'Hong Kong',
  backstory: 'One night in Hong Kong.',
  remaining: 3,
  editionSize: 10,
  price: 50,
  paymentLinkUrl: 'https://buy.stripe.com/example',
  image: {
    id: 1,
    alt: 'Red taxi',
    width: 3,
    height: 2,
    variants: {
      avif: [],
      webp: [],
      jpeg: [{ url: 'https://example.com/taxi.jpg', width: 3, height: 2 }],
    },
  },
}

describe('prints', () => {
  it('labels availability and hides Buy when the print is sold out or has no payment link', () => {
    expect(printStockLabel(sample)).toBe('3/10 left')
    expect(printCameraLine(sample)).toBe('Olympus mju · 35mm · Kodak Ultramax 400')
    expect(printBuyHref(sample)).toBe('https://buy.stripe.com/example')

    const sold = { ...sample, remaining: 0 }
    expect(isPrintSoldOut(sold)).toBe(true)
    expect(printStockLabel(sold)).toBe('Sold out')
    expect(printBuyHref(sold)).toBeUndefined()

    expect(printBuyHref({ ...sample, paymentLinkUrl: undefined })).toBeUndefined()
  })

  it('does not keep the draft mock data or seed prints', () => {
    expect(existsSync(path.join(root, 'src/lib/prints/drafts.ts'))).toBe(false)
    const seed = readFileSync(path.join(root, 'src/seed.ts'), 'utf8')
    expect(seed).not.toContain("collection: 'prints'")

    const migrations = readdirSync(path.join(root, 'src/migrations')).filter((name) =>
      name.endsWith('.ts'),
    )
    for (const name of migrations) {
      const source = readFileSync(path.join(root, 'src/migrations', name), 'utf8')
      expect(source.toLowerCase()).not.toContain('insert into `prints`')
    }
  })
})
