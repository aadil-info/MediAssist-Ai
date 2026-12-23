import { Badge } from '@/components/ui'
import { cn } from '@/utils/cn'

/**
 * Standardized heading block for landing page sections.
 */
export function SectionHeading({
  eyebrow,
  eyebrowTone = 'blue',
  title,
  description,
  align = 'center',
  className,
}) {
  const isCentered = align === 'center'

  return (
    <div
      className={cn(
        'flex flex-col gap-3',
        isCentered
          ? 'mx-auto max-w-2xl items-center text-center'
          : 'max-w-2xl items-start text-left',
        className
      )}
    >
      {eyebrow && <Badge tone={eyebrowTone}>{eyebrow}</Badge>}
      <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h2>
      {description && (
        <p className="text-base leading-relaxed text-slate-600 sm:text-lg">
          {description}
        </p>
      )}
    </div>
  )
}
