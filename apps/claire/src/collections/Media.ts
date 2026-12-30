import path from 'node:path'
import type { CollectionBeforeValidateHook, CollectionConfig } from 'payload'
import { redirectLegacyMediaFile } from '../lib/legacyMediaFile'
import { usePublicMediaWhenLocalFileIsMissing } from '../lib/localMediaFallback'
import { defaultMediaAlt } from '../lib/mediaAlt'
import { MEDIA_MIME_TYPES } from '../lib/mediaPolicy'
import { requireStoredMedia } from '../lib/requireStoredMedia'

const fillMissingAlt: CollectionBeforeValidateHook = ({ data, originalDoc, req }) => {
  if (!data) return data
  const filename =
    (typeof data.filename === 'string' && data.filename) ||
    (typeof req.file?.name === 'string' && req.file.name) ||
    (typeof originalDoc?.filename === 'string' && originalDoc.filename) ||
    undefined
  const submittedAlt = Object.prototype.hasOwnProperty.call(data, 'alt') ? data.alt : undefined
  const alt = defaultMediaAlt(
    submittedAlt !== undefined ? submittedAlt : originalDoc?.alt,
    filename,
  )
  if (alt) data.alt = alt
  return data
}

export const Media: CollectionConfig = {
  slug: 'media',
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [fillMissingAlt],
    beforeChange: [requireStoredMedia],
    afterRead: [usePublicMediaWhenLocalFileIsMissing],
  },
  // Relationship population uses this select before upload URL hooks run.
  // prefix and _objectKey must be present or Payload builds `/<prefix>/<filename>`
  // and drops the object-key folder used by newer R2 uploads.
  defaultPopulate: {
    url: true,
    alt: true,
    width: true,
    height: true,
    mimeType: true,
    filename: true,
    prefix: true,
    _objectKey: true,
  },
  forceSelect: {
    filename: true,
    prefix: true,
    _objectKey: true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
  ],
  upload: {
    filesRequiredOnCreate: process.env.PAYLOAD_MIGRATION_MODE !== 'true',
    handlers: [redirectLegacyMediaFile],
    mimeTypes: MEDIA_MIME_TYPES,
    staticDir: path.resolve(process.cwd(), 'data/media'),
  },
}
