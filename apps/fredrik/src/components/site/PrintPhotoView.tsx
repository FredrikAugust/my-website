'use client'

import { PhotoPicture } from '@/components/site/Picture'
import { PrintMap } from '@/components/site/PrintMap'
import { PrintsVariantSwitch } from '@/components/site/PrintsVariantSwitch'
import {
  PRINT_BUY_HREF,
  PRINT_DELIVERY,
  PRINT_EDITION_SIZE,
  PRINT_PRICE_EUR,
  type PrintDrop,
} from '@/lib/prints/drafts'
import {
  isPrintSoldOut,
  parsePrintPhotoVariant,
  printCameraLine,
  printEditionLabel,
  printPhotoSizes,
  printSoldCount,
} from '@/lib/prints/queries'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

export function PrintPhotoView({
  drop,
  previous,
  next,
}: {
  drop: PrintDrop
  previous?: PrintDrop
  next?: PrintDrop
}) {
  const variant = parsePrintPhotoVariant(useSearchParams().get('v'))
  return <PrintPhotoLayout drop={drop} previous={previous} next={next} variant={variant} />
}

export function PrintPhotoFallback({
  drop,
  previous,
  next,
}: {
  drop: PrintDrop
  previous?: PrintDrop
  next?: PrintDrop
}) {
  return <PrintPhotoLayout drop={drop} previous={previous} next={next} variant="a" />
}

function PrintPhotoLayout({
  drop,
  previous,
  next,
  variant,
}: {
  drop: PrintDrop
  previous?: PrintDrop
  next?: PrintDrop
  variant: 'a' | 'b'
}) {
  const ratio = drop.image.width / drop.image.height
  const soldOut = isPrintSoldOut(drop)

  return (
    <article className={variant === 'b' ? 'print-page print-page-b' : 'print-page'}>
      <PrintsVariantSwitch path={`/prints/${drop.slug}`} variant={variant} options={['a', 'b']} />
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
          <p className="muted small">A4 · Signed and numbered · €{PRINT_PRICE_EUR}</p>
          <p>{printEditionLabel(drop)}</p>
          <ol
            className="print-dots"
            aria-label={`${printSoldCount(drop)} of ${PRINT_EDITION_SIZE} sold`}
          >
            {Array.from({ length: PRINT_EDITION_SIZE }, (_, index) => (
              <li className={index < printSoldCount(drop) ? 'is-sold' : undefined} key={index} />
            ))}
          </ol>
          <p className="muted small">
            Only 10 signed, numbered prints of this photo. Once they're gone, it won't be printed
            again.
          </p>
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
            <Link href={`/prints/${previous.slug}?v=${variant}`}>
              <span className="nav-arrow" aria-hidden="true">
                ←
              </span>{' '}
              {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/prints/${next.slug}?v=${variant}`}>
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
