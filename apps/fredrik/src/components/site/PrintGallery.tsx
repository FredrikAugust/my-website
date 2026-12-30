import { PhotoPicture } from '@/components/site/Picture'
import { albumSizes } from '@/lib/albums/shared'
import type { PrintDrop, PrintPhoto } from '@/lib/prints/drafts'
import { printStockLabel } from '@/lib/prints/queries'
import Link from 'next/link'

export function PrintGallery({ drop }: { drop: PrintDrop }) {
  return (
    <ul className="gallery prints-gallery">
      {drop.photos.map((photo, index) => (
        <PrintGalleryItem drop={drop} photo={photo} priority={index === 0} key={photo.slug} />
      ))}
    </ul>
  )
}

function PrintGalleryItem({
  drop,
  photo,
  priority,
}: {
  drop: PrintDrop
  photo: PrintPhoto
  priority: boolean
}) {
  const ratio = photo.image.width / photo.image.height
  return (
    <li style={{ ['--ratio' as string]: ratio.toFixed(4) }}>
      <figure>
        <Link href={`/prints/${drop.slug}/${photo.slug}`}>
          <PhotoPicture
            photo={photo.image}
            sizes={albumSizes(ratio)}
            priority={priority}
            alt={photo.image.alt || photo.title}
          />
        </Link>
        <figcaption className="caption">
          <Link className="title" href={`/prints/${drop.slug}/${photo.slug}`}>
            {photo.title}
          </Link>
          <span className="muted small num">
            {photo.stock} · {printStockLabel(photo)}
          </span>
        </figcaption>
      </figure>
    </li>
  )
}
