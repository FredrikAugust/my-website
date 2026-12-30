import { notFound } from 'next/navigation'
import {
  PRINT_DROPS,
  PRINT_EDITION_SIZE,
  PRINT_LOW_STOCK_AT,
  PRINTS_DRAFT_ENABLED,
  type PrintDrop,
  type PrintMap,
  type PrintPhoto,
} from './drafts'

export function requirePrintsDraft() {
  if (!PRINTS_DRAFT_ENABLED) notFound()
}

export function getPrintDrops(): PrintDrop[] {
  return PRINT_DROPS
}

export function getCurrentDrop(): PrintDrop | undefined {
  return PRINT_DROPS[0]
}

export function getPastDrops(): PrintDrop[] {
  return PRINT_DROPS.slice(1)
}

export function getPrintDrop(slug: string): PrintDrop | undefined {
  return PRINT_DROPS.find((drop) => drop.slug === slug)
}

export function getPrintPhoto(
  dropSlug: string,
  photoSlug: string,
): { drop: PrintDrop; photo: PrintPhoto; index: number } | undefined {
  const drop = getPrintDrop(dropSlug)
  if (!drop) return undefined
  const index = drop.photos.findIndex((photo) => photo.slug === photoSlug)
  if (index < 0) return undefined
  return { drop, photo: drop.photos[index], index }
}

export function isPrintSoldOut(photo: PrintPhoto) {
  return photo.remaining <= 0
}

export function isPrintLowStock(photo: PrintPhoto) {
  return photo.remaining > 0 && photo.remaining <= PRINT_LOW_STOCK_AT
}

export function printStockLabel(photo: PrintPhoto) {
  if (isPrintSoldOut(photo)) return 'Sold out'
  return `${photo.remaining}/${PRINT_EDITION_SIZE} left`
}

export function dropStockLabel(drop: PrintDrop) {
  if (drop.photos.every(isPrintSoldOut)) return 'Sold out'
  const left = drop.photos.reduce((sum, photo) => sum + photo.remaining, 0)
  return `${left} left`
}

export function printCameraLine(photo: PrintPhoto) {
  const camera = photo.camera === 'Film' ? undefined : photo.camera
  return [camera, photo.lens, photo.stock].filter(Boolean).join(' · ')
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
