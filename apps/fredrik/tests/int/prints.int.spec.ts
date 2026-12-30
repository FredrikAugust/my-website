import { describe, expect, it } from 'vitest'
import {
  PRINT_BUY_HREF,
  PRINT_DROPS,
  PRINT_EDITION_SIZE,
  PRINTS_DRAFT_ENABLED,
} from '../../src/lib/prints/drafts'
import {
  dropStockLabel,
  getCurrentDrop,
  getPastDrops,
  getPrintPhoto,
  isPrintLowStock,
  isPrintSoldOut,
  printCameraLine,
  printMapLayout,
  printStockLabel,
} from '../../src/lib/prints/queries'

describe('prints draft data', () => {
  it('keeps the section behind the draft flag and uses published media URLs', () => {
    expect(PRINTS_DRAFT_ENABLED).toBe(true)
    expect(PRINT_BUY_HREF).toBe('#')
    expect(PRINT_DROPS.length).toBeGreaterThanOrEqual(2)

    for (const drop of PRINT_DROPS) {
      expect(drop.photos).toHaveLength(3)
      for (const photo of drop.photos) {
        expect(photo.backstory.startsWith('Placeholder:')).toBe(true)
        expect(photo.image.variants.jpeg[0]?.url).toMatch(
          /^https:\/\/media\.fredrikmalmo\.com\/album-media\//,
        )
        expect(photo.remaining).toBeGreaterThanOrEqual(0)
        expect(photo.remaining).toBeLessThanOrEqual(PRINT_EDITION_SIZE)
      }
    }
  })

  it('shows a current drop, a sold-out past drop, and a low-stock print', () => {
    const current = getCurrentDrop()
    const past = getPastDrops()
    expect(current?.slug).toBe('night-hong-kong-taipei')
    expect(past.some((drop) => dropStockLabel(drop) === 'Sold out')).toBe(true)

    const low = current?.photos.find((photo) => photo.slug === 'hong-kong-taxi')
    expect(low && isPrintLowStock(low)).toBe(true)
    expect(low && printStockLabel(low)).toBe('3/10 left')

    const sold = getPrintPhoto('milano', 'park-light')
    expect(sold && isPrintSoldOut(sold.photo)).toBe(true)
    expect(sold && printStockLabel(sold.photo)).toBe('Sold out')
    expect(current && printCameraLine(current.photos[0])).toBe('Cinestill 800T')

    const mapped = current?.photos.find((photo) => photo.map)
    expect(mapped?.map).toBeTruthy()
    const layout = mapped?.map && printMapLayout(mapped.map)
    expect(layout?.tiles.length).toBeGreaterThan(0)
    expect(layout?.tiles[0]?.url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/15\//)
  })
})
