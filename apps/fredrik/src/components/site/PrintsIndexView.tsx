'use client'

import { PhotoPicture } from '@/components/site/Picture'
import { PrintsContactSheet } from '@/components/site/PrintThumbs'
import { PrintsVariantSwitch } from '@/components/site/PrintsVariantSwitch'
import { PRINT_PRICE_EUR, type PrintDrop } from '@/lib/prints/drafts'
import {
  isPrintSoldOut,
  parsePrintIndexVariant,
  printCameraLine,
  printStockLabel,
} from '@/lib/prints/queries'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'

const LIST_SIZES = '4.5rem'
const WALL_SIZES = '(min-width: 48rem) 17.5rem, calc((100vw - 2rem) / 2)'

export function PrintsIndexView({ drops }: { drops: PrintDrop[] }) {
  const variant = parsePrintIndexVariant(useSearchParams().get('v'))
  const current = drops.filter((drop) => !isPrintSoldOut(drop))
  const past = drops.filter(isPrintSoldOut)

  return (
    <>
      <h1 className="visually-hidden">Prints</h1>
      <PrintsVariantSwitch path="/prints" variant={variant} options={['a', 'b', 'c']} />
      <p className="prints-intro muted small">
        Each photo is printed once, in a signed edition of 10.
      </p>
      {variant === 'a' && <PrintsContactSheet drops={[...current, ...past]} />}
      {variant === 'b' && <PrintsList drops={[...current, ...past]} />}
      {variant === 'c' && <PrintsWall current={current} past={past} />}
    </>
  )
}

export function PrintsIndexFallback({ drops }: { drops: PrintDrop[] }) {
  const current = drops.filter((drop) => !isPrintSoldOut(drop))
  const past = drops.filter(isPrintSoldOut)
  return (
    <>
      <h1 className="visually-hidden">Prints</h1>
      <p className="muted small prints-draft">Draft</p>
      <p className="prints-intro muted small">
        Each photo is printed once, in a signed edition of 10.
      </p>
      <PrintsContactSheet drops={[...current, ...past]} />
    </>
  )
}

function PrintsList({ drops }: { drops: PrintDrop[] }) {
  return (
    <ul className="prints-list">
      {drops.map((drop) => (
        <li className={isPrintSoldOut(drop) ? 'is-sold' : undefined} key={drop.slug}>
          <Link href={`/prints/${drop.slug}`}>
            <PhotoPicture
              photo={drop.image}
              sizes={LIST_SIZES}
              alt={drop.image.alt || drop.title}
            />
            <span className="prints-list-copy">
              <span className="title">{drop.title}</span>
              <span className="muted small">{printCameraLine(drop)}</span>
            </span>
            <span className="prints-list-meta muted small num">
              <span>{printStockLabel(drop)}</span>
              <span>€{PRINT_PRICE_EUR}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function PrintsWall({ current, past }: { current: PrintDrop[]; past: PrintDrop[] }) {
  return (
    <>
      {current.length > 0 && (
        <ul className="prints-wall">
          {current.map((drop, index) => (
            <li key={drop.slug}>
              <Link href={`/prints/${drop.slug}`}>
                <PhotoPicture
                  photo={drop.image}
                  sizes={WALL_SIZES}
                  priority={index < 2}
                  alt={drop.image.alt || drop.title}
                />
                <span className="caption">
                  <span className="title">{drop.title}</span>
                  <span className="muted small num">{printStockLabel(drop)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <section className="prints-past">
          <h2 className="year">Sold out</h2>
          <ul className="note-list prints-past-list">
            {past.map((drop) => (
              <li key={drop.slug}>
                <Link href={`/prints/${drop.slug}`}>
                  <span className="title">{drop.title}</span>
                  <span className="muted small">Sold out</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
