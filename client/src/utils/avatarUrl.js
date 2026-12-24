import { API_BASE_URL } from '@/services/apiClient'

/**
 * Resolves a stored avatar URL into a browser-loadable URL.
 * Passes full HTTPS URLs (e.g., ImageKit) through unchanged and prefixes
 * relative /api/users/avatars/... paths with the configured backend origin.
 */
export function resolveAvatarUrl(avatarUrl) {
  if (!avatarUrl || typeof avatarUrl !== 'string') return ''
  const trimmed = avatarUrl.trim()
  if (!trimmed) return ''

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }

  const origin = API_BASE_URL.replace(/\/api\/?$/, '')
  return trimmed.startsWith('/') ? `${origin}${trimmed}` : `${origin}/${trimmed}`
}
