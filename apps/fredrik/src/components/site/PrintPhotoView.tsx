import { PrintPhotoFigure } from '@/components/site/PrintPhotoFigure'
import {
  PRINT_DELIVERY,
  isPrintSoldOut,
  printBuyHref,
  printCameraLine,
  printEditionLine,
  printPhotoSizes,
  printStockLabel,
  type PrintDrop,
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
  const buyHref = printBuyHref(drop)
  const cameraLine = printCameraLine(drop)

  return (
    <article className="print-page">
      <p className="muted small prints-kicker">
        <Link href="/prints">Prints</Link>
      </p>
      <PrintPhotoFigure
        photo={drop.image}
        title={drop.title}
        sizes={printPhotoSizes(ratio)}
        ratio={ratio}
      />
      <div className="print-side">
        <header className="album-head print-copy">
          <h1>{drop.title}</h1>
          {cameraLine && <p className="meta muted small">{cameraLine}</p>}
          <p className="meta muted small">
            <time className="num" dateTime={drop.dateTime}>
              {drop.date}
            </time>
            {', '}
            {drop.place}
          </p>
          {drop.backstory && <p className="lede">{drop.backstory}</p>}
        </header>
        <div className="print-edition">
          <p className="muted small">{printEditionLine(drop)}</p>
          <p className="num">{printStockLabel(drop)}</p>
          {!soldOut && buyHref && (
            <p>
              <a className="print-buy" href={buyHref} rel="noreferrer">
                Buy
              </a>
            </p>
          )}
          <p className="print-delivery muted small">{PRINT_DELIVERY}</p>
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
