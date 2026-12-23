import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  Clock,
  Globe,
  GraduationCap,
  MapPin,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react'
import { Badge, Button, Card } from '@/components/ui'
import { AppointmentBooking } from '@/pages/AppointmentBooking'
import { DAY_NAMES } from '@/utils/constants'
import { getInitials } from '@/utils/dashboardData'

/**
 * Displays a doctor's full profile, genuine verification status, weekly availability,
 * and embeds the AppointmentBooking slot picker.
 */
export function DoctorProfile({ doctor, onBack, onAppointmentBooked }) {
  if (!doctor) return null

  const availability = Array.isArray(doctor.availability) ? doctor.availability : []

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Doctors
      </Button>

      <Card className="p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-teal-500 text-xl font-bold text-white shadow-xs">
              {getInitials(doctor.name)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                  {doctor.name}
                </h2>
                {doctor.isVerified ? (
                  <Badge tone="teal">
                    <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Verified
                  </Badge>
                ) : (
                  <Badge tone="neutral">
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    Pending Verification
                  </Badge>
                )}
              </div>

              <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700">
                <Stethoscope className="h-4 w-4" aria-hidden="true" />
                {doctor.specialization}
              </p>

              {doctor.qualifications && (
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-slate-600 sm:block">
                  <GraduationCap className="mr-1.5 inline h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {doctor.qualifications}
                </p>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-brand-100 bg-brand-50/50 px-5 py-3 text-left sm:text-right">
            <p className="text-xs font-medium text-slate-500">Consultation Fee</p>
            <p className="mt-0.5 text-2xl font-bold text-slate-900">
              {doctor.consultationFee > 0 ? `$${doctor.consultationFee}` : 'Not listed'}
            </p>
          </div>
        </div>

        {doctor.bio && (
          <p className="mt-6 border-t border-slate-100 pt-5 text-sm leading-relaxed text-slate-700">
            {doctor.bio}
          </p>
        )}

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
            <div>
              <p className="text-xs text-slate-500">Experience</p>
              <p className="font-medium text-slate-900">
                {doctor.experienceYears || 0} years
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <div>
              <p className="text-xs text-slate-500">Clinic</p>
              <p className="font-medium text-slate-900">
                {doctor.clinicName || 'Not specified'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <div>
              <p className="text-xs text-slate-500">Address</p>
              <p className="font-medium text-slate-900">
                {doctor.clinicAddress || 'Not specified'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Globe className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
            <div>
              <p className="text-xs text-slate-500">Languages</p>
              <p className="font-medium text-slate-900">
                {Array.isArray(doctor.languages) && doctor.languages.length > 0
                  ? doctor.languages.join(', ')
                  : 'English'}
              </p>
            </div>
          </div>
        </div>

        {/* Weekly availability summary */}
        {availability.length > 0 && (
          <div className="mt-6 border-t border-slate-100 pt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Weekly Availability (UTC)
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {availability.map((win, idx) => (
                <Badge key={`${win.dayOfWeek}-${win.startTime}-${idx}`} tone="blue">
                  {DAY_NAMES[win.dayOfWeek]}: {win.startTime}–{win.endTime}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </Card>

      <AppointmentBooking doctor={doctor} onBooked={onAppointmentBooked} />
    </div>
  )
}
