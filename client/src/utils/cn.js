/**
 * Joins truthy class name strings into a single space-separated string.
 * Useful for composing conditional Tailwind utility classes in reusable components.
 *
 * @param {...(string|false|null|undefined)} classes
 * @returns {string}
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ')
}
