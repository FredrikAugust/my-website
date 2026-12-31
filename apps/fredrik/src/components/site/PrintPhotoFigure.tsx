'use client'

import { PhotoLightbox } from '@/components/site/PhotoLightbox'
import { PhotoPicture } from '@/components/site/Picture'
import { largestUrl, type PublicPhoto } from '@/lib/albums/shared'
import { useState } from 'react'

export function PrintPhotoFigure({
  photo,
  title,
  sizes,
  ratio,
}: {
  photo: PublicPhoto
  title: string
  sizes: string
  ratio: number
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <figure className="print-figure" style={{ ['--ratio' as string]: ratio.toFixed(4) }}>
        <a
          href={largestUrl(photo)}
          onClick={(event) => {
            event.preventDefault()
            setOpen(true)
          }}
        >
          <PhotoPicture photo={photo} sizes={sizes} priority alt={photo.alt || title} />
        </a>
      </figure>
      <PhotoLightbox
        photos={[photo]}
        title={title}
        index={0}
        open={open}
        onClose={() => setOpen(false)}
        onIndexChange={() => undefined}
      />
    </>
  )
}
