import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  Building2,
  Clock,
  Loader2,
  Search,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { DoctorProfile } from '@/pages/DoctorProfile'
import { extractApiError } from '@/services/apiClient'
import {
  listDoctorsRequest,
  listSpecializationsRequest,
} from '@/services/doctorService'
import { getInitials } from '@/utils/dashboardData'

/**
 * Doctor discovery page with live search, specialization filter, verified-only filter,
 * pagination, honest verification badges, and embedded DoctorProfile + AppointmentBooking view.
 */
export function FindDoctors({ onAppointmentBooked }) {
  const [doctors, setDoctors] = useState([])
  const [specializations, setSpecializations] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedSpec, setSelectedSpec] = useState('')
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 })
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [selectedDoctor, setSelectedDoctor] = useState(null)

  useEffect(() => {
    let isMounted = true
    const loadSpecs = async () => {
      try {
        const response = await listSpecializationsRequest()
        if (isMounted) {
          setSpecializations(response?.data?.specializations || [])
        }
      } catch {
        // Non-critical filter list
      }
    }
    loadSpecs()
    return () => {
      isMounted = false
    }
  }, [])

  const fetchDoctors = useCallback(async (targetPage = 1) => {
    setIsLoading(true)
    setApiError(null)
    try {
      const response = await listDoctorsRequest({
        search: searchQuery,
        specialization: selectedSpec,
        verified: verifiedOnly ? 'true' : '',
        page: targetPage,
        limit: 9,
      })
      setDoctors(response?.data?.doctors || [])
      setPagination(response?.data?.pagination || { totalPages: 1, total: 0 })
      setPage(targetPage)
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to load doctors right now.'))
    } finally {
      setIsLoading(false)
    }
  }, [searchQuery, selectedSpec, verifiedOnly])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDoctors(1)
    }, searchQuery ? 300 : 0)
    return () => clearTimeout(timer)
  }, [searchQuery, selectedSpec, verifiedOnly, fetchDoctors])

  if (selectedDoctor) {
    return (
      <DoctorProfile
        doctor={selectedDoctor}
        onBack={() => setSelectedDoctor(null)}
        onAppointmentBooked={onAppointmentBooked}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <Card className="p-5 sm:p-6">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label
              htmlFor="doctor-search"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Search by name or specialization
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="doctor-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search doctors by name or specialization"
                className="block w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="doctor-specialization"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
            >
              Specialization
            </label>
            <select
              id="doctor-specialization"
              value={selectedSpec}
              onChange={(e) => setSelectedSpec(e.target.value)}
              className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              <option value="">All specializations</option>
              {specializations.map((spec) => (
                <option key={spec} value={spec}>
                  {spec}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center md:col-span-3 md:pb-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-4 w-4 cursor-pointer accent-teal-600"
              />
              Verified only
            </label>
          </div>
        </div>
      </Card>

      {apiError && (
        <Alert variant="error" title={apiError.message} details={apiError.details} />
      )}

      {/* Results */}
      {isLoading ? (
        <div className="flex items-center justify-center gap-2.5 py-16 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
          Loading doctors…
        </div>
      ) : doctors.length === 0 ? (
        <Card className="p-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Stethoscope className="h-6 w-6" aria-hidden="true" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-900">
            No doctors found
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            {searchQuery || selectedSpec || verifiedOnly
              ? 'Try adjusting your search query or filters.'
              : 'No doctor profiles have been registered yet. Doctors can create their profile from the Doctor Dashboard.'}
          </p>
        </Card>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{doctors.length}</strong> of{' '}
              <strong className="text-slate-800">{pagination.total}</strong> doctors
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {doctors.map((doctor) => (
              <Card key={doctor.id} interactive className="flex h-full flex-col gap-4 p-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-sm font-bold text-white shadow-xs">
                    {getInitials(doctor.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-semibold text-slate-900">
                      {doctor.name}
                    </h3>
                    <p className="truncate text-xs font-medium text-brand-700">
                      {doctor.specialization}
                    </p>
                    <div className="mt-1.5">
                      {doctor.isVerified ? (
                        <Badge tone="teal" className="text-[10px]">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          Verified
                        </Badge>
                      ) : (
                        <Badge tone="neutral" className="text-[10px]">
                          <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                          Unverified
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600">
                  {doctor.clinicName && (
                    <p className="inline-flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {doctor.clinicName}
                    </p>
                  )}
                  <p className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                    {doctor.experienceYears || 0} yrs experience
                    {doctor.consultationFee > 0 ? ` · $${doctor.consultationFee}` : ''}
                  </p>
                </div>

                <div className="mt-auto pt-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setSelectedDoctor(doctor)}
                    className="w-full"
                  >
                    View Profile & Book
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => fetchDoctors(page - 1)}
              >
                Previous
              </Button>
              <span className="text-xs font-medium text-slate-600">
                Page {page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => fetchDoctors(page + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
