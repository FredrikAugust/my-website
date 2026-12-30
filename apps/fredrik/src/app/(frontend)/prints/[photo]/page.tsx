import { PhotoPicture } from '@/components/site/Picture'
import { PrintMap } from '@/components/site/PrintMap'
import {
  PRINT_BUY_HREF,
  PRINT_DELIVERY,
  PRINT_EDITION_SIZE,
  PRINT_PRICE_EUR,
} from '@/lib/prints/drafts'
import {
  getPrintDropPage,
  getPrintDrops,
  isPrintSoldOut,
  printCameraLine,
  printPhotoSizes,
  printStockLabel,
  requirePrintsDraft,
} from '@/lib/prints/queries'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

export const revalidate = 86400
export const dynamicParams = false

type Props = { params: Promise<{ photo: string }> }

export function generateStaticParams() {
  return getPrintDrops().map((drop) => ({ photo: drop.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const drop = getPrintDropPage((await params).photo)?.drop
  if (!drop) return { robots: { index: false, follow: false } }
  return {
    title: drop.title,
    description: drop.backstory,
    robots: { index: false, follow: false },
  }
}

export default async function PrintPhotoPage({ params }: Props) {
  requirePrintsDraft()
  const page = getPrintDropPage((await params).photo)
  if (!page) notFound()

  const { drop, index } = page
  const drops = getPrintDrops()
  const ratio = drop.image.width / drop.image.height
  const soldOut = isPrintSoldOut(drop)
  const previous = drops[index - 1]
  const next = drops[index + 1]

  return (
    <article className="print-page">
      <p className="muted small prints-draft">
        <Link href="/prints">Prints</Link>
        {' · '}
        Draft
      </p>
      <figure className="print-figure" style={{ ['--ratio' as string]: ratio.toFixed(4) }}>
        <PhotoPicture
          photo={drop.image}
          sizes={printPhotoSizes(ratio)}
          priority
          alt={drop.image.alt || drop.title}
        />
      </figure>
      <div className="print-side">
        <header className="album-head print-copy">
          <h1>{drop.title}</h1>
          <p className="meta muted small">{printCameraLine(drop)}</p>
          <p className="meta muted small">
            <time className="num" dateTime={drop.dateTime}>
              {drop.date}
            </time>
            {', '}
            {drop.place}
          </p>
          <p className="lede">{drop.backstory}</p>
        </header>
        {drop.map && <PrintMap map={drop.map} place={drop.place} />}
        <div className="print-edition">
          <p className="muted small">
            A4 · Edition of {PRINT_EDITION_SIZE} · Signed and numbered · €{PRINT_PRICE_EUR}
          </p>
          <p className="num">{printStockLabel(drop)}</p>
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
      </div>
      {(previous || next) && (
        <p className="print-neighbours muted small">
          {previous ? (
            <Link href={`/prints/${previous.slug}`}>
              <span className="nav-arrow" aria-hidden="true">
                ←
              </span>{' '}
              {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/prints/${next.slug}`}>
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
