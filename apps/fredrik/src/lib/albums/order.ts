export type AlbumOrder = {
  year: number
  sort?: number | null
  createdAt: string
}

function albumSort(value: number | null | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

export function compareAlbums(a: AlbumOrder, b: AlbumOrder) {
  return (
    b.year - a.year ||
    albumSort(a.sort) - albumSort(b.sort) ||
    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  )
}
