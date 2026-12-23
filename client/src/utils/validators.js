const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const HAS_LETTER = /[A-Za-z]/
const HAS_NUMBER = /\d/

export const PUBLIC_ROLES = [
  { value: 'patient', label: 'Patient' },
  { value: 'doctor', label: 'Doctor' },
]

/**
 * Validates login form fields client-side before sending the API request.
 * Returns a map of fieldName -> errorMessage.
 */
export function validateLoginForm({ email, password }) {
  const errors = {}
  const trimmedEmail = (email || '').trim()

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  }

  return errors
}

/**
 * Validates registration form fields to match backend constraints.
 * Returns a map of fieldName -> errorMessage.
 */
export function validateRegisterForm({ name, email, password, confirmPassword, role }) {
  const errors = {}
  const trimmedName = (name || '').trim()
  const trimmedEmail = (email || '').trim()

  if (!trimmedName) {
    errors.name = 'Full name is required.'
  } else if (trimmedName.length < 2) {
    errors.name = 'Name must be at least 2 characters.'
  } else if (trimmedName.length > 100) {
    errors.name = 'Name cannot exceed 100 characters.'
  }

  if (!trimmedEmail) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (password.length > 128) {
    errors.password = 'Password cannot exceed 128 characters.'
  } else if (!HAS_LETTER.test(password) || !HAS_NUMBER.test(password)) {
    errors.password = 'Password must include at least one letter and one number.'
  }

  if (confirmPassword !== undefined) {
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password.'
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }
  }

  const allowedValues = PUBLIC_ROLES.map((item) => item.value)
  if (!allowedValues.includes(role)) {
    errors.role = 'Please select a valid account type.'
  }

  return errors
}
