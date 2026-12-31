import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PRINT_SIZE,
  PRINT_DELIVERY,
  isPrintSoldOut,
  printBuyHref,
  printCameraLine,
  printEditionLine,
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
  price: 60,
  size: '20 × 30 cm',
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

  it('shows the print size and the print price, with pickup or included shipping', () => {
    expect(printEditionLine(sample)).toBe('20 × 30 cm · Signed and numbered · €60')
    expect(printEditionLine({ ...sample, size: DEFAULT_PRINT_SIZE, price: 60 })).toBe(
      '20 × 30 cm · Signed and numbered · €60',
    )
    expect(PRINT_DELIVERY).toBe('Pickup in Paris or shipping, included in the price.')

    const view = readFileSync(path.join(root, 'src/components/site/PrintPhotoView.tsx'), 'utf8')
    expect(view).toContain('printEditionLine(drop)')
    expect(view).toContain('PRINT_DELIVERY')
    expect(view).not.toContain('A4')
    expect(view).not.toContain('€50')
    expect(view).not.toContain('France €9')

    const thumbs = readFileSync(path.join(root, 'src/components/site/PrintThumbs.tsx'), 'utf8')
    expect(thumbs).toContain('GRID_SIZES')
    expect(thumbs).toContain('className="card"')

    const figure = readFileSync(path.join(root, 'src/components/site/PrintPhotoFigure.tsx'), 'utf8')
    expect(figure).toContain('PhotoLightbox')
    expect(figure).toContain('largestUrl(photo)')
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
