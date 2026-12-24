import { useState } from 'react'
import {
  BadgeCheck,
  Loader2,
  Pencil,
  ShieldAlert,
  X,
} from 'lucide-react'
import { Alert, Badge, Button, Input, Select } from '@/components/ui'

const GENDER_OPTIONS = [
  { value: '', label: 'Select gender' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
]

const PHONE_REGEX = /^[+\d][\d\s\-()]{5,24}$/

function buildFormState(user, doctorProfile) {
  return {
    name: user?.name || '',
    phone: user?.phone || '',
    age: user?.age ?? '',
    gender: user?.gender || '',
    address: user?.address || '',
    // Doctor-only fields
    specialization: doctorProfile?.specialization || '',
    qualifications: doctorProfile?.qualifications || '',
    experienceYears: doctorProfile?.experienceYears ?? 0,
    consultationFee: doctorProfile?.consultationFee ?? 0,
    clinicName: doctorProfile?.clinicName || '',
    clinicAddress: doctorProfile?.clinicAddress || '',
    languages: Array.isArray(doctorProfile?.languages)
      ? doctorProfile.languages.join(', ')
      : 'English',
    bio: doctorProfile?.bio || '',
  }
}

function validateForm(form, isDoctor) {
  const errors = {}
  if (!form.name.trim() || form.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters.'
  }
  if (form.phone.trim() && !PHONE_REGEX.test(form.phone.trim())) {
    errors.phone = 'Enter a valid phone number.'
  }
  if (form.age !== '' && form.age !== null) {
    const n = Number(form.age)
    if (!Number.isInteger(n) || n < 0 || n > 120) {
      errors.age = 'Age must be a whole number between 0 and 120.'
    }
  }
  if (form.address.trim().length > 250) {
    errors.address = 'Address cannot exceed 250 characters.'
  }

  if (isDoctor && form.specialization.trim().length > 0 && form.specialization.trim().length < 2) {
    errors.specialization = 'Specialization must be at least 2 characters.'
  }
  return errors
}

/**
 * Reusable profile view/edit form for both Patient and Doctor accounts.
 * Patients only see personal fields; Doctors also see professional/clinic fields
 * with a read-only verification badge.
 */
export function ProfileForm({
  user,
  doctorProfile,
  onSave,
  isSaving = false,
}) {
  const isDoctor = user?.role === 'doctor'
  const [isEditing, setIsEditing] = useState(false)
  const [form, setForm] = useState(() => buildFormState(user, doctorProfile))
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState(null)

  const handleStartEdit = () => {
    setForm(buildFormState(user, doctorProfile))
    setErrors({})
    setApiError(null)
    setIsEditing(true)
  }

  const handleCancel = () => {
    setForm(buildFormState(user, doctorProfile))
    setErrors({})
    setApiError(null)
    setIsEditing(false)
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }))
    }
    if (apiError) {
      setApiError(null)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateForm(form, isDoctor)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      return
    }

    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      age: form.age === '' ? null : Number(form.age),
      gender: form.gender,
      address: form.address.trim(),
    }

    if (isDoctor) {
      if (form.specialization.trim()) {
        payload.specialization = form.specialization.trim()
      }
      payload.qualifications = form.qualifications.trim()
      payload.experienceYears = Number(form.experienceYears) || 0
      payload.consultationFee = Number(form.consultationFee) || 0
      payload.clinicName = form.clinicName.trim()
      payload.clinicAddress = form.clinicAddress.trim()
      payload.languages = form.languages
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean)
      payload.bio = form.bio.trim()
    }

    try {
      await onSave(payload)
      setIsEditing(false)
    } catch (error) {
      setApiError(error)
    }
  }

  const vStatus =
    doctorProfile?.verificationStatus ||
    (doctorProfile?.isVerified ? 'verified' : 'pending')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Personal Information
          </h3>
          <p className="text-xs text-slate-500">
            Email and role cannot be changed.
          </p>
        </div>

        {!isEditing && (
          <Button type="button" variant="outline" size="sm" onClick={handleStartEdit}>
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Profile
          </Button>
        )}
      </div>

      {isDoctor && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs">
          <span className="font-medium text-slate-600">Verification Status:</span>
          {vStatus === 'verified' ? (
            <Badge tone="teal">
              <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Verified by Admin
            </Badge>
          ) : vStatus === 'rejected' ? (
            <Badge tone="neutral">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              Rejected
            </Badge>
          ) : (
            <Badge tone="blue">
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              Pending Admin Verification
            </Badge>
          )}
          {vStatus === 'rejected' && doctorProfile?.rejectionReason && (
            <span className="text-rose-600">({doctorProfile.rejectionReason})</span>
          )}
        </div>
      )}

      {apiError && (
        <Alert variant="error" title={apiError.message} details={apiError.details} />
      )}

      {!isEditing ? (
        <dl className="grid gap-4 rounded-xl border border-slate-100 bg-slate-50/40 p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Full Name</dt>
            <dd className="mt-0.5 font-semibold text-slate-900">{user?.name || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Email Address</dt>
            <dd className="mt-0.5 truncate font-medium text-slate-900">{user?.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Phone Number</dt>
            <dd className="mt-0.5 font-medium text-slate-900">{user?.phone || 'Not provided'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Age</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {user?.age !== null && user?.age !== undefined ? user.age : 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Gender</dt>
            <dd className="mt-0.5 font-medium capitalize text-slate-900">
              {user?.gender ? user.gender.replace(/_/g, ' ') : 'Not provided'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Address</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {user?.address || 'Not provided'}
            </dd>
          </div>

          {isDoctor && (
            <>
              <div className="border-t border-slate-200/70 pt-3 sm:col-span-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                  Professional & Clinic Details
                </p>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Specialization</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {doctorProfile?.specialization || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Qualifications</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {doctorProfile?.qualifications || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Experience</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {doctorProfile?.experienceYears ?? 0} years
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Consultation Fee</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {doctorProfile?.consultationFee > 0
                    ? `$${doctorProfile.consultationFee}`
                    : 'Not listed'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Clinic Name</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {doctorProfile?.clinicName || 'Not provided'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Clinic Address</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {doctorProfile?.clinicAddress || 'Not provided'}
                </dd>
              </div>
              {doctorProfile?.bio && (
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">Bio</dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-700">
                    {doctorProfile.bio}
                  </dd>
                </div>
              )}
            </>
          )}
        </dl>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="profile-name"
              name="name"
              label="Full name"
              placeholder="Enter your full name"
              value={form.name}
              onChange={handleChange}
              error={errors.name}
              disabled={isSaving}
            />
            <Input
              id="profile-phone"
              name="phone"
              label="Phone number"
              placeholder="Enter your phone number"
              value={form.phone}
              onChange={handleChange}
              error={errors.phone}
              disabled={isSaving}
            />
            <Input
              id="profile-age"
              name="age"
              label="Age"
              type="number"
              placeholder="Enter your age"
              min={0}
              max={120}
              value={form.age}
              onChange={handleChange}
              error={errors.age}
              disabled={isSaving}
            />
            <Select
              id="profile-gender"
              name="gender"
              label="Gender"
              options={GENDER_OPTIONS}
              value={form.gender}
              onChange={handleChange}
              disabled={isSaving}
            />
            <div className="sm:col-span-2">
              <Input
                id="profile-address"
                name="address"
                label="Address"
                placeholder="Enter your address"
                value={form.address}
                onChange={handleChange}
                error={errors.address}
                disabled={isSaving}
              />
            </div>

            {isDoctor && (
              <>
                <div className="border-t border-slate-200/70 pt-3 sm:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">
                    Professional & Clinic Details
                  </p>
                </div>
                <Input
                  id="profile-spec"
                  name="specialization"
                  label="Specialization"
                  placeholder="Enter your specialization"
                  value={form.specialization}
                  onChange={handleChange}
                  error={errors.specialization}
                  disabled={isSaving}
                />
                <Input
                  id="profile-qual"
                  name="qualifications"
                  label="Qualifications"
                  placeholder="Enter your qualifications (e.g. MBBS, MD)"
                  value={form.qualifications}
                  onChange={handleChange}
                  disabled={isSaving}
                />
                <Input
                  id="profile-exp"
                  name="experienceYears"
                  label="Years of experience"
                  type="number"
                  placeholder="Enter years of experience"
                  min={0}
                  max={70}
                  value={form.experienceYears}
                  onChange={handleChange}
                  disabled={isSaving}
                />
                <Input
                  id="profile-fee"
                  name="consultationFee"
                  label="Consultation fee ($)"
                  type="number"
                  placeholder="Enter consultation fee"
                  min={0}
                  value={form.consultationFee}
                  onChange={handleChange}
                  disabled={isSaving}
                />
                <Input
                  id="profile-clinic"
                  name="clinicName"
                  label="Clinic name"
                  placeholder="Enter clinic name"
                  value={form.clinicName}
                  onChange={handleChange}
                  disabled={isSaving}
                />
                <Input
                  id="profile-clinic-address"
                  name="clinicAddress"
                  label="Clinic address"
                  placeholder="Enter clinic address"
                  value={form.clinicAddress}
                  onChange={handleChange}
                  disabled={isSaving}
                />
                <div className="sm:col-span-2">
                  <Input
                    id="profile-languages"
                    name="languages"
                    label="Languages"
                    placeholder="Enter languages separated by commas"
                    value={form.languages}
                    onChange={handleChange}
                    disabled={isSaving}
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label
                    htmlFor="profile-bio"
                    className="block text-sm font-medium text-slate-700"
                  >
                    Professional bio
                  </label>
                  <textarea
                    id="profile-bio"
                    name="bio"
                    rows={3}
                    maxLength={1000}
                    placeholder="Write a brief professional bio"
                    value={form.bio}
                    onChange={handleChange}
                    disabled={isSaving}
                    className="block w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSaving}
              onClick={handleCancel}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel
            </Button>
            <Button type="submit" variant="teal" size="sm" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
