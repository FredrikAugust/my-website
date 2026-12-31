import type { Photo, Print } from '@/payload-types'
import { toPublicPhoto } from '@/lib/albums/queries'
import type { PublicPhoto } from '@/lib/albums/shared'
import { isoDate } from '@/lib/format'
import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

export const DEFAULT_PRINT_SIZE = '20 × 30 cm'

export const PRINT_DELIVERY = 'Pickup in Paris or shipping, included in the price.'

export type PrintDrop = {
  slug: string
  title: string
  camera?: string
  lens?: string
  stock?: string
  date: string
  dateTime: string
  place: string
  backstory: string
  remaining: number
  editionSize: number
  price: number
  size: string
  paymentLinkUrl?: string
  image: PublicPhoto
}

function formatPrintDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

function paymentLink(value: string | null | undefined) {
  if (!value) return undefined
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') return undefined
    return url.toString()
  } catch {
    return undefined
  }
}

export function toPrintDrop(doc: Print): PrintDrop | null {
  const image = toPublicPhoto(doc.photo as Photo | number | null)
  if (!image || !doc.slug || !doc.title) return null
  return {
    slug: doc.slug,
    title: doc.title,
    camera: doc.camera || undefined,
    lens: doc.lens || undefined,
    stock: doc.filmStock || undefined,
    date: formatPrintDate(doc.date),
    dateTime: isoDate(doc.date),
    place: doc.location,
    backstory: doc.backstory || '',
    remaining: doc.remaining,
    editionSize: doc.editionSize,
    price: doc.price,
    size: doc.size?.trim() || DEFAULT_PRINT_SIZE,
    paymentLinkUrl: paymentLink(doc.paymentLinkUrl),
    image,
  }
}

export const getPrintDrops = cache(async (): Promise<PrintDrop[]> => {
  const payload = await getPayload({ config })
  const result = await payload.find({
    collection: 'prints',
    where: { published: { equals: true } },
    sort: 'sort',
    limit: 200,
    pagination: false,
    depth: 1,
  })
  return result.docs.flatMap((doc) => {
    const drop = toPrintDrop(doc)
    return drop ? [drop] : []
  })
})

export async function getCurrentDrops(): Promise<PrintDrop[]> {
  return (await getPrintDrops()).filter((drop) => !isPrintSoldOut(drop))
}

export async function getPrintDropPage(
  slug: string,
): Promise<{ drop: PrintDrop; index: number; drops: PrintDrop[] } | undefined> {
  const drops = await getPrintDrops()
  const index = drops.findIndex((drop) => drop.slug === slug)
  if (index < 0) return undefined
  return { drop: drops[index], index, drops }
}

export function isPrintSoldOut(drop: PrintDrop) {
  return drop.remaining <= 0
}

export function printStockLabel(drop: PrintDrop) {
  if (isPrintSoldOut(drop)) return 'Sold out'
  return `${drop.remaining}/${drop.editionSize} left`
}

export function printPhotoSizes(ratio: number) {
  const value = Number.isFinite(ratio) && ratio > 0 ? ratio.toFixed(4) : '1.5000'
  return `(min-width: 64rem) min(42rem, calc((100vh - 8rem) * ${value})), (min-width: 48rem) min(34rem, calc(42vh * ${value})), min(calc(100vw - 2rem), calc(42vh * ${value}))`
}

export function printCameraLine(drop: PrintDrop) {
  return [drop.camera, drop.lens, drop.stock].filter(Boolean).join(' · ')
}

export function printEditionLine(drop: PrintDrop) {
  return `${drop.size} · Signed and numbered · €${drop.price}`
}

export function printBuyHref(drop: PrintDrop) {
  if (isPrintSoldOut(drop)) return undefined
  return drop.paymentLinkUrl
}
