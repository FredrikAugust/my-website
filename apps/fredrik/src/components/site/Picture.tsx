import { toSrcSet, type PublicPhoto } from '@/lib/albums/shared'

export function PhotoPicture({
  photo,
  sizes,
  priority = false,
  alt,
}: {
  photo: PublicPhoto
  sizes: string
  priority?: boolean
  alt: string
}) {
  const avif = [...photo.variants.avif].sort((a, b) => a.width - b.width)
  const webp = [...photo.variants.webp].sort((a, b) => a.width - b.width)
  const jpeg = [...photo.variants.jpeg].sort((a, b) => a.width - b.width)
  const fallback = jpeg.at(-1) ?? webp.at(-1) ?? avif.at(-1)
  if (!fallback) return null

  return (
    <picture>
      {avif.length > 0 && <source type="image/avif" srcSet={toSrcSet(avif)} sizes={sizes} />}
      {webp.length > 0 && <source type="image/webp" srcSet={toSrcSet(webp)} sizes={sizes} />}
      <img
        src={fallback.url}
        width={photo.width}
        height={photo.height}
        alt={alt}
        sizes={sizes}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        style={{
          backgroundColor: photo.dominantColor,
          backgroundImage: photo.blurDataURL ? `url("${photo.blurDataURL}")` : undefined,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
    </picture>
  )
}
