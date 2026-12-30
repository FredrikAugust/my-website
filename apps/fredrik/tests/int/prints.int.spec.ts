import { describe, expect, it } from 'vitest'
import {
  PRINT_BUY_HREF,
  PRINT_DROPS,
  PRINT_EDITION_SIZE,
  PRINTS_DRAFT_ENABLED,
} from '../../src/lib/prints/drafts'
import {
  getCurrentDrops,
  getPastDrops,
  getPrintDrop,
  isPrintLowStock,
  isPrintSoldOut,
  parsePrintIndexVariant,
  parsePrintPhotoVariant,
  printCameraLine,
  printEditionLabel,
  printMapLayout,
  printSoldCount,
  printStockLabel,
} from '../../src/lib/prints/queries'

describe('prints draft data', () => {
  it('keeps the section behind the draft flag and uses published media URLs', () => {
    expect(PRINTS_DRAFT_ENABLED).toBe(true)
    expect(PRINT_BUY_HREF).toBe('#')
    expect(PRINT_DROPS.length).toBeGreaterThanOrEqual(5)
    expect(PRINT_DROPS.length).toBeLessThanOrEqual(6)

    for (const drop of PRINT_DROPS) {
      expect(drop.backstory.startsWith('Placeholder:')).toBe(true)
      expect(drop.image.variants.jpeg[0]?.url).toMatch(
        /^https:\/\/media\.fredrikmalmo\.com\/album-media\//,
      )
      expect(drop.remaining).toBeGreaterThanOrEqual(0)
      expect(drop.remaining).toBeLessThanOrEqual(PRINT_EDITION_SIZE)
    }
  })

  it('keeps several current drops, a low-stock print, and sold-out prints', () => {
    const current = getCurrentDrops()
    const past = getPastDrops()
    expect(current.length).toBeGreaterThanOrEqual(2)
    expect(past.length).toBeGreaterThanOrEqual(1)
    expect(past.every((drop) => printStockLabel(drop) === 'Sold out')).toBe(true)

    const low = getPrintDrop('hong-kong-taxi')
    expect(low && isPrintLowStock(low)).toBe(true)
    expect(low && printStockLabel(low)).toBe('3 of 10 left')
    expect(low && printEditionLabel(low)).toBe('Edition of 10, 3 left')
    expect(low && printSoldCount(low)).toBe(7)

    const sold = getPrintDrop('park-light')
    expect(sold && isPrintSoldOut(sold)).toBe(true)
    expect(sold && printStockLabel(sold)).toBe('Sold out')
    expect(sold && printEditionLabel(sold)).toBe('Sold out, all 10 found a home.')
    expect(sold && printSoldCount(sold)).toBe(10)
    expect(printCameraLine(PRINT_DROPS[0])).toBe('Cinestill 800T')
    expect(low && printCameraLine(low)).toBe('Olympus mju · 35mm · Kodak Ultramax 400')

    const mapped = PRINT_DROPS.find((drop) => drop.map)
    expect(mapped?.map).toBeTruthy()
    const layout = mapped?.map && printMapLayout(mapped.map)
    expect(layout?.tiles.length).toBeGreaterThan(0)
    expect(layout?.tiles[0]?.url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/15\//)
  })

  it('defaults unknown draft variants to the contact sheet and split photo page', () => {
    expect(parsePrintIndexVariant(undefined)).toBe('a')
    expect(parsePrintIndexVariant('b')).toBe('b')
    expect(parsePrintIndexVariant('c')).toBe('c')
    expect(parsePrintIndexVariant('z')).toBe('a')
    expect(parsePrintPhotoVariant('b')).toBe('b')
    expect(parsePrintPhotoVariant('c')).toBe('a')
  })
})
