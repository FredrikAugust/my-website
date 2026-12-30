import { notFound } from 'next/navigation'
import {
  PRINT_DROPS,
  PRINT_EDITION_SIZE,
  PRINT_LOW_STOCK_AT,
  PRINTS_DRAFT_ENABLED,
  type PrintDrop,
  type PrintMap,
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

export const PRINT_THUMB_SIZES = '10rem'
export const PRINT_INDEX_SIZES =
  '(min-width: 75rem) 10rem, (min-width: 48rem) 9rem, calc((100vw - 2rem) / 2)'

export function printCameraLine(drop: PrintDrop) {
  const camera = drop.camera === 'Film' ? undefined : drop.camera
  return [camera, drop.lens, drop.stock].filter(Boolean).join(' · ')
}

const MAP_ZOOM = 15
const MAP_TILE = 256
const MAP_WIDTH = 288
const MAP_HEIGHT = 180

export type PrintMapTile = {
  url: string
  left: number
  top: number
}

export type PrintMapLayout = {
  width: number
  height: number
  pinLeft: number
  pinTop: number
  tiles: PrintMapTile[]
  href: string
}

function project(lat: number, lng: number, zoom: number) {
  const scale = 2 ** zoom
  const x = ((lng + 180) / 360) * scale
  const latRad = (lat * Math.PI) / 180
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * scale
  return { x, y }
}

export function printMapLayout(map: PrintMap): PrintMapLayout {
  const { x, y } = project(map.lat, map.lng, MAP_ZOOM)
  const originX = x * MAP_TILE - MAP_WIDTH / 2
  const originY = y * MAP_TILE - MAP_HEIGHT / 2
  const minX = Math.floor(originX / MAP_TILE)
  const maxX = Math.floor((originX + MAP_WIDTH - 1) / MAP_TILE)
  const minY = Math.floor(originY / MAP_TILE)
  const maxY = Math.floor((originY + MAP_HEIGHT - 1) / MAP_TILE)
  const tiles: PrintMapTile[] = []

  for (let tileY = minY; tileY <= maxY; tileY += 1) {
    for (let tileX = minX; tileX <= maxX; tileX += 1) {
      tiles.push({
        url: `https://tile.openstreetmap.org/${MAP_ZOOM}/${tileX}/${tileY}.png`,
        left: tileX * MAP_TILE - originX,
        top: tileY * MAP_TILE - originY,
      })
    }
  }

  return {
    width: MAP_WIDTH,
    height: MAP_HEIGHT,
    pinLeft: MAP_WIDTH / 2,
    pinTop: MAP_HEIGHT / 2,
    tiles,
    href: `https://www.openstreetmap.org/?mlat=${map.lat}&mlon=${map.lng}#map=${MAP_ZOOM}/${map.lat}/${map.lng}`,
  }
}
