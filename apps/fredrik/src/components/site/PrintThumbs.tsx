import { PhotoPicture } from '@/components/site/Picture'
import type { PrintDrop } from '@/lib/prints/drafts'
import { PRINT_INDEX_SIZES, PRINT_THUMB_SIZES, printStockLabel } from '@/lib/prints/queries'
import Link from 'next/link'

export function PrintThumbs({
  drops,
  size = 'index',
}: {
  drops: PrintDrop[]
  size?: 'home' | 'index'
}) {
  const sizes = size === 'home' ? PRINT_THUMB_SIZES : PRINT_INDEX_SIZES

  return (
    <ul className={size === 'home' ? 'prints-grid prints-grid-home' : 'prints-grid'}>
      {drops.map((drop, index) => (
        <li key={drop.slug}>
          <Link href={`/prints/${drop.slug}`}>
            <PhotoPicture
              photo={drop.image}
              sizes={sizes}
              priority={size === 'index' && index < 4}
              alt={drop.image.alt || drop.title}
            />
            {size === 'index' && (
              <span className="caption">
                <span className="title">{drop.title}</span>
                <span className="muted small num">{printStockLabel(drop)}</span>
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  )
}
