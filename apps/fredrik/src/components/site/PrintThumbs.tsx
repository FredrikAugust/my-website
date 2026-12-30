import { PhotoPicture } from '@/components/site/Picture'
import type { PrintDrop } from '@/lib/prints/drafts'
import { printStockLabel } from '@/lib/prints/queries'
import Link from 'next/link'

const SHEET_SIZES = '7.5rem'

export function PrintsContactSheet({ drops }: { drops: PrintDrop[] }) {
  return (
    <ul className="prints-sheet prints-sheet-home">
      {drops.map((drop) => (
        <li key={drop.slug}>
          <Link href={`/prints/${drop.slug}`}>
            <PhotoPicture
              photo={drop.image}
              sizes={SHEET_SIZES}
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
