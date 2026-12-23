const TOKEN_STORAGE_KEY = 'mediassist_auth_token'

/**
 * Manages only the session JWT token in sessionStorage (cleared when the browser tab closes).
 * Never store passwords or sensitive medical information in browser storage.
 */
export function getStoredToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
    }
  } catch {
    // Ignore storage quota/privacy mode failures safely
  }
}

export function clearStoredToken() {
  try {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage access failures safely
  }
}
