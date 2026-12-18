'use client'

import { albumSizes, largestUrl, type PublicPhoto } from '@/lib/albums/shared'
import { useEffect, useRef, useState } from 'react'
import { PhotoPicture } from './Picture'

export function PhotoGallery({ photos, title }: { photos: PublicPhoto[]; title: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const current = photos[index]

  function show(next: number) {
    if (photos.length === 0) return
    const wrapped = (next + photos.length) % photos.length
    setIndex(wrapped)
    if (!dialogRef.current?.open) dialogRef.current?.showModal()
  }

  const indexRef = useRef(index)
  indexRef.current = index
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!dialogRef.current?.open) return
      if (event.key === 'ArrowRight') show(indexRef.current + 1)
      if (event.key === 'ArrowLeft') show(indexRef.current - 1)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [photos.length])

  return (
    <>
      <ul className="gallery">
        {photos.map((photo, photoIndex) => {
          const ratio = photo.width / photo.height
          return (
            <li key={photo.id} style={{ ['--ratio' as string]: ratio.toFixed(4) }}>
              <figure>
                <a
                  href={largestUrl(photo)}
                  data-alt={title}
                  onClick={(event) => {
                    event.preventDefault()
                    show(photoIndex)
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
      <dialog
        ref={dialogRef}
        className="lb"
        aria-label="Photo"
        onCancel={(event) => {
          event.preventDefault()
          dialogRef.current?.close()
        }}
        onClick={(event) => {
          const coarse = window.matchMedia('(pointer: coarse)').matches
          if (event.target instanceof HTMLImageElement && coarse) show(index + 1)
          else if (event.target === dialogRef.current) dialogRef.current.close()
        }}
      >
        <p className="lb-bar">
          <span className="lb-count">
            {photos.length > 1 ? `${index + 1} / ${photos.length}` : ''}
          </span>
          <button type="button" className="lb-x" onClick={() => dialogRef.current?.close()}>
            Close
          </button>
        </p>
        <button type="button" className="lb-prev" onClick={() => show(index - 1)}>
          Previous
        </button>
        {current && <img src={largestUrl(current)} alt={current.alt || title} />}
        <button type="button" className="lb-next" onClick={() => show(index + 1)}>
          Next
        </button>
      </dialog>
    </>
  )
}
