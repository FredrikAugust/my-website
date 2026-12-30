import { PhotoPicture } from '@/components/site/Picture'
import { PrintsStrip } from '@/components/site/PrintsStrip'
import type { PrintDrop } from '@/lib/prints/drafts'
import { printStockLabel } from '@/lib/prints/queries'
import Link from 'next/link'

const STRIP_SIZES = '(min-width: 48rem) 28rem, 72vw'

export function PrintsContactSheet({ drops }: { drops: PrintDrop[] }) {
  return (
    <PrintsStrip>
      {drops.map((drop, index) => (
        <li key={drop.slug}>
          <Link href={`/prints/${drop.slug}`}>
            <PhotoPicture
              photo={drop.image}
              sizes={STRIP_SIZES}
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
