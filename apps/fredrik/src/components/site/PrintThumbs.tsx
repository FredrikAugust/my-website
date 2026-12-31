import { PhotoPicture } from '@/components/site/Picture'
import { PrintsStrip } from '@/components/site/PrintsStrip'
import { GRID_SIZES } from '@/lib/albums/shared'
import { printStockLabel, type PrintDrop } from '@/lib/prints/queries'
import Link from 'next/link'

export function PrintsContactSheet({ drops }: { drops: PrintDrop[] }) {
  return (
    <PrintsStrip>
      {drops.map((drop, index) => (
        <li key={drop.slug}>
          <Link className="card" href={`/prints/${drop.slug}`}>
            <PhotoPicture
              photo={drop.image}
              sizes={GRID_SIZES}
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
    </PrintsStrip>
  )
}
