import { Calendar, Clock, Stethoscope, Video } from 'lucide-react'
import { Badge, Card } from '@/components/ui'
import { cn } from '@/utils/cn'

const STATUS_TONE_MAP = {
  confirmed: 'teal',
  scheduled: 'blue',
  pending: 'sky',
  completed: 'neutral',
  cancelled: 'neutral',
}

/**
 * Reusable card for displaying a single appointment record once backend data is available.
 *
 * @param {{
 *   doctorName: string,
 *   specialty?: string,
 *   date: string,
 *   time: string,
 *   visitType?: string,
 *   status?: string,
 *   className?: string,
 * }} props
 */
export function AppointmentCard({
  doctorName,
  specialty,
  date,
  time,
  visitType = 'In-person',
  status = 'scheduled',
  className,
}) {
  const tone = STATUS_TONE_MAP[status.toLowerCase()] || 'blue'

  return (
    <Card
      interactive
      className={cn(
        'flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between',
        className
      )}
    >
      <div className="flex items-start gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-200/70">
          <Stethoscope className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-slate-900 sm:text-base">
            {doctorName}
          </h3>
          {specialty && (
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{specialty}</p>
          )}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {date}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              {time}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Video className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {visitType}
            </span>
          </div>
        </div>
      </div>

      <Badge tone={tone} className="self-start capitalize sm:self-center">
        {status}
      </Badge>
    </Card>
  )
}
