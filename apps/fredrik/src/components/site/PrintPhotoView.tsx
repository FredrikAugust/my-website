import { PhotoPicture } from '@/components/site/Picture'
import {
  PRINT_BUY_HREF,
  PRINT_DELIVERY,
  PRINT_PRICE_EUR,
  type PrintDrop,
} from '@/lib/prints/drafts'
import {
  isPrintSoldOut,
  printCameraLine,
  printPhotoSizes,
  printStockLabel,
} from '@/lib/prints/queries'
import Link from 'next/link'

export function PrintPhotoView({
  drop,
  previous,
  next,
}: {
  drop: PrintDrop
  previous?: PrintDrop
  next?: PrintDrop
}) {
  const ratio = drop.image.width / drop.image.height
  const soldOut = isPrintSoldOut(drop)

  return (
    <article className="print-page">
      <p className="muted small prints-draft">
        <Link href="/prints">Prints</Link>
        <span aria-hidden="true"> · </span>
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
        <div className="print-edition">
          <p className="muted small">A4 · Signed and numbered · €{PRINT_PRICE_EUR}</p>
          <p className="num">{printStockLabel(drop)}</p>
          {!soldOut && (
            <p>
              <a className="print-buy" href={PRINT_BUY_HREF}>
                Buy
              </a>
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
