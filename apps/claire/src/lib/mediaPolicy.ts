import type { UploadFieldValidation } from 'payload'

/** Direct browser-to-R2 uploads; keep a playback guard below R2's 5 GiB single-PUT cap. */
export const MAX_MEDIA_BYTES = 2 * 1024 * 1024 * 1024
export const MAX_MEDIA_LABEL = '2 GiB'
export const MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/heic',
  'application/pdf',
  'video/mp4',
]

export const mayUploadDirectly = ({ req }: { req: { user?: unknown } }) => Boolean(req.user)

export const requireVideoPoster: UploadFieldValidation = (value, { siblingData }) => {
  const video = (siblingData as { video?: unknown } | undefined)?.video
  return !video || value ? true : 'Choose a poster image for the selected video.'
}
