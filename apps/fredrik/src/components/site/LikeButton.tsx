'use client'

import { useEffect, useState } from 'react'

type LikeState = {
  count: number
  liked: boolean
}

export function LikeButton({ albumId }: { albumId: number }) {
  const [state, setState] = useState<LikeState>({ count: 0, liked: false })
  const [ready, setReady] = useState(false)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    let cancelled = false
    setReady(false)
    fetch(`/api/likes?target=album&id=${albumId}`, { cache: 'no-store' })
      .then((response) => (response.ok ? response.json() : { count: 0, liked: false }))
      .then((data: LikeState) => {
        if (!cancelled) {
          setState({ count: Number(data.count) || 0, liked: Boolean(data.liked) })
          setReady(true)
        }
      })
      .catch(() => {
        if (!cancelled) setReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [albumId])

  async function toggle() {
    if (pending) return
    setPending(true)
    const previous = state
    setState({
      count: previous.liked ? Math.max(0, previous.count - 1) : previous.count + 1,
      liked: !previous.liked,
    })
    try {
      const response = await fetch('/api/likes', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ target: 'album', id: albumId }),
      })
      const data = (await response.json()) as LikeState & { error?: string }
      if (!response.ok) throw new Error(data.error || 'Could not save the like')
      setState({ count: Number(data.count) || 0, liked: Boolean(data.liked) })
    } catch {
      setState(previous)
    } finally {
      setPending(false)
    }
  }

  const label = state.liked ? 'Unlike' : 'Like'
  const countLabel = state.count === 1 ? '1 like' : `${state.count} likes`

  return (
    <button
      type="button"
      className="like-btn"
      aria-pressed={state.liked}
      aria-label={`${label}. ${countLabel}`}
      disabled={!ready || pending}
      onClick={(event) => {
        event.stopPropagation()
        void toggle()
      }}
    >
      <span aria-hidden="true">{state.liked ? '♥' : '♡'}</span>
      <span className="num">{state.count}</span>
    </button>
  )
}
