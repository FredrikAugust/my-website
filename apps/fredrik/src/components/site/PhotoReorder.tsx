'use client'

import { closestCenter } from '@dnd-kit/collision'
import { PointerActivationConstraints, PointerSensor } from '@dnd-kit/dom'
import { DragDropProvider, DragOverlay } from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import type { ReorderPhoto } from '@/lib/albums/shared'
import { useEffect, useMemo, useRef, useState } from 'react'

const SENSORS = [
  PointerSensor.configure({
    preventActivation(event) {
      if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return false
      return !(event.target instanceof Element && event.target.closest('[data-drag-handle]'))
    },
    activationConstraints(event) {
      if (event.pointerType === 'touch' || event.pointerType === 'pen') {
        return [new PointerActivationConstraints.Delay({ value: 140, tolerance: 8 })]
      }
      return [new PointerActivationConstraints.Distance({ value: 5 })]
    },
  }),
]

function movePhoto(photos: ReorderPhoto[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= photos.length || to >= photos.length) {
    return photos
  }
  const next = [...photos]
  const [removed] = next.splice(from, 1)
  if (!removed) return photos
  next.splice(to, 0, removed)
  return next
}

function SortableThumb({ photo, index }: { photo: ReorderPhoto; index: number }) {
  const { ref, handleRef, isDragging, isDropTarget } = useSortable({
    id: photo.id,
    index,
    collisionDetector: closestCenter,
  })

  return (
    <li
      ref={ref}
      className={
        isDragging ? 'reorder-tile dragging' : isDropTarget ? 'reorder-tile over' : 'reorder-tile'
      }
    >
      <img src={photo.thumb} alt="" width={photo.width} height={photo.height} draggable={false} />
      <span className="reorder-index num">{index + 1}</span>
      {index === 0 ? <span className="reorder-cover">Cover</span> : null}
      <button
        type="button"
        ref={handleRef}
        className="reorder-handle"
        data-drag-handle=""
        aria-label={`Move photo ${index + 1}`}
      >
        <span aria-hidden="true" />
      </button>
    </li>
  )
}

export function PhotoReorder({
  photos,
  onCommit,
}: {
  photos: ReorderPhoto[]
  onCommit: (photoIds: number[]) => void
}) {
  const [items, setItems] = useState(photos)
  const dragging = useRef(false)
  const sensors = useMemo(() => SENSORS, [])

  useEffect(() => {
    if (!dragging.current) setItems(photos)
  }, [photos])

  return (
    <DragDropProvider
      sensors={(defaults) => [
        ...defaults.filter((sensor) => sensor !== PointerSensor),
        ...sensors,
      ]}
      onDragStart={() => {
        dragging.current = true
      }}
      onDragEnd={(event) => {
        dragging.current = false
        if (event.canceled) {
          setItems(photos)
          return
        }
        const { source } = event.operation
        if (!isSortable(source)) return
        const { initialIndex, index } = source
        if (initialIndex === index) return
        const next = movePhoto(items, initialIndex, index)
        setItems(next)
        onCommit(next.map((photo) => photo.id))
      }}
    >
      <ol className="reorder-grid">
        {items.map((photo, index) => (
          <SortableThumb key={photo.id} photo={photo} index={index} />
        ))}
      </ol>
      <DragOverlay dropAnimation={{ duration: 160, easing: 'ease-out' }}>
        {(source) => {
          const photo = items.find((item) => item.id === source.id)
          if (!photo) return null
          return (
            <div className="reorder-tile lifted">
              <img
                src={photo.thumb}
                alt=""
                width={photo.width}
                height={photo.height}
                draggable={false}
              />
            </div>
          )
        }}
      </DragOverlay>
    </DragDropProvider>
  )
}
