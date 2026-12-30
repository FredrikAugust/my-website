import { notFound } from 'next/navigation'
import {
  PRINT_DROPS,
  PRINT_EDITION_SIZE,
  PRINT_LOW_STOCK_AT,
  PRINTS_DRAFT_ENABLED,
  type PrintDrop,
} from './drafts'

export function requirePrintsDraft() {
  if (!PRINTS_DRAFT_ENABLED) notFound()
}

export function getPrintDrops(): PrintDrop[] {
  return PRINT_DROPS
}

export function getCurrentDrops(): PrintDrop[] {
  return PRINT_DROPS.filter((drop) => !isPrintSoldOut(drop))
}

export function getPastDrops(): PrintDrop[] {
  return PRINT_DROPS.filter(isPrintSoldOut)
}

export function getPrintDrop(slug: string): PrintDrop | undefined {
  return PRINT_DROPS.find((drop) => drop.slug === slug)
}

export function getPrintDropPage(slug: string): { drop: PrintDrop; index: number } | undefined {
  const index = PRINT_DROPS.findIndex((drop) => drop.slug === slug)
  if (index < 0) return undefined
  return { drop: PRINT_DROPS[index], index }
}

export function isPrintSoldOut(drop: PrintDrop) {
  return drop.remaining <= 0
}

export function isPrintLowStock(drop: PrintDrop) {
  return drop.remaining > 0 && drop.remaining <= PRINT_LOW_STOCK_AT
}

export function printStockLabel(drop: PrintDrop) {
  if (isPrintSoldOut(drop)) return 'Sold out'
  return `${drop.remaining}/${PRINT_EDITION_SIZE} left`
}

export function printPhotoSizes(ratio: number) {
  const value = Number.isFinite(ratio) && ratio > 0 ? ratio.toFixed(4) : '1.5000'
  return `(min-width: 64rem) min(42rem, calc((100vh - 8rem) * ${value})), (min-width: 48rem) min(34rem, calc(42vh * ${value})), min(calc(100vw - 2rem), calc(42vh * ${value}))`
}

export function printCameraLine(drop: PrintDrop) {
  const camera = drop.camera === 'Film' ? undefined : drop.camera
  return [camera, drop.lens, drop.stock].filter(Boolean).join(' · ')
}
