import { PhotoPicture } from '@/components/site/Picture'
import { PrintMap } from '@/components/site/PrintMap'
import { albumSizes } from '@/lib/albums/shared'
import {
  PRINT_BUY_HREF,
  PRINT_DELIVERY,
  PRINT_EDITION_SIZE,
  PRINT_PRICE_EUR,
} from '@/lib/prints/drafts'
import {
  getPrintDrops,
  getPrintPhoto,
  isPrintSoldOut,
  printCameraLine,
  printStockLabel,
  requirePrintsDraft,
} from '@/lib/prints/queries'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export const revalidate = 86400
export const dynamicParams = false

type Props = { params: Promise<{ drop: string; photo: string }> }

export function generateStaticParams() {
  return getPrintDrops().flatMap((drop) =>
    drop.photos.map((photo) => ({ drop: drop.slug, photo: photo.slug })),
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolved = await params
  const page = getPrintPhoto(resolved.drop, resolved.photo)
  if (!page) return { robots: { index: false, follow: false } }
  return {
    title: page.photo.title,
    description: page.photo.backstory,
    robots: { index: false, follow: false },
  }
}

export default async function PrintPhotoPage({ params }: Props) {
  requirePrintsDraft()
  const resolved = await params
  const page = getPrintPhoto(resolved.drop, resolved.photo)
  if (!page) notFound()

  const { drop, photo, index } = page
  const ratio = photo.image.width / photo.image.height
  const soldOut = isPrintSoldOut(photo)
  const previous = drop.photos[index - 1]
  const next = drop.photos[index + 1]

  return (
    <article className="print-page">
      <p className="muted small prints-draft">
        <Link href="/prints">Prints</Link>
        {' · '}
        <Link href={`/prints/${drop.slug}`}>{drop.title}</Link>
        {' · '}
        Draft
      </p>
      <figure className="print-figure" style={{ ['--ratio' as string]: ratio.toFixed(4) }}>
        <PhotoPicture
          photo={photo.image}
          sizes={albumSizes(ratio)}
          priority
          alt={photo.image.alt || photo.title}
        />
      </figure>
      <header className="album-head print-copy">
        <h1>{photo.title}</h1>
        <p className="meta muted small">{printCameraLine(photo)}</p>
        <p className="meta muted small">
          <time className="num" dateTime={photo.dateTime}>
            {photo.date}
          </time>
          {', '}
          {photo.place}
        </p>
        <p className="lede">{photo.backstory}</p>
      </header>
      {photo.map && <PrintMap map={photo.map} place={photo.place} />}
      <div className="print-edition">
        <p className="muted small">
          A4 · Edition of {PRINT_EDITION_SIZE} · Signed and numbered · €{PRINT_PRICE_EUR}
        </p>
        <p className="num">{printStockLabel(photo)}</p>
        {!soldOut && (
          <p>
            <a href={PRINT_BUY_HREF}>Buy · €{PRINT_PRICE_EUR}</a>
          </p>
        )}
        <ul className="print-delivery muted small">
          {PRINT_DELIVERY.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="muted small">Checkout is not connected yet.</p>
      </div>
      {(previous || next) && (
        <p className="print-neighbours muted small">
          {previous ? (
            <Link href={`/prints/${drop.slug}/${previous.slug}`}>
              <span className="nav-arrow" aria-hidden="true">
                ←
              </span>{' '}
              {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/prints/${drop.slug}/${next.slug}`}>
              {next.title}{' '}
              <span className="nav-arrow" aria-hidden="true">
                →
              </span>
            </Link>
          ) : (
            <span />
          )}
        </p>
      )}
    </article>
  )
}
