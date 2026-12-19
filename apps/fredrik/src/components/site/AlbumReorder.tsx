'use client'

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  type DragEndEvent,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { albumSizes, type PublicPhoto } from '@/lib/albums/shared'
import { useMemo, useRef, useState } from 'react'
import { PhotoPicture } from './Picture'

function SortablePhoto({ photo, title }: { photo: PublicPhoto; title: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: photo.id,
  })
  const ratio = photo.width / photo.height

  return (
    <li
      ref={setNodeRef}
      className={isDragging ? 'reorder-item dragging' : 'reorder-item'}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      {...listeners}
    >
      <PhotoPicture photo={photo} sizes={albumSizes(ratio)} alt={photo.alt || title} />
      <button type="button" className="reorder-handle" {...attributes} {...listeners}>
        <span aria-hidden="true" />
        <span className="visually-hidden">Drag to reorder</span>
      </button>
    </li>
  )
}

export function AlbumReorder({
  photos,
  title,
  albumId,
  slug,
  onDone,
}: {
  photos: PublicPhoto[]
  title: string
  albumId: number
  slug: string
  onDone?: (photos: PublicPhoto[]) => void
}) {
  const [items, setItems] = useState(photos)
  const [columns, setColumns] = useState<2 | 3>(3)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const ids = useMemo(() => items.map((photo) => photo.id), [items])
  const saved = useRef(photos)
  const queue = useRef(Promise.resolve())

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function persist(next: PublicPhoto[]) {
    queue.current = queue.current.then(async () => {
      setStatus('Saving…')
      setError('')
      try {
        const response = await fetch('/api/albums/reorder', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ albumId, slug, photoIds: next.map((photo) => photo.id) }),
        })
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as { error?: string }
          throw new Error(body.error || 'Could not save the new order')
        }
        saved.current = next
        setStatus('Saved')
      } catch (caught) {
        setStatus('')
        setError(caught instanceof Error ? caught.message : 'Could not save the new order')
        setItems(saved.current)
      }
    })
  }

  function onDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((photo) => photo.id === active.id)
    const newIndex = items.findIndex((photo) => photo.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    const next = arrayMove(items, oldIndex, newIndex)
    setItems(next)
    persist(next)
  }

  return (
    <div className="reorder">
      <div className="reorder-bar">
        <p className="muted small">Drag a photo to change the album order.</p>
        <div className="reorder-tools">
          <button
            type="button"
            className="text-btn"
            aria-pressed={columns === 2}
            onClick={() => setColumns(2)}
          >
            2 columns
          </button>
          <button
            type="button"
            className="text-btn"
            aria-pressed={columns === 3}
            onClick={() => setColumns(3)}
          >
            3 columns
          </button>
          {onDone ? (
            <button type="button" className="text-btn" onClick={() => onDone(items)}>
              Done
            </button>
          ) : null}
        </div>
      </div>
      <p
        className={error ? 'small reorder-status' : 'muted small reorder-status'}
        aria-live="polite"
      >
        {error || status || '\u00a0'}
      </p>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <ul className={columns === 2 ? 'reorder-grid cols-2' : 'reorder-grid cols-3'}>
            {items.map((photo) => (
              <SortablePhoto key={photo.id} photo={photo} title={title} />
            ))}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  )
}
