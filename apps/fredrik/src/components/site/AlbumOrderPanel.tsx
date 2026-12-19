'use client'

import { PhotoReorder } from '@/components/site/PhotoReorder'
import type { ReorderPhoto } from '@/lib/albums/shared'
import { useEffect, useRef, useState } from 'react'

export function AlbumOrderPanel({ slug }: { slug: string }) {
  const [photos, setPhotos] = useState<ReorderPhoto[] | null>(null)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    let cancelled = false
    setPhotos(null)
    setStatus('')
    setError('')
    fetch(`/api/albums/photos?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string
          photos?: ReorderPhoto[]
        }
        if (!response.ok) throw new Error(data.error || 'Could not load photos')
        return data.photos ?? []
      })
      .then((next) => {
        if (!cancelled) setPhotos(next)
      })
      .catch((reason: unknown) => {
        if (!cancelled) setError(reason instanceof Error ? reason.message : 'Could not load photos')
      })
    return () => {
      cancelled = true
    }
  }, [slug])

  function persist(photoIds: number[]) {
    queue.current = queue.current.then(async () => {
      setStatus('Saving…')
      setError('')
      try {
        const response = await fetch('/api/albums/order', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ slug, photoIds }),
        })
        const data = (await response.json().catch(() => ({}))) as { error?: string }
        if (!response.ok) throw new Error(data.error || 'Could not save the order')
        setStatus('Saved')
      } catch (reason) {
        setStatus('')
        setError(reason instanceof Error ? reason.message : 'Could not save the order')
        const reload = await fetch(`/api/albums/photos?slug=${encodeURIComponent(slug)}`, {
          cache: 'no-store',
        })
          .then((response) => (response.ok ? response.json() : null))
          .catch(() => null)
        if (reload?.photos) setPhotos(reload.photos)
      }
    })
  }

  if (error && !photos) return <p role="alert">{error}</p>
  if (!photos) return <p className="small muted">Loading photos…</p>
  if (photos.length < 2) return null

  return (
    <div className="album-order">
      <p className="small muted">Drag a photo to change the order. The first is the cover.</p>
      <p className="small muted reorder-status" aria-live="polite">
        {error || status || '\u00a0'}
      </p>
      <PhotoReorder photos={photos} onCommit={persist} />
      <p className="small">
        <a href={`/album/${slug}`}>View album</a>
      </p>
    </div>
  )
}
