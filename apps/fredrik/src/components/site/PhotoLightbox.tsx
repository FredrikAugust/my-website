'use client'

import { largestUrl, type PublicPhoto } from '@/lib/albums/shared'
import { useEffect, useRef, useState } from 'react'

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

export function PhotoLightbox({
  photos,
  title,
  index,
  open,
  onClose,
  onIndexChange,
}: {
  photos: PublicPhoto[]
  title: string
  index: number
  open: boolean
  onClose: () => void
  onIndexChange: (index: number) => void
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const scrollY = useRef(0)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [loading, setLoading] = useState(false)
  const current = photos[index]
  const currentSrc = current ? largestUrl(current) : ''

  const indexRef = useRef(index)
  indexRef.current = index
  const openRef = useRef(open)
  openRef.current = open
  const photosRef = useRef(photos)
  photosRef.current = photos

  function show(next: number) {
    const list = photosRef.current
    if (list.length === 0) return
    const wrapped = (next + list.length) % list.length
    const src = largestUrl(list[wrapped])
    const probe = new Image()
    probe.src = src
    onIndexChange(wrapped)
    setLoading(!probe.complete)
  }

  function close() {
    dialogRef.current?.close()
    onClose()
    unlockPageScroll(scrollY.current)
  }

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) {
        scrollY.current = lockPageScroll()
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
      unlockPageScroll(scrollY.current)
    }
  }, [open])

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
  }, [onClose, onIndexChange])

  useEffect(() => {
    if (!open || !currentSrc) return
    const image = new Image()
    image.src = currentSrc
    if (image.complete) setLoading(false)
    else setLoading(true)
  }, [currentSrc, open])

  return (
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
          onClose()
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
  )
}
