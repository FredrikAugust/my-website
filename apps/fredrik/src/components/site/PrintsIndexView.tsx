import { PhotoPicture } from '@/components/site/Picture'
import type { PrintDrop } from '@/lib/prints/queries'
import { isPrintSoldOut, printCameraLine, printStockLabel } from '@/lib/prints/queries'
import Link from 'next/link'

const LIST_SIZES = '(min-width: 48rem) 12rem, calc(100vw - 2rem)'

export function PrintsIndexView({ drops }: { drops: PrintDrop[] }) {
  const current = drops.filter((drop) => !isPrintSoldOut(drop))
  const past = drops.filter(isPrintSoldOut)

  return (
    <>
      <h1 className="visually-hidden">Prints</h1>
      {drops.length === 0 ? (
        <p className="muted">No prints available right now.</p>
      ) : (
        <ul className="prints-list">
          {[...current, ...past].map((drop, index) => (
            <li className={isPrintSoldOut(drop) ? 'is-sold' : undefined} key={drop.slug}>
              <Link href={`/prints/${drop.slug}`}>
                <PhotoPicture
                  photo={drop.image}
                  sizes={LIST_SIZES}
                  priority={index < 2}
                  alt={drop.image.alt || drop.title}
                />
                <span className="prints-list-copy">
                  <span className="title">{drop.title}</span>
                  <span className="muted small">{printCameraLine(drop)}</span>
                </span>
                <span className="prints-list-meta muted small num">
                  <span>{printStockLabel(drop)}</span>
                  <span>€{drop.price}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
