import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { env } from '../config/env.js'
import { ApiError } from '../utils/ApiError.js'

const AVATAR_FILENAME_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp)$/i

const IMAGE_MIME_BY_EXT = Object.freeze({
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
})

/**
 * Inspects actual binary magic bytes to verify JPG, PNG, or WebP image content.
 * Rejects disguised scripts, SVG, HTML, executables, and PDFs even if renamed.
 *
 * @param {Buffer} buffer
 * @returns {{ ext: 'jpg' | 'png' | 'webp', mimeType: string } | null}
 */
export const detectImageType = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mimeType: 'image/jpeg' }
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mimeType: 'image/png' }
  }

  // WebP: "RIFF" at 0..3 and "WEBP" at 8..11
  const riff = buffer.subarray(0, 4).toString('ascii')
  const webp = buffer.subarray(8, 12).toString('ascii')
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { ext: 'webp', mimeType: 'image/webp' }
  }

  return null
}

const isImageKitConfigured = () =>
  env.AVATAR_STORAGE_PROVIDER === 'imagekit' &&
  Boolean(env.IMAGEKIT_PRIVATE_KEY && env.IMAGEKIT_URL_ENDPOINT)

const ensureLocalAvatarDir = async () => {
  await fs.mkdir(env.AVATARS_DIR, { recursive: true, mode: 0o700 })
}

export const resolveLocalAvatarPath = (filename) => {
  const safeName = path.basename(String(filename || ''))
  if (!AVATAR_FILENAME_REGEX.test(safeName)) {
    throw new ApiError(400, 'Invalid avatar filename')
  }

  const resolved = path.resolve(env.AVATARS_DIR, safeName)
  const expectedPrefix = `${env.AVATARS_DIR}${path.sep}`
  if (!resolved.startsWith(expectedPrefix)) {
    throw new ApiError(400, 'Invalid avatar path')
  }

  return resolved
}

export const getAvatarMimeType = (filename) => {
  const ext = path.extname(filename).slice(1).toLowerCase()
  return IMAGE_MIME_BY_EXT[ext] || 'application/octet-stream'
}

const uploadToImageKit = async (buffer, uniqueFilename, mimeType) => {
  const form = new FormData()
  form.append('file', new Blob([buffer], { type: mimeType }), uniqueFilename)
  form.append('fileName', uniqueFilename)
  form.append('folder', env.IMAGEKIT_FOLDER)
  form.append('useUniqueFileName', 'false')

  const authHeader = `Basic ${Buffer.from(`${env.IMAGEKIT_PRIVATE_KEY}:`).toString('base64')}`

  const response = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
    method: 'POST',
    headers: { Authorization: authHeader },
    body: form,
  })

  if (!response.ok) {
    console.error(`[AVATAR] ImageKit upload failed (status=${response.status})`)
    throw new ApiError(502, 'Failed to upload profile picture. Please try again.')
  }

  const data = await response.json()
  return {
    url: data.url,
    key: `imagekit:${data.fileId}`,
  }
}

const deleteFromImageKit = async (fileId) => {
  const authHeader = `Basic ${Buffer.from(`${env.IMAGEKIT_PRIVATE_KEY}:`).toString('base64')}`
  const response = await fetch(
    `https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: authHeader },
    }
  )

  if (!response.ok && response.status !== 404) {
    console.error(`[AVATAR] ImageKit delete failed (status=${response.status})`)
  }
}

/**
 * Validates actual image magic bytes and stores the avatar using the configured
 * provider (ImageKit when credentials are set, otherwise isolated local disk storage).
 */
export const storeAvatarImage = async (buffer) => {
  const detected = detectImageType(buffer)
  if (!detected) {
    throw new ApiError(
      400,
      'Invalid image file content. Please upload a real JPG, PNG, or WebP image.'
    )
  }

  const uniqueFilename = `${crypto.randomUUID()}.${detected.ext}`

  if (isImageKitConfigured()) {
    return uploadToImageKit(buffer, uniqueFilename, detected.mimeType)
  }

  await ensureLocalAvatarDir()
  const filePath = resolveLocalAvatarPath(uniqueFilename)
  await fs.writeFile(filePath, buffer, { mode: 0o600 })

  return {
    url: `/api/users/avatars/${uniqueFilename}`,
    key: `local:${uniqueFilename}`,
  }
}

/**
 * Safely deletes a previously stored avatar file from local disk or ImageKit.
 * Never throws so cleanup failures cannot break user responses.
 */
export const deleteStoredAvatar = async (avatarKey) => {
  if (!avatarKey || typeof avatarKey !== 'string') return

  try {
    if (avatarKey.startsWith('imagekit:')) {
      const fileId = avatarKey.slice('imagekit:'.length)
      if (fileId && env.IMAGEKIT_PRIVATE_KEY) {
        await deleteFromImageKit(fileId)
      }
      return
    }

    const filename = avatarKey.startsWith('local:')
      ? avatarKey.slice('local:'.length)
      : avatarKey
    const filePath = resolveLocalAvatarPath(filename)
    await fs.unlink(filePath)
  } catch (error) {
    if (error?.code !== 'ENOENT' && !(error instanceof ApiError)) {
      console.error(`[AVATAR] Failed to remove old avatar (code=${error?.code || 'unknown'})`)
    }
  }
}
