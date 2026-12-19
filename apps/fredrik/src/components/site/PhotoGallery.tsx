'use client'

import { albumSizes, largestUrl, type PublicPhoto } from '@/lib/albums/shared'
import type { PublicComment } from '@/lib/comments/service'
import { useEffect, useRef, useState } from 'react'
import { AlbumReorder } from './AlbumReorder'
import { CommentThread } from './CommentThread'
import { PhotoPicture } from './Picture'

const SCROLL_KEYS = new Set([' ', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End'])

function lockPageScroll() {
  const y = window.scrollY
  document.documentElement.classList.add('lb-open')
  document.body.style.top = `-${y}px`
  return y
}

function unlockPageScroll(y: number) {
  document.documentElement.classList.remove('lb-open')
  document.body.style.top = ''
  window.scrollTo(0, y)
}

export function PhotoGallery({
  photos: initialPhotos,
  title,
  albumId,
  slug,
  comments,
  turnstileSitekey,
}: {
  photos: PublicPhoto[]
  title: string
  albumId: number
  slug: string
  comments: Record<number, PublicComment[]>
  turnstileSitekey: string
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const scrollY = useRef(0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [photos, setPhotos] = useState(initialPhotos)
  const [commentMap, setCommentMap] = useState(comments)
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [reordering, setReordering] = useState(false)
  const [openComments, setOpenComments] = useState<number | null>(null)
  const current = photos[index]
  const currentSrc = current ? largestUrl(current) : ''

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

  function show(next: number) {
    if (photos.length === 0) return
    const wrapped = (next + photos.length) % photos.length
    const src = largestUrl(photos[wrapped])
    const probe = new Image()
    probe.src = src
    setIndex(wrapped)
    setLoading(!probe.complete)
    if (!dialogRef.current?.open) {
      scrollY.current = lockPageScroll()
      dialogRef.current?.showModal()
      setOpen(true)
    }
  }

  function close() {
    dialogRef.current?.close()
    setOpen(false)
    unlockPageScroll(scrollY.current)
  }

  const indexRef = useRef(index)
  indexRef.current = index
  const openRef = useRef(open)
  openRef.current = open

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!dialogRef.current?.open) return
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        show(indexRef.current + 1)
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        show(indexRef.current - 1)
      }
      if (event.key === 'Escape') {
        event.preventDefault()
        close()
      }
      if (SCROLL_KEYS.has(event.key)) event.preventDefault()
    }
    function onWheel(event: WheelEvent) {
      if (!dialogRef.current?.open) return
      event.preventDefault()
    }
    function onTouchMove(event: TouchEvent) {
      if (!dialogRef.current?.open || !touch.current) return
      const point = event.changedTouches[0]
      if (!point) return
      const dx = point.clientX - touch.current.x
      const dy = point.clientY - touch.current.y
      if (Math.abs(dy) > Math.abs(dx)) event.preventDefault()
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('wheel', onWheel, { passive: false })
    document.addEventListener('touchmove', onTouchMove, { passive: false })
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('wheel', onWheel)
      document.removeEventListener('touchmove', onTouchMove)
      if (openRef.current) unlockPageScroll(scrollY.current)
    }
  }, [photos.length])

  useEffect(() => {
    if (!open || !currentSrc) return
    const image = new Image()
    image.src = currentSrc
    if (image.complete) setLoading(false)
    else setLoading(true)
  }, [currentSrc, open])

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
            const photoComments = commentMap[photo.id] ?? []
            const commentsOpen = openComments === photo.id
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
                  <figcaption className="photo-meta">
                    <button
                      type="button"
                      className="text-btn muted small"
                      aria-expanded={commentsOpen}
                      onClick={() => setOpenComments(commentsOpen ? null : photo.id)}
                    >
                      {photoComments.length === 0
                        ? 'Comment'
                        : photoComments.length === 1
                          ? '1 comment'
                          : `${photoComments.length} comments`}
                    </button>
                  </figcaption>
                </figure>
                {commentsOpen && (
                  <CommentThread
                    comments={photoComments}
                    target="photo"
                    targetId={photo.id}
                    turnstileSitekey={turnstileSitekey}
                    onChange={(next) =>
                      setCommentMap((currentMap) => ({ ...currentMap, [photo.id]: next }))
                    }
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
      <dialog
        ref={dialogRef}
        className="lb"
        aria-label="Photo"
        onCancel={(event) => {
          event.preventDefault()
          close()
        }}
        onClose={() => {
          if (openRef.current) {
            setOpen(false)
            unlockPageScroll(scrollY.current)
          }
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) close()
        }}
        onTouchStart={(event) => {
          const point = event.changedTouches[0]
          if (!point) return
          touch.current = { x: point.clientX, y: point.clientY }
        }}
        onTouchMove={(event) => {
          if (!touch.current) return
          const point = event.changedTouches[0]
          if (!point) return
          const dx = point.clientX - touch.current.x
          const dy = point.clientY - touch.current.y
          if (Math.abs(dy) > Math.abs(dx)) event.preventDefault()
        }}
        onTouchEnd={(event) => {
          const start = touch.current
          touch.current = null
          const point = event.changedTouches[0]
          if (!start || !point) return
          const dx = point.clientX - start.x
          const dy = point.clientY - start.y
          if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return
          if (dx < 0) show(index + 1)
          else show(index - 1)
        }}
      >
        <p className="lb-bar">
          <span className="lb-count">
            {photos.length > 1 ? `${index + 1} / ${photos.length}` : ''}
          </span>
          <span className="lb-actions">
            {current && (
              <button
                type="button"
                className="lb-x"
                onClick={() => {
                  close()
                  setOpenComments(current.id)
                  document
                    .getElementById(`photo-${current.id}`)
                    ?.scrollIntoView({ block: 'center' })
                }}
              >
                Comments
              </button>
            )}
            <button type="button" className="lb-x" onClick={close}>
              Close
            </button>
          </span>
        </p>
        <button type="button" className="lb-prev" onClick={() => show(index - 1)}>
          Previous
        </button>
        {loading && (
          <p className="lb-load" role="status">
            Loading
          </p>
        )}
        {current && (
          <img
            src={currentSrc}
            alt={current.alt || title}
            style={{ visibility: loading ? 'hidden' : 'visible' }}
            onLoad={() => setLoading(false)}
            onError={() => setLoading(false)}
          />
        )}
        <button type="button" className="lb-next" onClick={() => show(index + 1)}>
          Next
        </button>
      </dialog>
    </>
  )
}
