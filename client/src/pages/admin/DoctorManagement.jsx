import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  Loader2,
  Search,
  ShieldAlert,
  UserCheck,
  UserX,
  X,
  XCircle,
} from 'lucide-react'
import { Alert, Badge, Button, Card } from '@/components/ui'
import {
  listAdminDoctorsRequest,
  updateAdminDoctorVerificationRequest,
  updateAdminUserStatusRequest,
} from '@/services/adminService'
import { extractApiError } from '@/services/apiClient'

const VERIFICATION_BADGE = {
  verified: { label: 'Verified', tone: 'teal' },
  pending: { label: 'Pending Review', tone: 'blue' },
  rejected: { label: 'Rejected', tone: 'neutral' },
}

export function DoctorManagement() {
  const [doctors, setDoctors] = useState([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 })
  const [isLoading, setIsLoading] = useState(false)
  const [apiError, setApiError] = useState(null)
  const [feedback, setFeedback] = useState('')

  const [rejectTarget, setRejectTarget] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')
  const [reviewDoctor, setReviewDoctor] = useState(null)
  const [busyId, setBusyId] = useState(null)

  const fetchDoctors = useCallback(async (targetPage = 1) => {
    setIsLoading(true)
    setApiError(null)
    try {
      const response = await listAdminDoctorsRequest({
        search,
        status: statusFilter,
        page: targetPage,
        limit: 12,
      })
      setDoctors(response?.data?.doctors || [])
      setPagination(response?.data?.pagination || { total: 0, totalPages: 1 })
      setPage(targetPage)
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to load doctors.'))
    } finally {
      setIsLoading(false)
    }
  }, [search, statusFilter])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDoctors(1)
    }, search ? 300 : 0)
    return () => clearTimeout(timer)
  }, [search, statusFilter, fetchDoctors])

  const handleVerification = async (doctor, status, reason = '') => {
    setBusyId(doctor.id)
    setApiError(null)
    setFeedback('')
    try {
      const response = await updateAdminDoctorVerificationRequest(doctor.id, {
        status,
        rejectionReason: reason,
      })
      const updated = response?.data?.doctor
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctor.id ? { ...d, ...updated, verificationStatus: status } : d
        )
      )
      setFeedback(response?.message || `Doctor marked as ${status}.`)
      setRejectTarget(null)
      setRejectionReason('')
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to update verification status.'))
    } finally {
      setBusyId(null)
    }
  }

  const handleToggleAccount = async (doctor) => {
    const linkedUser = doctor.userId
    if (!linkedUser?._id && !linkedUser?.id) return
    const targetUserId = linkedUser.id || linkedUser._id
    const nextActive = !linkedUser.isActive

    setBusyId(doctor.id)
    setApiError(null)
    setFeedback('')
    try {
      await updateAdminUserStatusRequest(targetUserId, nextActive)
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === doctor.id
            ? { ...d, userId: { ...d.userId, isActive: nextActive } }
            : d
        )
      )
      setFeedback(
        nextActive ? 'Doctor account activated.' : 'Doctor account deactivated.'
      )
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to update doctor account status.'))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search doctors by name or specialization…"
              className="block w-full rounded-lg border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by verification status"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:col-span-4"
          >
            <option value="">All verification statuses</option>
            <option value="pending">Pending review</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </Card>

      {feedback && <Alert variant="success" title={feedback} />}
      {apiError && <Alert variant="error" title={apiError.message} details={apiError.details} />}

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
          Loading doctors…
        </div>
      ) : doctors.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">
          No doctor profiles found matching your filters.
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {doctors.map((doctor) => {
            const vStatus =
              doctor.verificationStatus || (doctor.isVerified ? 'verified' : 'pending')
            const badge = VERIFICATION_BADGE[vStatus] || VERIFICATION_BADGE.pending
            const isAccountActive = doctor.userId?.isActive !== false
            const isBusy = busyId === doctor.id

            return (
              <Card key={doctor.id} className="flex flex-col gap-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {doctor.name}
                      </h3>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      {!isAccountActive && <Badge tone="neutral">Account Inactive</Badge>}
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-brand-700">
                      {doctor.specialization}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {doctor.userId?.email} · {doctor.experienceYears || 0} yrs exp
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setReviewDoctor(doctor)}
                  >
                    Review
                  </Button>
                </div>

                {vStatus === 'rejected' && doctor.rejectionReason && (
                  <p className="rounded-lg border border-rose-100 bg-rose-50/70 px-3 py-2 text-xs text-rose-700">
                    <strong>Rejection reason:</strong> {doctor.rejectionReason}
                  </p>
                )}

                <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {vStatus !== 'verified' && (
                    <Button
                      variant="teal"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleVerification(doctor, 'verified')}
                    >
                      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Verify
                    </Button>
                  )}
                  {vStatus !== 'rejected' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => {
                        setRejectTarget(doctor)
                        setRejectionReason(doctor.rejectionReason || '')
                      }}
                      className="text-rose-600 hover:border-rose-200 hover:bg-rose-50"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      Reject
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => handleToggleAccount(doctor)}
                  >
                    {isAccountActive ? (
                      <>
                        <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                        Deactivate Account
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Activate Account
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-slate-600">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => fetchDoctors(page - 1)}
          >
            Previous
          </Button>
          <span>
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

      {/* Reject Reason Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-md p-6 shadow-xl">
            <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <ShieldAlert className="h-5 w-5 text-rose-600" aria-hidden="true" />
              Reject Doctor Application
            </h3>
            <p className="mt-1.5 text-xs text-slate-600">
              Provide a clear reason for rejecting <strong>{rejectTarget.name}</strong>.
              This message will be shared with the doctor via notification.
            </p>
            <textarea
              rows={3}
              maxLength={400}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Missing medical license number or clinic verification details…"
              className="mt-4 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!rejectionReason.trim() || busyId === rejectTarget.id}
                onClick={() =>
                  handleVerification(rejectTarget, 'rejected', rejectionReason.trim())
                }
                className="border-rose-300 bg-rose-600 text-white hover:bg-rose-700"
              >
                Confirm Rejection
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* Profile Review Modal */}
      {reviewDoctor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <Card className="w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Doctor Profile Review
              </h3>
              <button
                type="button"
                onClick={() => setReviewDoctor(null)}
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Name</dt>
                <dd className="font-semibold text-slate-900">{reviewDoctor.name}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Specialization</dt>
                <dd className="text-slate-900">{reviewDoctor.specialization}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Qualifications</dt>
                <dd className="text-slate-900">{reviewDoctor.qualifications || 'Not provided'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Experience</dt>
                <dd className="text-slate-900">{reviewDoctor.experienceYears || 0} years</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Clinic</dt>
                <dd className="text-slate-900">{reviewDoctor.clinicName || 'Not provided'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Fee</dt>
                <dd className="text-slate-900">
                  {reviewDoctor.consultationFee > 0
                    ? `$${reviewDoctor.consultationFee}`
                    : 'Not listed'}
                </dd>
              </div>
              {reviewDoctor.bio && (
                <div className="border-t border-slate-100 pt-2.5">
                  <dt className="mb-1 text-xs font-medium text-slate-500">Bio</dt>
                  <dd className="text-xs leading-relaxed text-slate-700">{reviewDoctor.bio}</dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      )}
    </div>
  )
}
