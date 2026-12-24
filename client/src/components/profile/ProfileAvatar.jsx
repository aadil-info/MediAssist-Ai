import { useState } from 'react'
import { resolveAvatarUrl } from '@/utils/avatarUrl'
import { cn } from '@/utils/cn'
import { getInitials } from '@/utils/dashboardData'

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-20 w-20 text-xl',
  xl: 'h-24 w-24 text-2xl',
}

/**
 * Reusable user avatar component displaying the uploaded profile picture
 * with automatic fallback to gradient initials if absent or broken.
 */
export function ProfileAvatar({
  src,
  name = '',
  size = 'md',
  shape = 'circle',
  className,
}) {
  const [failedSrc, setFailedSrc] = useState('')
  const resolvedSrc = resolveAvatarUrl(src)
  const showImage = Boolean(resolvedSrc && failedSrc !== resolvedSrc)
  const initials = getInitials(name)

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden font-bold text-white shadow-xs',
        'bg-gradient-to-br from-brand-600 to-teal-500',
        shape === 'rounded' ? 'rounded-2xl' : 'rounded-full',
        SIZE_CLASSES[size] || SIZE_CLASSES.md,
        className
      )}
    >
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={name ? `${name}'s profile picture` : 'Profile picture'}
          onError={() => setFailedSrc(resolvedSrc)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials}</span>
      )}
    </span>
  )
}
