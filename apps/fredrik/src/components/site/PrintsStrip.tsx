'use client'

import type { KeyboardEvent, ReactNode } from 'react'

function scrollStrip(event: KeyboardEvent<HTMLUListElement>) {
  if (
    event.key !== 'ArrowRight' &&
    event.key !== 'ArrowLeft' &&
    event.key !== 'Home' &&
    event.key !== 'End'
  ) {
    return
  }
  const strip = event.currentTarget
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior = reduce ? 'auto' : 'smooth'
  if (event.key === 'Home') {
    strip.scrollTo({ left: 0, behavior })
  } else if (event.key === 'End') {
    strip.scrollTo({ left: strip.scrollWidth, behavior })
  } else {
    const direction = event.key === 'ArrowRight' ? 1 : -1
    strip.scrollBy({ left: direction * Math.max(strip.clientWidth * 0.7, 160), behavior })
  }
  event.preventDefault()
}

export function PrintsStrip({ children }: { children: ReactNode }) {
  return (
    <ul className="prints-strip" tabIndex={0} aria-label="Current prints" onKeyDown={scrollStrip}>
      {children}
    </ul>
  )
}
