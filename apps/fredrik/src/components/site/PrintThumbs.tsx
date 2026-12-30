import { PhotoPicture } from '@/components/site/Picture'
import type { PrintDrop } from '@/lib/prints/drafts'
import { isPrintSoldOut, printStockLabel } from '@/lib/prints/queries'
import Link from 'next/link'

const SHEET_SIZES = '7.5rem'

export function PrintsContactSheet({
  drops,
  size = 'index',
}: {
  drops: PrintDrop[]
  size?: 'home' | 'index'
}) {
  return (
    <ul className={size === 'home' ? 'prints-sheet prints-sheet-home' : 'prints-sheet'}>
      {drops.map((drop, index) => (
        <li className={isPrintSoldOut(drop) ? 'is-sold' : undefined} key={drop.slug}>
          <Link href={`/prints/${drop.slug}`}>
            <PhotoPicture
              photo={drop.image}
              sizes={SHEET_SIZES}
              priority={size === 'index' && index < 6}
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
  )
}
