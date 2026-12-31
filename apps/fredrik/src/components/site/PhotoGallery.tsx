'use client'

import { albumSizes, largestUrl, type PublicPhoto } from '@/lib/albums/shared'
import { useEffect, useState } from 'react'
import { AlbumReorder } from './AlbumReorder'
import { PhotoLightbox } from './PhotoLightbox'
import { PhotoPicture } from './Picture'

export function PhotoGallery({
  photos: initialPhotos,
  title,
  albumId,
  slug,
}: {
  photos: PublicPhoto[]
  title: string
  albumId: number
  slug: string
}) {
  const [photos, setPhotos] = useState(initialPhotos)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [reordering, setReordering] = useState(false)

  useEffect(() => {
    setPhotos(initialPhotos)
  }, [initialPhotos])

  useEffect(() => {
    let cancelled = false
    fetch('/auth-status', { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : { authenticated: false }))
      .then((data: { authenticated?: boolean }) => {
        if (!cancelled) setSignedIn(Boolean(data.authenticated))
      })
      .catch(() => {
        if (!cancelled) setSignedIn(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      {signedIn && photos.length > 1 && (
        <p className="album-tools">
          <button
            type="button"
            className="text-btn"
            onClick={() => setReordering((value) => !value)}
          >
            {reordering ? 'View album' : 'Reorder photos'}
          </button>
        </p>
      )}
      {reordering ? (
        <AlbumReorder
          photos={photos}
          title={title}
          albumId={albumId}
          slug={slug}
          onDone={(next) => {
            setPhotos(next)
            setReordering(false)
          }}
        />
      ) : (
        <ul className="gallery">
          {photos.map((photo, photoIndex) => {
            const ratio = photo.width / photo.height
            return (
              <li
                key={photo.id}
                id={`photo-${photo.id}`}
                style={{ ['--ratio' as string]: ratio.toFixed(4) }}
              >
                <figure>
                  <a
                    href={largestUrl(photo)}
                    data-alt={title}
                    onClick={(event) => {
                      event.preventDefault()
                      setIndex(photoIndex)
                      setOpen(true)
                    }}
                  >
                    <PhotoPicture
                      photo={photo}
                      sizes={albumSizes(ratio)}
                      priority={photoIndex === 0}
                      alt={photo.alt || title}
                    />
                  </a>
                </figure>
              </li>
            )
          })}
        </ul>
      )}
      <PhotoLightbox
        photos={photos}
        title={title}
        index={index}
        open={open}
        onClose={() => setOpen(false)}
        onIndexChange={setIndex}
      />
    </>
  )
}
