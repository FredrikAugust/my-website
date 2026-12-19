'use client'

import { PhotoGallery } from '@/components/site/PhotoGallery'
import { PhotoReorder } from '@/components/site/PhotoReorder'
import { smallestUrl, type PublicPhoto, type ReorderPhoto } from '@/lib/albums/shared'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

function fromPublic(photo: PublicPhoto): ReorderPhoto {
  return {
    id: photo.id,
    alt: photo.alt,
    width: photo.width,
    height: photo.height,
    thumb: smallestUrl(photo),
  }
}

function applyOrder(photos: PublicPhoto[], ids: number[]) {
  const byId = new Map(photos.map((photo) => [photo.id, photo]))
  return ids.flatMap((id) => {
    const photo = byId.get(id)
    return photo ? [photo] : []
  })
}

export function AlbumView({
  slug,
  title,
  photos,
}: {
  slug: string
  title: string
  photos: PublicPhoto[]
}) {
  const router = useRouter()
  const [signedIn, setSignedIn] = useState(false)
  const [editing, setEditing] = useState(false)
  const [gallery, setGallery] = useState(photos)
  const [editPhotos, setEditPhotos] = useState<ReorderPhoto[]>(() => photos.map(fromPublic))
  const [status, setStatus] = useState('')
  const savedOrder = useRef(photos.map((photo) => photo.id))
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    setGallery(photos)
    if (!signedIn) {
      setEditPhotos(photos.map(fromPublic))
      savedOrder.current = photos.map((photo) => photo.id)
    }
  }, [photos, signedIn])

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

  useEffect(() => {
    if (!signedIn) return
    let cancelled = false
    fetch(`/api/albums/photos?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { photos?: ReorderPhoto[] } | null) => {
        if (cancelled || !data?.photos) return
        setEditPhotos(data.photos)
        savedOrder.current = data.photos.map((photo) => photo.id)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [signedIn, slug])

  function persist(photoIds: number[]) {
    queue.current = queue.current.then(async () => {
      setStatus('Saving…')
      try {
        const response = await fetch('/api/albums/order', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ slug, photoIds }),
        })
        const data = (await response.json().catch(() => ({}))) as {
          error?: string
          photoIds?: number[]
        }
        if (!response.ok || !data.photoIds) {
          throw new Error(data.error || 'Could not save the order')
        }
        const savedIds = data.photoIds
        savedOrder.current = savedIds
        setEditPhotos((current) => {
          const byId = new Map(current.map((photo) => [photo.id, photo]))
          return savedIds.flatMap((id) => {
            const photo = byId.get(id)
            return photo ? [photo] : []
          })
        })
        setGallery((current) => applyOrder(current, savedIds))
        setStatus('Saved')
        router.refresh()
      } catch {
        setStatus('Could not save the order')
        const fallback = await fetch(`/api/albums/photos?slug=${encodeURIComponent(slug)}`, {
          cache: 'no-store',
        })
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null)
        if (fallback?.photos) {
          setEditPhotos(fallback.photos)
          savedOrder.current = fallback.photos.map((photo: ReorderPhoto) => photo.id)
          setGallery((current) =>
            applyOrder(
              current,
              fallback.photos.map((photo: ReorderPhoto) => photo.id),
            ),
          )
        }
      }
    })
  }

  const canReorder = signedIn && editPhotos.length > 1

  return (
    <>
      {canReorder ? (
        <p className="album-tools small">
          {editing ? (
            <>
              <button className="text-btn" type="button" onClick={() => setEditing(false)}>
                Done
              </button>
              <span className="muted">
                Drag a photo to change the order. The first is the cover.
              </span>
              <span className="muted reorder-status" aria-live="polite">
                {status || '\u00a0'}
              </span>
            </>
          ) : (
            <button className="text-btn" type="button" onClick={() => setEditing(true)}>
              Reorder photos
            </button>
          )}
        </p>
      ) : null}
      {editing && canReorder ? (
        <PhotoReorder photos={editPhotos} onCommit={persist} />
      ) : (
        <PhotoGallery photos={gallery} title={title} />
      )}
    </>
  )
}
