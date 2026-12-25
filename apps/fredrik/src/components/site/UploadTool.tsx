'use client'

import { logoutAction } from '@/actions/login'
import { AlbumOrderPanel } from '@/components/site/AlbumOrderPanel'
import { mapLimit } from '@/lib/albums/pool'
import {
  DIRECT_UPLOAD_THRESHOLD,
  WIDTHS,
  classifyFiles,
  plural,
  type PhotoProgress,
} from '@/lib/albums/shared'
import { useMemo, useRef, useState } from 'react'

type Chosen = { file: File; rel: string }
type FolderEntry = {
  isFile: boolean
  isDirectory: boolean
  name: string
  file: (success: (file: File) => void, error?: () => void) => void
  createReader: () => {
    readEntries: (success: (entries: FolderEntry[]) => void, error?: () => void) => void
  }
}

async function readAll(reader: ReturnType<FolderEntry['createReader']>) {
  const entries: FolderEntry[] = []
  while (true) {
    const batch = await new Promise<FolderEntry[]>((resolve) =>
      reader.readEntries(resolve, () => resolve([])),
    )
    if (batch.length === 0) break
    entries.push(...batch)
  }
  return entries
}

async function walk(entry: FolderEntry, prefix: string, files: Chosen[]) {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      entry.file(resolve, () => reject(new Error('unreadable'))),
    )
    const rel = `${prefix}${entry.name}`
    files.push({ file, rel })
    return
  }
  if (!entry.isDirectory) return
  const children = await readAll(entry.createReader())
  for (const child of children) await walk(child, `${prefix}${entry.name}/`, files)
}

const UPLOAD_CONCURRENCY = 3

function lineFor(photo: PhotoProgress) {
  if (photo.error) return photo.error
  return `AVIF, WebP, JPEG at ${photo.widths.join(' ')} · blur made · GPS removed · original kept`
}

export function UploadTool({ albums }: { albums: { title: string; slug: string }[] }) {
  const [mode, setMode] = useState<'new' | 'add'>('new')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [place, setPlace] = useState('')
  const [year, setYear] = useState('')
  const [album, setAlbum] = useState('')
  const [chosen, setChosen] = useState<Chosen[]>([])
  const [asFolder, setAsFolder] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState<PhotoProgress[] | null>(null)
  const [publishedUrl, setPublishedUrl] = useState('')
  const folderRef = useRef<HTMLInputElement>(null)
  const filesRef = useRef<HTMLInputElement>(null)

  const classified = useMemo(
    () =>
      classifyFiles(
        chosen.map((item) => ({
          name: item.file.name,
          type: item.file.type,
          relativePath: item.rel,
        })),
      ),
    [chosen],
  )
  const folderRows = [...classified.folders.entries()]
  const showFolders =
    folderRows.length > 1 || (folderRows.length === 1 && folderRows[0][0] !== '(no folder)')

  function take(files: Chosen[], folder: boolean) {
    setChosen(files)
    setAsFolder(folder)
    setResults(null)
    setPublishedUrl('')
    setError('')
    if (folder && mode === 'new') {
      const info = classifyFiles(
        files.map((item) => ({
          name: item.file.name,
          type: item.file.type,
          relativePath: item.rel,
        })),
      )
      if (info.root) setTitle(info.root)
    }
  }

  async function fromTransfer(transfer: DataTransfer) {
    const items = [...transfer.items]
    const entries = items.flatMap((item) => {
      const entry = 'webkitGetAsEntry' in item ? item.webkitGetAsEntry() : null
      return entry ? [entry as unknown as FolderEntry] : []
    })
    if (entries.length === 0) {
      const files = [...transfer.files].map((file) => ({
        file,
        rel: file.webkitRelativePath || file.name,
      }))
      take(
        files,
        files.some((item) => item.rel.includes('/')),
      )
      return
    }
    const files: Chosen[] = []
    let sawDir = false
    for (const entry of entries) {
      if (entry.isDirectory) sawDir = true
      await walk(entry, '', files)
    }
    take(files, sawDir)
  }

  async function publish() {
    if (busy) return
    if (mode === 'add' && !album) {
      setError('Choose an album.')
      return
    }
    if (mode === 'new' && !title.trim() && !classified.root) {
      setError('The album needs a title.')
      return
    }
    const photos = classified.photos
      .map((photo) => chosen.find((item) => item.rel === photo.rel))
      .filter((item): item is Chosen => Boolean(item))
    if (photos.length === 0) {
      setError('No photos found.')
      return
    }

    setBusy(true)
    setError('')
    setResults([])
    let albumId: number | null = null
    try {
      const started = await postJson({
        phase: 'start',
        title: mode === 'new' ? title.trim() || classified.root : undefined,
        description,
        place,
        year: mode === 'new' ? year : undefined,
        album: mode === 'add' ? album : undefined,
      })
      albumId = started.albumId ?? null
      const done: PhotoProgress[] = photos.map((item) => ({
        name: item.file.name,
        width: 0,
        height: 0,
        widths: [],
        blur: false,
        gpsRemoved: false,
        originalKept: false,
        error: 'Uploading…',
      }))
      setResults([...done])
      await mapLimit(photos, UPLOAD_CONCURRENCY, async (item, index) => {
        const progress = await sendFile(started, item, index)
        done[index] = progress
        setResults([...done])
        return progress
      })
      const stored = done.filter((item) => !item.error)
      if (stored.length === 0) {
        await postJson({ phase: 'abort', albumId })
        setError('No photos were published.')
        return
      }
      const finished = await postJson({ phase: 'finish', albumId })
      setPublishedUrl(finished.album?.url || `/album/${started.slug}`)
    } catch (reason) {
      if (albumId != null) await postJson({ phase: 'abort', albumId }).catch(() => {})
      setError(reason instanceof Error ? reason.message : 'Upload failed')
    } finally {
      setBusy(false)
    }
  }

  const summary = asFolder && classified.root ? `Folder ${classified.root}` : 'Photos'
  const queued = classified.photos.slice(0, 3)
  const more = classified.photos.length - queued.length

  return (
    <section className="tool">
      <form action={logoutAction} className="signed small muted">
        <input type="hidden" name="next" value="/upload" />
        Signed in.{' '}
        <button className="text-btn" type="submit">
          Sign out
        </button>
      </form>
      <h1>Upload</h1>
      <fieldset className="modes">
        <label>
          <input
            type="radio"
            name="mode"
            checked={mode === 'new'}
            onChange={() => setMode('new')}
          />{' '}
          New album
        </label>
        <label>
          <input
            type="radio"
            name="mode"
            checked={mode === 'add'}
            onChange={() => setMode('add')}
          />{' '}
          Add to an album that already exists
        </label>
      </fieldset>
      {mode === 'add' && (
        <label className="field">
          <span>Album</span>
          <select value={album} onChange={(event) => setAlbum(event.target.value)}>
            <option value="">Choose an album</option>
            {albums.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
      )}
      {mode === 'add' && album ? <AlbumOrderPanel slug={album} /> : null}
      {mode === 'new' && (
        <label className="field">
          <span>Album title</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            autoComplete="off"
          />
        </label>
      )}
      <label className="field">
        <span>
          Description <span className="muted">(optional, shown at the top of the album)</span>
        </span>
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>
      <label className="field">
        <span>
          Place <span className="muted">(optional)</span>
        </span>
        <input
          value={place}
          onChange={(event) => setPlace(event.target.value)}
          autoComplete="off"
        />
      </label>
      {mode === 'new' && (
        <label className="field">
          <span>
            Year <span className="muted">(optional — otherwise taken from the photos)</span>
          </span>
          <input
            value={year}
            onChange={(event) => setYear(event.target.value)}
            inputMode="numeric"
            autoComplete="off"
          />
        </label>
      )}
      <div
        className={dragging ? 'drop over' : 'drop'}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void fromTransfer(event.dataTransfer)
        }}
      >
        {chosen.length === 0 ? (
          <div>
            <p>
              Drop a folder to make an album. The folder name becomes the title, and you can edit
              it.
            </p>
            <p>
              Drop loose photos to add them to the album chosen above. Files that are not photos are
              skipped.
            </p>
            <p>
              <button type="button" onClick={() => folderRef.current?.click()}>
                Choose a folder
              </button>
              <span className="muted"> · </span>
              <button type="button" onClick={() => filesRef.current?.click()}>
                Choose photos
              </button>
            </p>
          </div>
        ) : (
          <p>
            <span>
              {summary}, {plural(classified.photos.length, 'photo')}.
            </span>{' '}
            <button
              type="button"
              onClick={() => {
                setChosen([])
                setResults(null)
                setPublishedUrl('')
                if (folderRef.current) folderRef.current.value = ''
                if (filesRef.current) filesRef.current.value = ''
              }}
            >
              Remove
            </button>
          </p>
        )}
        <input
          ref={folderRef}
          type="file"
          multiple
          hidden
          onChange={(event) => {
            const files = [...(event.target.files ?? [])].map((file) => ({
              file,
              rel: file.webkitRelativePath || file.name,
            }))
            take(files, true)
          }}
          {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
        />
        <input
          ref={filesRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            const files = [...(event.target.files ?? [])].map((file) => ({ file, rel: file.name }))
            take(files, false)
          }}
        />
      </div>
      {chosen.length > 0 && (
        <div className="result">
          <p>
            {plural(classified.photos.length, 'photo')}
            {asFolder && classified.root ? ` in ${classified.root}` : ''}
            {classified.skipped.length > 0
              ? `. ${plural(classified.skipped.length, 'file')} skipped`
              : ''}
            .
          </p>
          {showFolders && (
            <div>
              <ul className="rows">
                {folderRows.map(([name, count]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <span className="muted small num">{plural(count, 'photo')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {classified.skipped.length > 0 && (
            <p className="small muted">Skipped {classified.skipped.join(', ')}</p>
          )}
          <div>
            {results ? (
              <ul className="progress">
                {results.map((photo) => (
                  <li key={`${photo.name}-${photo.width}-${photo.error || 'ok'}`}>
                    <p className="name-line">{photo.name}</p>
                    <p className="small muted">{lineFor(photo)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <>
                <ul className="progress">
                  {queued.map((photo) => (
                    <li key={photo.rel}>
                      <p className="name-line">{photo.name}</p>
                      <p className="small muted">Queued · AVIF, WebP, JPEG at {WIDTHS.join(' ')}</p>
                    </li>
                  ))}
                </ul>
                {more > 0 && <p className="small muted">{more} more queued.</p>}
              </>
            )}
          </div>
          {!publishedUrl && (
            <p className="actions">
              <button type="button" onClick={() => void publish()} disabled={busy}>
                {busy ? 'Uploading…' : mode === 'add' ? 'Add photos' : 'Create album'}
              </button>
            </p>
          )}
          {publishedUrl && (
            <p>
              <a href={publishedUrl}>View album</a>
            </p>
          )}
          {error && <p role="alert">{error}</p>}
        </div>
      )}
    </section>
  )
}

async function postJson(body: Record<string, unknown>) {
  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = (await response.json().catch(() => ({}))) as {
    error?: string
    albumId?: number
    slug?: string
    directUpload?: boolean
    album?: { url?: string }
  }
  if (!response.ok) throw new Error(data.error || 'Upload failed')
  return data
}

async function sendFile(
  started: { albumId?: number; directUpload?: boolean },
  item: Chosen,
  sort: number,
): Promise<PhotoProgress> {
  const albumId = started.albumId
  if (albumId == null) throw new Error('Album was not created')
  if (started.directUpload && item.file.size > DIRECT_UPLOAD_THRESHOLD) {
    const signed = await postJson({
      phase: 'sign',
      albumId,
      filename: item.rel,
      contentType: item.file.type || 'application/octet-stream',
      contentLength: item.file.size,
    })
    const sign = signed as { url?: string; key?: string }
    if (!sign.url || !sign.key) throw new Error('Could not prepare the upload')
    const put = await fetch(sign.url, {
      method: 'PUT',
      headers: { 'content-type': item.file.type || 'application/octet-stream' },
      body: item.file,
    })
    if (!put.ok) throw new Error(`Could not store ${item.file.name}`)
    return readProgress(
      await fetch('/api/upload', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          phase: 'process',
          albumId,
          key: sign.key,
          filename: item.rel,
          sort,
        }),
      }),
    )
  }

  const body = new FormData()
  body.set('phase', 'file')
  body.set('albumId', String(albumId))
  body.set('sort', String(sort))
  body.set('file', item.file, item.rel)
  return readProgress(await fetch('/api/upload', { method: 'POST', body }))
}

async function readProgress(response: Response): Promise<PhotoProgress> {
  const data = (await response.json().catch(() => ({}))) as PhotoProgress & { error?: string }
  if (!response.ok && !data.name) throw new Error(data.error || 'Could not process a photo')
  return {
    name: data.name || 'Photo',
    width: data.width || 0,
    height: data.height || 0,
    widths: data.widths || [],
    blur: Boolean(data.blur),
    gpsRemoved: Boolean(data.gpsRemoved),
    originalKept: Boolean(data.originalKept),
    error: data.error,
  }
}
