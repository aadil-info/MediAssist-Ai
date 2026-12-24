import { useCallback, useEffect, useState } from 'react'
import {
  BadgeCheck,
  Calendar,
  CalendarCheck2,
  Check,
  Clock,
  Loader2,
  LogOut,
  Plus,
  Stethoscope,
  Trash2,
  UserRound,
  XCircle,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { BrandLogo, ConfirmLogoutModal } from '@/components/common'
import { DashboardNavbar, StatCard } from '@/components/dashboard'
import { Alert, Badge, Button, Card } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { ProfilePage } from '@/pages/ProfilePage'
import { extractApiError } from '@/services/apiClient'
import {
  listDoctorAppointmentsRequest,
  updateAppointmentStatusRequest,
} from '@/services/appointmentService'
import {
  createDoctorProfileRequest,
  getMyDoctorProfileRequest,
  updateDoctorAvailabilityRequest,
  updateDoctorProfileRequest,
} from '@/services/doctorService'
import { cn } from '@/utils/cn'
import { DAY_NAMES, ROUTES } from '@/utils/constants'

const DOCTOR_TABS = [
  { id: 'appointments', label: 'Appointments', icon: CalendarCheck2 },
  { id: 'availability', label: 'Availability', icon: Clock },
  { id: 'profile', label: 'My Profile', icon: UserRound },
]

const EMPTY_PROFILE = {
  name: '',
  specialization: '',
  qualifications: '',
  experienceYears: 0,
  consultationFee: 0,
  clinicName: '',
  clinicAddress: '',
  languages: 'English',
  bio: '',
}

const DEFAULT_WINDOW = {
  dayOfWeek: 1,
  startTime: '09:00',
  endTime: '17:00',
  slotDurationMinutes: 30,
}

/**
 * Dedicated Doctor Dashboard restricted to authenticated doctor accounts.
 * Lets doctors manage their own profile, weekly availability, and own appointments.
 */
export function DoctorDashboard() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('appointments')
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)
  const [doctor, setDoctor] = useState(null)
  const [profileForm, setProfileForm] = useState(EMPTY_PROFILE)
  const [availability, setAvailability] = useState([])
  const [appointments, setAppointments] = useState([])

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [busyApptId, setBusyApptId] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [apiError, setApiError] = useState(null)

  const populateForm = useCallback((doc, fallbackName = '') => {
    if (!doc) {
      setProfileForm({ ...EMPTY_PROFILE, name: fallbackName })
      setAvailability([])
      return
    }
    setProfileForm({
      name: doc.name || fallbackName,
      specialization: doc.specialization || '',
      qualifications: doc.qualifications || '',
      experienceYears: doc.experienceYears ?? 0,
      consultationFee: doc.consultationFee ?? 0,
      clinicName: doc.clinicName || '',
      clinicAddress: doc.clinicAddress || '',
      languages: Array.isArray(doc.languages) ? doc.languages.join(', ') : 'English',
      bio: doc.bio || '',
    })
    setAvailability(Array.isArray(doc.availability) ? doc.availability : [])
  }, [])

  const loadAppointments = useCallback(async () => {
    try {
      const response = await listDoctorAppointmentsRequest({ page: 1, limit: 50 })
      setAppointments(response?.data?.appointments || [])
    } catch {
      setAppointments([])
    }
  }, [])

  useEffect(() => {
    let isMounted = true
    const init = async () => {
      try {
        const res = await getMyDoctorProfileRequest()
        if (!isMounted) return
        const doc = res?.data?.doctor || null
        setDoctor(doc)
        populateForm(doc, user?.name || '')
        if (doc) {
          await loadAppointments()
        } else {
          setActiveTab('profile')
        }
      } catch (error) {
        if (!isMounted) return
        setApiError(extractApiError(error, 'Failed to load doctor dashboard.'))
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    init()
    return () => {
      isMounted = false
    }
  }, [populateForm, loadAppointments, user?.name])

  const handleSaveProfile = async (event) => {
    event.preventDefault()
    setApiError(null)
    setFeedback(null)
    setIsSaving(true)

    const payload = {
      name: profileForm.name.trim(),
      specialization: profileForm.specialization.trim(),
      qualifications: profileForm.qualifications.trim(),
      experienceYears: Number(profileForm.experienceYears) || 0,
      consultationFee: Number(profileForm.consultationFee) || 0,
      clinicName: profileForm.clinicName.trim(),
      clinicAddress: profileForm.clinicAddress.trim(),
      languages: profileForm.languages
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean),
      bio: profileForm.bio.trim(),
    }

    try {
      const response = doctor
        ? await updateDoctorProfileRequest(payload)
        : await createDoctorProfileRequest(payload)
      const saved = response?.data?.doctor
      setDoctor(saved)
      populateForm(saved, user?.name || '')
      setFeedback(response?.message || 'Profile saved successfully.')
      if (!doctor) {
        await loadAppointments()
      }
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to save profile.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleSaveAvailability = async () => {
    setApiError(null)
    setFeedback(null)
    setIsSaving(true)
    try {
      const response = await updateDoctorAvailabilityRequest(availability)
      setDoctor(response?.data?.doctor)
      setAvailability(response?.data?.doctor?.availability || [])
      setFeedback('Availability schedule saved.')
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to update availability.'))
    } finally {
      setIsSaving(false)
    }
  }

  const handleStatusChange = async (id, status) => {
    setBusyApptId(id)
    setApiError(null)
    setFeedback(null)
    try {
      const response = await updateAppointmentStatusRequest(id, { status })
      const updated = response?.data?.appointment
      setAppointments((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...updated } : item))
      )
      setFeedback(`Appointment marked as ${status}.`)
    } catch (error) {
      setApiError(extractApiError(error, 'Unable to update appointment status.'))
    } finally {
      setBusyApptId(null)
    }
  }

  const handleRequestLogout = () => {
    setLogoutModalOpen(true)
  }

  const handleConfirmLogout = () => {
    setLogoutModalOpen(false)
    logout()
    navigate(ROUTES.LOGIN, { replace: true })
  }

  const scheduledCount = appointments.filter((a) => a.status === 'scheduled').length
  const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length
  const completedCount = appointments.filter((a) => a.status === 'completed').length

  return (
    <div className="min-h-screen bg-slate-50/70 text-slate-900">
      <div className="flex min-h-screen flex-col">
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <Badge tone="blue" className="hidden sm:inline-flex">
              Doctor Portal
            </Badge>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRequestLogout}
            className="sm:hidden"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </Button>
        </div>

        <DashboardNavbar
          title={doctor ? doctor.name : user?.name || 'Doctor Dashboard'}
          subtitle={
            doctor
              ? `${doctor.specialization} · ${doctor.isVerified ? 'Verified' : 'Pending Verification'}`
              : 'Complete your profile to accept appointments'
          }
          user={user}
          onOpenSidebar={() => {}}
          onLogout={handleRequestLogout}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 sm:p-6 lg:p-8">
          {/* Verification notice */}
          {doctor && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              {doctor.isVerified ? (
                <Badge tone="teal">
                  <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Verified by Admin
                </Badge>
              ) : (
                <Alert variant="warning" title="Verification Pending" className="w-full">
                  Your profile is visible with an <strong>Unverified</strong> badge until an
                  administrator verifies your credentials.
                </Alert>
              )}
            </div>
          )}

          {/* KPI stats */}
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Pending Confirmation" value={scheduledCount} icon={Calendar} accent="blue" />
            <StatCard label="Confirmed Visits" value={confirmedCount} icon={CalendarCheck2} accent="teal" />
            <StatCard label="Completed Visits" value={completedCount} icon={Stethoscope} accent="sky" />
          </div>

          {/* Navigation tabs */}
          <div className="flex flex-wrap gap-2 border-b border-slate-200/80 pb-3">
            {DOCTOR_TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id)
                    setFeedback(null)
                    setApiError(null)
                  }}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {tab.label}
                </button>
              )
            })}
          </div>

          {feedback && <Alert variant="success" title={feedback} />}
          {apiError && (
            <Alert variant="error" title={apiError.message} details={apiError.details} />
          )}

          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-teal-600" aria-hidden="true" />
              Loading your dashboard…
            </div>
          ) : activeTab === 'appointments' ? (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Patient Appointments
              </h2>
              {appointments.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-10 text-center text-sm text-slate-500">
                  No appointments scheduled yet. Make sure your profile and weekly availability are saved.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {appointments.map((appt) => {
                    const isBusy = busyApptId === appt.id
                    return (
                      <div
                        key={appt.id}
                        className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900">
                              {appt.patientId?.name || 'Patient'}
                            </p>
                            <Badge tone={appt.status === 'confirmed' ? 'teal' : 'blue'} className="capitalize">
                              {appt.status}
                            </Badge>
                          </div>
                          <p className="mt-1 text-xs text-slate-600">
                            {appt.date} · {appt.startTime} – {appt.endTime} UTC ·{' '}
                            <span className="capitalize">{appt.visitType}</span>
                          </p>
                          {appt.reason && (
                            <p className="mt-1 text-xs text-slate-500">Reason: {appt.reason}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {appt.status === 'scheduled' && (
                            <Button
                              variant="teal"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleStatusChange(appt.id, 'confirmed')}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Confirm
                            </Button>
                          )}
                          {(appt.status === 'scheduled' || appt.status === 'confirmed') && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(appt.id, 'completed')}
                              >
                                Complete
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(appt.id, 'cancelled')}
                                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Card>
          ) : activeTab === 'availability' ? (
            <Card className="space-y-5 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Weekly Availability (UTC)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Define recurring time windows. Patients can only book open future slots.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAvailability((prev) => [...prev, { ...DEFAULT_WINDOW }])}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Window
                </Button>
              </div>

              {!doctor && (
                <Alert variant="info" title="Create profile first">
                  Save your doctor profile under the My Profile tab before configuring availability.
                </Alert>
              )}

              {availability.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-8 text-center text-sm text-slate-500">
                  No availability windows configured yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {availability.map((win, idx) => (
                    <div
                      key={idx}
                      className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 sm:grid-cols-5 sm:items-center"
                    >
                      <select
                        value={win.dayOfWeek}
                        onChange={(e) =>
                          setAvailability((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, dayOfWeek: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      >
                        {DAY_NAMES.map((day, dIdx) => (
                          <option key={day} value={dIdx}>
                            {day}
                          </option>
                        ))}
                      </select>

                      <input
                        type="time"
                        value={win.startTime}
                        onChange={(e) =>
                          setAvailability((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, startTime: e.target.value } : item
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      />

                      <input
                        type="time"
                        value={win.endTime}
                        onChange={(e) =>
                          setAvailability((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, endTime: e.target.value } : item
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      />

                      <select
                        value={win.slotDurationMinutes}
                        onChange={(e) =>
                          setAvailability((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, slotDurationMinutes: Number(e.target.value) }
                                : item
                            )
                          )
                        }
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                      >
                        {[15, 20, 30, 45, 60].map((m) => (
                          <option key={m} value={m}>
                            {m} min slots
                          </option>
                        ))}
                      </select>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setAvailability((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="justify-self-end text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end">
                <Button
                  variant="teal"
                  size="md"
                  disabled={isSaving || !doctor}
                  onClick={handleSaveAvailability}
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Saving…
                    </>
                  ) : (
                    'Save Availability'
                  )}
                </Button>
              </div>
            </Card>
          ) : doctor ? (
            <ProfilePage
              onDoctorProfileUpdated={(updatedDoc) => {
                setDoctor(updatedDoc)
                populateForm(updatedDoc, user?.name || '')
              }}
            />
          ) : (
            <Card className="p-6">
              <div className="mb-5 flex items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-slate-900">
                  Create Doctor Profile
                </h2>
                <Badge tone="blue">Step 1</Badge>
              </div>
              <form onSubmit={handleSaveProfile} className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="doc-name" className="block text-sm font-medium text-slate-700">
                    Display Name
                  </label>
                  <input
                    id="doc-name"
                    placeholder="Enter your full name"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                    required
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="doc-spec" className="block text-sm font-medium text-slate-700">
                    Specialization
                  </label>
                  <input
                    id="doc-spec"
                    placeholder="Enter your specialization"
                    value={profileForm.specialization}
                    onChange={(e) => setProfileForm((p) => ({ ...p, specialization: e.target.value }))}
                    required
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="doc-qual" className="block text-sm font-medium text-slate-700">
                    Qualifications
                  </label>
                  <input
                    id="doc-qual"
                    placeholder="Enter your qualifications (e.g. MBBS, MD)"
                    value={profileForm.qualifications}
                    onChange={(e) => setProfileForm((p) => ({ ...p, qualifications: e.target.value }))}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="doc-exp" className="block text-sm font-medium text-slate-700">
                    Years of Experience
                  </label>
                  <input
                    id="doc-exp"
                    type="number"
                    min={0}
                    max={70}
                    value={profileForm.experienceYears}
                    onChange={(e) => setProfileForm((p) => ({ ...p, experienceYears: e.target.value }))}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="doc-fee" className="block text-sm font-medium text-slate-700">
                    Consultation Fee ($)
                  </label>
                  <input
                    id="doc-fee"
                    type="number"
                    min={0}
                    value={profileForm.consultationFee}
                    onChange={(e) => setProfileForm((p) => ({ ...p, consultationFee: e.target.value }))}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="doc-lang" className="block text-sm font-medium text-slate-700">
                    Languages
                  </label>
                  <input
                    id="doc-lang"
                    placeholder="Enter languages separated by commas"
                    value={profileForm.languages}
                    onChange={(e) => setProfileForm((p) => ({ ...p, languages: e.target.value }))}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="doc-clinic" className="block text-sm font-medium text-slate-700">
                    Clinic Name
                  </label>
                  <input
                    id="doc-clinic"
                    placeholder="Enter clinic name"
                    value={profileForm.clinicName}
                    onChange={(e) => setProfileForm((p) => ({ ...p, clinicName: e.target.value }))}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="doc-address" className="block text-sm font-medium text-slate-700">
                    Clinic Address
                  </label>
                  <input
                    id="doc-address"
                    placeholder="Enter clinic address"
                    value={profileForm.clinicAddress}
                    onChange={(e) => setProfileForm((p) => ({ ...p, clinicAddress: e.target.value }))}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="doc-bio" className="block text-sm font-medium text-slate-700">
                    Professional Bio
                  </label>
                  <textarea
                    id="doc-bio"
                    rows={3}
                    maxLength={1000}
                    placeholder="Write a brief professional bio"
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
                  />
                </div>
                <div className="flex justify-end sm:col-span-2">
                  <Button type="submit" variant="primary" size="md" disabled={isSaving}>
                    {isSaving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Saving…
                      </>
                    ) : (
                      'Create Profile'
                    )}
                  </Button>
                </div>
              </form>
            </Card>
          )}
        </main>
      </div>

      <ConfirmLogoutModal
        isOpen={logoutModalOpen}
        onCancel={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  )
}
