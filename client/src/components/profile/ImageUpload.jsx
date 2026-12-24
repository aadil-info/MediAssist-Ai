import { useEffect, useRef, useState } from 'react'
import { Camera, Loader2, Trash2, UploadCloud, X } from 'lucide-react'
import { ProfileAvatar } from '@/components/profile/ProfileAvatar'
import { Alert, Button } from '@/components/ui'
import {
  ALLOWED_AVATAR_TYPES,
  MAX_AVATAR_SIZE_BYTES,
  MAX_AVATAR_SIZE_MB,
} from '@/services/userService'

const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp)$/i

function validateImageFile(file) {
  if (!file) return 'Please choose an image file.'
  if (!ALLOWED_EXT_REGEX.test(file.name) || !ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return 'Only JPG, JPEG, PNG, and WebP images are allowed.'
  }
  if (file.size === 0) {
    return 'The selected image file is empty.'
  }
  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return `Image must be ${MAX_AVATAR_SIZE_MB} MB or smaller.`
  }
  return ''
}

/**
 * Reusable profile picture uploader with client-side validation, instant preview,
 * upload progress bar, replacement, and deletion controls.
 */
export function ImageUpload({
  currentAvatarUrl,
  userName,
  onUpload,
  onRemove,
  isUploading = false,
  isRemoving = false,
  uploadPercent = 0,
}) {
  const inputRef = useRef(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [fileError, setFileError] = useState('')

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl)
      }
    }
  }, [previewUrl])

  const clearSelection = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setPreviewUrl('')
    setSelectedFile(null)
    setFileError('')
    if (inputRef.current) {
      inputRef.current.value = ''
    }
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const error = validateImageFile(file)
    if (error) {
      clearSelection()
      setFileError(error)
      return
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }

    setFileError('')
    setSelectedFile(file)
    setPreviewUrl(URL.createObjectURL(file))
  }

  const handleUploadClick = async () => {
    if (!selectedFile || isUploading) return
    const ok = await onUpload(selectedFile)
    if (ok) {
      clearSelection()
    }
  }

  const busy = isUploading || isRemoving

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative">
          {previewUrl ? (
            <span className="inline-flex h-24 w-24 overflow-hidden rounded-2xl border-2 border-teal-400 shadow-xs">
              <img
                src={previewUrl}
                alt="Selected profile picture preview"
                className="h-full w-full object-cover"
              />
            </span>
          ) : (
            <ProfileAvatar
              src={currentAvatarUrl}
              name={userName}
              size="xl"
              shape="rounded"
            />
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            aria-label="Choose profile picture"
            className="absolute -bottom-2 -right-2 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-brand-600 shadow-sm transition-colors hover:bg-brand-50 disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
          </button>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          className="hidden"
          onChange={handleFileChange}
        />

        <div className="flex-1 space-y-2 text-center sm:text-left">
          <p className="text-sm font-semibold text-slate-900">Profile Picture</p>
          <p className="text-xs text-slate-500">
            JPG, JPEG, PNG, or WebP · Max {MAX_AVATAR_SIZE_MB} MB
          </p>

          <div className="flex flex-wrap justify-center gap-2 pt-1 sm:justify-start">
            {selectedFile ? (
              <>
                <Button
                  type="button"
                  variant="teal"
                  size="sm"
                  disabled={busy}
                  onClick={handleUploadClick}
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Uploading…
                    </>
                  ) : (
                    <>
                      <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                      Save Photo
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={clearSelection}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Cancel
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => inputRef.current?.click()}
                >
                  <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  {currentAvatarUrl ? 'Change Photo' : 'Upload Photo'}
                </Button>
                {currentAvatarUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={busy}
                    onClick={onRemove}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    {isRemoving ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Remove
                  </Button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {isUploading && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs font-medium text-slate-600">
            <span>Uploading image…</span>
            <span className="tabular-nums">{uploadPercent}%</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-brand-600 to-teal-500 transition-all duration-200"
              style={{ width: `${Math.max(uploadPercent, 10)}%` }}
            />
          </div>
        </div>
      )}

      {fileError && <Alert variant="error" title={fileError} />}
    </div>
  )
}
